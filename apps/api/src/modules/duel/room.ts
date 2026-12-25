import { randomInt } from 'node:crypto';
import type { Logger } from 'pino';
import { eq } from 'drizzle-orm';
import { DUEL_CLOCK, type DuelClock } from '../../content/duels.js';
import type { BattleAction, DuelKind, DuelStep, DuelView } from '@hollowtide/contracts';
import type { Db } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { foeOf } from '../../engine/rules.js';
import type { Side } from '../../engine/types.js';
import { conflict, notFound } from '../../http/errors.js';
import type { Hub } from '../../live/hub.js';
import { currentMatch, duelTeam, endDuel, loadMatch, metToday, missTurn, openDuel, playTurn, reopenDuels, sideOf, type Challenger, type Match, type Played } from './match.js';
import { pairUp, type Waiting } from './pairing.js';
import { duelView, stepView } from './view.js';

type Timer = ReturnType<typeof setTimeout>;
interface Absence { until: number; timer: Timer }
interface Table { id: string; version: number; players: [string, string]; turn: Timer | undefined; absent: [Absence | null, Absence | null] }

const PAIR_EVERY_MS = 2000;
const RETRY_MS = 2000;

export interface RoomOptions { db: Db; hub: Hub; logger: Logger; clock?: DuelClock; onSeats?: (playerIds: string[]) => void }

// Timers and the queue live here, battles live in the database
export class DuelRoom {
  private readonly tables = new Map<string, Table>();
  private readonly seated = new Map<string, Table>();
  private readonly waiting = new Map<string, Waiting>();
  private pairing: ReturnType<typeof setInterval> | undefined;
  readonly clock: DuelClock;

  constructor(private readonly options: RoomOptions) {
    this.clock = options.clock ?? DUEL_CLOCK;
    options.hub.watch((playerId, present) => this.onPresence(playerId, present));
  }

  isDueling(playerId: string) { return this.seated.has(playerId); }
  searchTime(playerId: string) {
    const entry = this.waiting.get(playerId);
    return entry ? Date.now() - entry.since : null;
  }

  // Without a line nobody could call them
  mustBeHere(playerId: string) {
    if (!this.options.hub.isPresent(playerId)) throw conflict('not_connected', 'Still connecting. Try again in a moment');
  }

  async resume() { for (const match of await reopenDuels(this.options.db, this.clock)) this.keepTime(match); }

  async search(playerId: string, creatureIds: string[]) {
    const { db } = this.options;
    const species = await duelTeam(db, playerId, creatureIds);
    const [[player], met] = await Promise.all([db.select({ rating: players.rating }).from(players).where(eq(players.id, playerId)), metToday(db, playerId)]);
    if (this.isDueling(playerId)) throw conflict('duel_active', 'Finish your duel first');
    this.mustBeHere(playerId);
    this.waiting.set(playerId, { playerId, species, rating: player!.rating, metToday: met, since: this.waiting.get(playerId)?.since ?? Date.now() });
    this.pairWaiting();
    this.pairing ??= setInterval(() => this.pairWaiting(), PAIR_EVERY_MS);
  }

  stopSearch(playerId: string) {
    this.waiting.delete(playerId);
    if (this.waiting.size) return;
    clearInterval(this.pairing);
    this.pairing = undefined;
  }

  private pairWaiting() {
    for (const pair of pairUp([...this.waiting.values()], Date.now())) {
      // Out of the queue before anything can wait
      for (const { playerId } of pair) this.stopSearch(playerId);
      this.start('ranked', pair).catch((err) => {
        this.options.logger.error({ err }, 'A ranked duel could not start');
        for (const { playerId } of pair) this.options.hub.send(playerId, { t: 'changed', what: 'lobby' });
      });
    }
  }

  async start(kind: DuelKind, [a, b]: [Challenger, Challenger]) {
    // Neither side should always sit first
    const played = await openDuel(this.options.db, kind, randomInt(2) ? [a, b] : [b, a], this.clock);
    for (const { playerId } of [a, b]) this.stopSearch(playerId);
    this.show(played);
    for (const guest of played.uninvited) this.options.hub.send(guest, { t: 'changed', what: 'lobby' });
  }

  async current(playerId: string): Promise<DuelView | null> {
    const match = await currentMatch(this.options.db, playerId);
    if (!match) return null;
    const side = sideOf(match, playerId);
    return duelView(match, side, this.awayTime(match.duel.id, foeOf(side)));
  }

  async act(playerId: string, duelId: string, version: number, action: BattleAction): Promise<DuelStep> {
    return this.show(await playTurn(this.options.db, playerId, duelId, version, action, this.clock), playerId);
  }

  async forfeit(playerId: string, duelId: string): Promise<DuelStep> {
    const match = await loadMatch(this.options.db, duelId);
    const played = await endDuel(this.options.db, duelId, sideOf(match, playerId), 'forfeit', this.clock);
    if (!played) throw conflict('duel_over', 'This duel is already over');
    return this.show(played, playerId);
  }

  // Tells both players, returns the view of one
  private show(played: Played, viewer: string = played.seats[0].playerId): DuelStep {
    if (played.duel.ending) this.clear(played.duel.id);
    else this.keepTime(played);
    const steps = played.seats.map(({ side, playerId }) => {
      const step = stepView(played, side, this.awayTime(played.duel.id, foeOf(side)));
      this.options.hub.send(playerId, { t: 'duel', step });
      return { playerId, step };
    });
    const own = steps.find(({ playerId }) => playerId === viewer);
    if (!own) throw notFound('Duel not found');
    return own.step;
  }

  private keepTime({ duel, seats }: Match) {
    const table = this.tables.get(duel.id) ?? this.seat(duel.id, [seats[0].playerId, seats[1].playerId]);
    // Replies can overtake each other
    if (duel.version < table.version) return;
    table.version = duel.version;
    clearTimeout(table.turn);
    this.armTurn(table, duel.turnEndsAt.getTime() - Date.now() + this.clock.lateness);
  }

  private seat(id: string, playerIds: [string, string]): Table {
    const table: Table = { id, version: 0, players: playerIds, turn: undefined, absent: [null, null] };
    this.tables.set(id, table);
    for (const playerId of playerIds) this.seated.set(playerId, table);
    for (const side of [0, 1] as const) if (!this.options.hub.isPresent(playerIds[side])) this.markAbsent(table, side);
    this.options.onSeats?.(playerIds);
    return table;
  }

  private clear(duelId: string) {
    const table = this.tables.get(duelId);
    if (!table) return;
    this.stopTimers(table);
    this.tables.delete(duelId);
    for (const playerId of table.players) this.seated.delete(playerId);
    this.options.onSeats?.(table.players);
  }

  private stopTimers({ turn, absent }: Table) { for (const timer of [turn, ...absent.map((absence) => absence?.timer)]) clearTimeout(timer); }

  private armTurn(table: Table, delay: number) {
    table.turn = setTimeout(() => {
      missTurn(this.options.db, table.id, this.clock).then((played) => (played ? void this.show(played) : this.recheck(table))).catch((err) => {
        this.options.logger.error({ err }, 'A missed turn could not be played');
        if (this.tables.has(table.id)) this.armTurn(table, RETRY_MS);
      });
    }, Math.max(0, delay));
  }

  // The database knows better than a timer
  private async recheck({ id }: Table) {
    const match = await loadMatch(this.options.db, id);
    if (match.duel.ending) this.clear(id);
    else if (this.tables.has(id)) this.keepTime(match);
  }

  private onPresence(playerId: string, present: boolean) {
    const table = this.seated.get(playerId);
    if (!table) {
      if (!present) this.stopSearch(playerId);
      return;
    }
    const side: Side = table.players[0] === playerId ? 0 : 1;
    if (present) {
      clearTimeout(table.absent[side]?.timer);
      table.absent[side] = null;
    } else this.markAbsent(table, side);
    this.tellOpponent(table, side).catch((err) => this.options.logger.error({ err }, 'An absence could not be shown'));
  }

  private async tellOpponent(table: Table, side: Side) {
    const foe = foeOf(side);
    const match = await loadMatch(this.options.db, table.id);
    this.options.hub.send(table.players[foe], { t: 'duel', step: { duel: duelView(match, foe, this.awayTime(table.id, side)), events: [], missed: null } });
  }

  private markAbsent(table: Table, side: Side, wait = this.clock.comeBack) {
    clearTimeout(table.absent[side]?.timer);
    table.absent[side] = { until: Date.now() + wait, timer: setTimeout(() => this.giveUpOn(table, side), wait) };
  }

  private giveUpOn(table: Table, side: Side) {
    const bothGone = table.absent[foeOf(side)] !== null;
    endDuel(this.options.db, table.id, bothGone ? null : side, bothGone ? 'void' : 'left', this.clock).then((played) => { if (played) this.show(played); }).catch((err) => {
      this.options.logger.error({ err }, 'An abandoned duel could not be closed');
      if (this.tables.has(table.id)) this.markAbsent(table, side, RETRY_MS);
    });
  }

  private awayTime(duelId: string, side: Side): number | null {
    const absence = this.tables.get(duelId)?.absent[side];
    return absence ? Math.max(0, absence.until - Date.now()) : null;
  }

  close() {
    for (const table of this.tables.values()) this.stopTimers(table);
    this.tables.clear();
    this.seated.clear();
    this.waiting.clear();
    clearInterval(this.pairing);
  }
}
