import { randomInt } from 'node:crypto';
import { and, desc, eq, gt, gte, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DUEL_ROUNDS, duelSetup, MISSES_ALLOWED, type DuelClock } from '../../content/duels.js';
import { getSpecies } from '../../content/species.js';
import type { BattleAction, BattleEvent, DuelEnding, DuelKind } from '@hollowtide/contracts';
import type { Db, Tx } from '../../db/client.js';
import { duelInvites, duels, duelSeats, players, type DuelRow, type DuelSeatRow, type PlayerRow } from '../../db/schema.js';
import { applyAction, createBattle } from '../../engine/battle.js';
import { activeUnit, foeOf } from '../../engine/rules.js';
import type { BattleState, Side } from '../../engine/types.js';
import { conflict, notFound } from '../../http/errors.js';
import { startOfToday } from '../journal/calendar.js';
import { ownedTeam } from '../roster/service.js';
import { chosenCommands } from '../captain/service.js';
import { lockPlayers, settleDuel } from './settle.js';

export type Seat = DuelSeatRow & { username: string; titleId: string | null; flag: PlayerRow['flag']; rating: number };
export interface Match { duel: DuelRow; seats: [Seat, Seat] }
export interface Played extends Match { events: BattleEvent[]; missed: Side | null; opening?: BattleState }
export interface Opened extends Played { uninvited: string[] }
export interface Challenger { playerId: string; species: number[] }

const RESULT_KEPT_MS = 3_600_000;
const freshSeed = () => randomInt(2 ** 31);

// Only the species matter in a duel
export const duelTeam = async (db: Db, playerId: string, creatureIds: string[]) =>
  (await ownedTeam(db, playerId, creatureIds)).map(({ speciesId }) => speciesId);

async function seatsOf(db: Db | Tx, duelId: string): Promise<[Seat, Seat]> {
  const rows = await db.select({ seat: duelSeats, username: players.username, titleId: players.titleId, flag: players.flag, rating: players.rating })
    .from(duelSeats).innerJoin(players, eq(players.id, duelSeats.playerId)).where(eq(duelSeats.duelId, duelId)).orderBy(duelSeats.side);
  return rows.map(({ seat, ...person }) => ({ ...seat, ...person })) as [Seat, Seat];
}

export async function loadMatch(db: Db | Tx, duelId: string): Promise<Match> {
  const [duel] = await db.select().from(duels).where(eq(duels.id, duelId));
  if (!duel) throw notFound('Duel not found');
  return { duel, seats: await seatsOf(db, duelId) };
}

// The open duel, or one that just ended
export async function currentMatch(db: Db, playerId: string): Promise<Match | null> {
  const [latest] = await db.select({ id: duels.id }).from(duelSeats).innerJoin(duels, eq(duels.id, duelSeats.duelId))
    .where(and(eq(duelSeats.playerId, playerId), or(duelSeats.active, gt(duels.updatedAt, new Date(Date.now() - RESULT_KEPT_MS)))))
    .orderBy(desc(duels.createdAt)).limit(1);
  return latest ? loadMatch(db, latest.id) : null;
}

// Ranked opponents since midnight UTC
export async function metToday(db: Db | Tx, playerId: string): Promise<Set<string>> {
  const mine = alias(duelSeats, 'mine');
  const rows = await db.select({ id: duelSeats.playerId }).from(duels)
    .innerJoin(mine, and(eq(mine.duelId, duels.id), eq(mine.playerId, playerId)))
    .innerJoin(duelSeats, and(eq(duelSeats.duelId, duels.id), ne(duelSeats.playerId, playerId)))
    .where(and(eq(duels.kind, 'ranked'), gte(duels.createdAt, startOfToday()), sql`${duels.ending} is distinct from 'void'`));
  return new Set(rows.map(({ id }) => id));
}

export const openDuel = (db: Db, kind: DuelKind, [first, second]: [Challenger, Challenger], clock: DuelClock): Promise<Opened> => db.transaction(async (tx) => {
  const ids = [first.playerId, second.playerId];
  await lockPlayers(tx, ids);
  const taken = await tx.select({ side: duelSeats.side }).from(duelSeats).where(and(inArray(duelSeats.playerId, ids), duelSeats.active));
  if (taken.length) throw conflict('duel_active', 'One of you is already in a duel');
  const counted = kind === 'ranked' && !(await metToday(tx, first.playerId)).has(second.playerId);
  const setups = (species: number[]) => species.map((id) => duelSetup(getSpecies(id)));
  const { state, events, opening } = createBattle({ seed: freshSeed(), teams: [setups(first.species), setups(second.species)], ai: [null, null], roundLimit: DUEL_ROUNDS,
    commands: [await chosenCommands(tx, first.playerId), await chosenCommands(tx, second.playerId)] });
  const [duel] = await tx.insert(duels).values({ kind, counted, state, turnEndsAt: new Date(Date.now() + clock.turn) }).returning();
  await tx.insert(duelSeats).values(ids.map((playerId, side) => ({ duelId: duel!.id, playerId, side: side as Side })));
  const closed = await tx.delete(duelInvites).where(inArray(duelInvites.hostId, ids)).returning({ guestId: duelInvites.guestId });
  return { duel: duel!, seats: await seatsOf(tx, duel!.id), events, missed: null, opening, uninvited: closed.flatMap(({ guestId }) => guestId ?? []) };
});

const withDuel = <T>(db: Db, duelId: string, work: (tx: Tx, match: Match) => Promise<T>) => db.transaction(async (tx) => {
  await tx.select({ id: duels.id }).from(duels).where(eq(duels.id, duelId)).for('update');
  return work(tx, await loadMatch(tx, duelId));
});

export function sideOf({ seats }: Match, playerId: string): Side {
  const seat = seats.find((each) => each.playerId === playerId);
  if (!seat) throw notFound('Duel not found');
  return seat.side;
}

function turnEnd(before: DuelRow, after: BattleState, clock: DuelClock): Date {
  const sameTurn = before.state.round === after.round && before.state.turn === after.turn;
  return new Date(sameTurn ? Math.max(before.turnEndsAt.getTime(), Date.now() + clock.afterCommand) : Date.now() + clock.turn);
}

interface Turn { state: BattleState; events: BattleEvent[]; ending?: DuelEnding; missed?: Side }
async function save(tx: Tx, { duel, seats }: Match, { state, events, ending: cause, missed }: Turn, clock: DuelClock): Promise<Played> {
  const ending = cause ?? (state.winner === null ? null : 'battle');
  const [saved] = await tx.update(duels).set({
    state, ending, version: duel.version + 1, updatedAt: new Date(), turnEndsAt: ending ? duel.turnEndsAt : turnEnd(duel, state, clock),
  }).where(eq(duels.id, duel.id)).returning();
  if (ending) await settleDuel(tx, saved!, [seats[0].playerId, seats[1].playerId]);
  return { duel: saved!, seats: await seatsOf(tx, duel.id), events, missed: missed ?? null };
}
const setMisses = (tx: Tx, duelId: string, side: Side, misses: number) =>
  tx.update(duelSeats).set({ misses }).where(and(eq(duelSeats.duelId, duelId), eq(duelSeats.side, side)));

function concede(state: BattleState, side: Side): Pick<Turn, 'state' | 'events'> {
  const winner = foeOf(side);
  return { state: { ...state, winner }, events: [{ t: 'end', winner }] };
}

export const playTurn = (db: Db, playerId: string, duelId: string, version: number, action: BattleAction, clock: DuelClock) => withDuel(db, duelId, async (tx, match) => {
  const { duel } = match;
  const side = sideOf(match, playerId);
  if (duel.ending) throw conflict('duel_over', 'This duel is already over');
  if (duel.version !== version) throw conflict('stale_duel', 'The duel has moved on');
  // Fresh luck, so clients cannot predict it
  const { state, events } = applyAction({ ...duel.state, rng: freshSeed() }, side, action);
  await setMisses(tx, duelId, side, 0);
  return save(tx, match, { state, events }, clock);
});

// The clock guards for a silent player
export const missTurn = (db: Db, duelId: string, clock: DuelClock): Promise<Played | null> => withDuel(db, duelId, async (tx, match) => {
  const { duel, seats } = match;
  if (duel.ending || duel.turnEndsAt.getTime() > Date.now()) return null;
  const { side } = activeUnit(duel.state)!;
  const misses = seats[side].misses + 1;
  await setMisses(tx, duelId, side, misses);
  if (misses >= MISSES_ALLOWED) return save(tx, match, { ...concede(duel.state, side), ending: 'timeout', missed: side }, clock);
  return save(tx, match, { ...applyAction({ ...duel.state, rng: freshSeed() }, side, { type: 'defend' }), missed: side }, clock);
});

// Null when both players are gone
export const endDuel = (db: Db, duelId: string, loser: Side | null, ending: DuelEnding, clock: DuelClock): Promise<Played | null> => withDuel(db, duelId, async (tx, match) => {
  if (match.duel.ending) return null;
  const { state } = match.duel;
  return save(tx, match, { ...(loser === null ? { state, events: [] } : concede(state, loser)), ending }, clock);
});

// Nobody loses time to a restart
export async function reopenDuels(db: Db, clock: DuelClock): Promise<Match[]> {
  const fresh = new Date(Date.now() + clock.comeBack);
  const open = await db.update(duels).set({ turnEndsAt: sql`greatest(${duels.turnEndsAt}, ${fresh.toISOString()}::timestamptz)` }).where(isNull(duels.ending)).returning({ id: duels.id });
  return Promise.all(open.map(({ id }) => loadMatch(db, id)));
}
