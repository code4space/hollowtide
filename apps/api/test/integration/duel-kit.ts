import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { pino } from 'pino';
import { expect } from 'vitest';
import type { BattleAction, DuelStep, DuelView, LiveEvent } from '@hollowtide/contracts';
import type { DuelClock } from '../../src/content/duels.js';
import { duels } from '../../src/db/schema.js';
import type { BattleState } from '../../src/engine/types.js';
import { createLive } from '../../src/live/live.js';
import { attackWeakest, startGame, type Game } from './harness.js';

// Long enough that only a test ends a turn
export const PATIENT: DuelClock = { turn: 60_000, afterItem: 20_000, comeBack: 60_000, lateness: 0 };
const BLIP = 40;
const TRIO = ['Brinepup', 'Dewmote', 'Slagbuck'];

export async function until<T>(look: () => T | Promise<T>, what = 'the expected change', limit = 8000): Promise<NonNullable<T>> {
  const end = Date.now() + limit;
  for (;;) {
    const found = await look();
    if (found) return found as NonNullable<T>;
    if (Date.now() > end) throw new Error(`Waited too long for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

async function serve(game: Game, clock: DuelClock) {
  const live = createLive({ db: game.db, logger: pino({ level: 'silent' }), clock, blip: BLIP });
  await live.room.resume();
  const server = createServer(game.restart({ live }));
  await once(server.listen(0, '127.0.0.1'), 'listening');
  const stop = async () => {
    live.close();
    server.closeAllConnections();
    server.close();
    await once(server, 'close');
  };
  return { live, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`, stop };
}

export async function openArena(clock: DuelClock = PATIENT) {
  const game = await startGame();
  let site = await serve(game, clock);

  async function enter(online = true, species = TRIO) {
    const { id, username, token } = await game.join(false);
    const team: string[] = [];
    for (const name of species) team.push((await game.give(id, name)).id);
    const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
    const heard: LiveEvent[] = [];
    let line: AbortController | null = null;

    const call = async <T = any>(method: string, path: string, body?: object): Promise<{ status: number; body: T }> => {
      const response = await fetch(site.url + path, { method, headers, body: body && JSON.stringify(body) });
      return { status: response.status, body: await response.json() as T };
    };
    async function connect() {
      const own = line = new AbortController();
      const response = await fetch(`${site.url}/live`, { headers, signal: own.signal });
      expect(response.headers.get('content-type')).toBe('text/event-stream');
      const before = heard.length;
      void (async () => {
        let rest = '';
        for await (const chunk of response.body!.pipeThrough(new TextDecoderStream())) {
          const parts = (rest + chunk).split('\n\n');
          rest = parts.pop()!;
          for (const part of parts) if (part.startsWith('data: ')) heard.push(JSON.parse(part.slice(6)) as LiveEvent);
        }
      })().catch(() => {});
      await until(() => heard.slice(before).some(({ t }) => t === 'ready'), 'the stream to open');
    }
    async function leave() {
      line?.abort();
      await until(() => !site.live.hub.isPresent(id), 'the player to be gone');
    }
    const steps = () => heard.flatMap((event) => (event.t === 'duel' ? [event.step] : []));
    const current = async () => (await call<{ duel: DuelView | null }>('GET', '/duels/current')).body.duel;
    const act = (duel: DuelView, action: BattleAction = attackWeakest(duel.battle)) => call<DuelStep>('POST', `/duels/${duel.id}/actions`, { version: duel.battle.version, action });
    if (online) await connect();
    return { id, username, team, heard, steps, call, connect, leave, current, act };
  }

  type Entrant = Awaited<ReturnType<typeof enter>>;
  async function meet(a: Entrant, b: Entrant, kind: 'ranked' | 'friendly' = 'friendly'): Promise<DuelView> {
    if (kind === 'ranked') await Promise.all([a, b].map(({ call, team }) => call('POST', '/duels/search', { creatureIds: team })));
    else {
      const { body } = await a.call('POST', '/duels/invite', { creatureIds: a.team, friendshipId: null });
      expect(await b.call('POST', '/duels/join', { creatureIds: b.team, code: body.invite.code })).toMatchObject({ status: 200 });
    }
    return until(async () => { const duel = await a.current(); return duel?.result === null ? duel : null; }, 'the duel to start');
  }
  const turnOf = async (a: Entrant, b: Entrant) => {
    const [mine, theirs] = [(await a.current())!, (await b.current())!];
    const isMine = mine.battle.units.some(({ id, side }) => side === 0 && id === mine.battle.activeUnit);
    return isMine ? { player: a, other: b, duel: mine } : { player: b, other: a, duel: theirs };
  };
  async function rig(duelId: string, change: (state: BattleState) => void) {
    const [row] = await game.db.select().from(duels).where(eq(duels.id, duelId));
    change(row!.state);
    await game.db.update(duels).set({ state: row!.state }).where(eq(duels.id, duelId));
  }
  // Leaves one hit between them and the end
  async function finish(winner: Entrant, loser: Entrant, round = 5) {
    const { battle, id } = (await winner.current())!;
    const mine = new Set(battle.units.filter(({ side }) => side === 0).map((unit) => unit.id));
    await rig(id, (state) => {
      state.round = round;
      const last = state.order.find((unitId) => !mine.has(unitId));
      for (const unit of state.units) {
        if (mine.has(unit.id)) unit.hp = unit.maxHp;
        else Object.assign(unit, { hp: unit.id === last ? 1 : 0, fainted: unit.id !== last, items: [] });
      }
      state.order = state.order.filter((unitId) => mine.has(unitId) || unitId === last);
      Object.assign(state, { turn: 0, turnStarted: true });
    });
    for (let i = 0; i < 12; i++) {
      const { player, duel } = await turnOf(winner, loser);
      const { status, body } = await player.act(duel, player === winner ? undefined : { type: 'defend' });
      if (status !== 200) throw new Error(JSON.stringify(body));
      if (body.duel.result) return { won: (await winner.current())!, lost: (await loser.current())! };
    }
    throw new Error('The duel did not end');
  }
  return {
    game, enter, meet, turnOf, rig, finish, get live() { return site.live; },
    async restart() { await site.stop(); site = await serve(game, clock); },
    async close() { await site.stop(); await game.close(); },
  };
}
export type Arena = Awaited<ReturnType<typeof openArena>>;
export type Entrant = Awaited<ReturnType<Arena['enter']>>;
