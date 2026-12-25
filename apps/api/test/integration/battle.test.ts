import { eq } from 'drizzle-orm';
import request from 'supertest';
import { WIN_REWARDS } from '../../src/content/economy.js';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep } from '@hollowtide/contracts';
import { battles, counters, creatures, players } from '../../src/db/schema.js';
import { applyAction } from '../../src/engine/battle.js';
import { attackWeakest, startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

async function ready(mode: 'normal' | 'highStakes' = 'normal') {
  const p = await game.join();
  const ally = await game.give(p.id, 'Borealynx', { level: 5 });
  const wager = mode === 'highStakes' ? { wagerId: ally.id } : {};
  const response = await p.call('post', '/battles', { mode, creatureIds: [p.starterId, ally.id], ...wager });
  expect(response.status).toBe(201);
  return { p, ally, battle: (response.body as BattleStep).battle };
}
const rigWin = (id: string) => game.rig(id, (u) => { if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, barrier: 0, atk: 1 }); });
const rigLoss = (id: string) => game.rig(id, (u) => { if (u.side === 0) { u.hp = 1; u.atk = 1; } else u.atk = 9999; });

describe('battles', () => {
  it('plays a full fight and always ends', async () => {
    const { p, battle } = await ready();
    const end = await game.playOut(p, battle);
    expect(end.battle.rewards).not.toBeNull();
    expect((await p.call('get', '/battles/active')).body.battle).toBeNull();
  });
  it('pays a win once with exp, levels and a win record', async () => {
    const { p, battle } = await ready();
    const before = (await p.call('get', '/player')).body.balances;
    await rigWin(battle.id);
    const { battle: end } = await game.playOut(p, battle);
    expect(end.winner).toBe(0);
    const after = (await p.call('get', '/player')).body;
    expect(after.balances.draw).toBeGreaterThanOrEqual(before.draw + WIN_REWARDS.normal.draw!);
    expect(after.record).toEqual({ wins: 1, losses: 0 });
    expect(end.rewards!.creatures.every((c) => c.expGained > 0)).toBe(true);
    expect(end.rewards!.creatures.find((c) => c.id === p.starterId)!.levelAfter).toBeGreaterThan(1);
    expect((await p.call('post', `/battles/${battle.id}/actions`, { version: end.version, action: { type: 'defend' } })).status).toBe(409);
  });
  it('accepts one of several identical actions sent together', async () => {
    const { p, battle } = await ready();
    await rigWin(battle.id);
    const body = { version: battle.version, action: attackWeakest(battle) };
    const all = await Promise.all(Array.from({ length: 6 }, () => p.call('post', `/battles/${battle.id}/actions`, body)));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect(all.filter((r) => r.status === 409)).toHaveLength(5);
  });
  it('resumes the exact battle after a server restart', async () => {
    const { p, battle } = await ready();
    const step = (await p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action: attackWeakest(battle) })).body as BattleStep;
    const login = await request(game.restart()).post('/api/auth/login').set('x-requested-with', 'game').send({ username: p.username, password: 'long-enough-1' });
    const resumed = await request(game.restart()).get('/api/battles/active').set('authorization', `Bearer ${login.body.accessToken}`);
    expect(resumed.body.battle).toEqual(step.battle);
  });
  it('blocks a second battle, foreign access and declared damage', async () => {
    const { p, battle } = await ready();
    const other = await game.join();
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId] })).body.error.code).toBe('battle_active');
    expect((await other.call('post', `/battles/${battle.id}/actions`, { version: 0, action: { type: 'defend' } })).status).toBe(404);
    expect((await p.call('post', `/battles/${battle.id}/actions`, { version: 0, action: { type: 'attack', target: 'b0', damage: 9999 } })).status).toBe(400);
    expect((await p.call('post', `/battles/${battle.id}/actions`, { version: 0, action: { type: 'finisher', target: 'b0' } })).body.error.code).toBe('illegal_action');
  });
  it('draws new luck for every action, so a known seed predicts nothing', async () => {
    const { p, battle } = await ready();
    const saved = async () => (await game.db.select().from(battles).where(eq(battles.id, battle.id)))[0]!.state;
    const action = attackWeakest(battle);
    const predicted = applyAction(await saved(), 0, action).state;
    await p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action });
    expect((await saved()).rng).not.toBe(predicted.rng);
  });
  it('gives nothing for a forfeit', async () => {
    const { p, battle } = await ready();
    const before = (await p.call('get', '/player')).body.balances;
    const end = (await p.call('post', `/battles/${battle.id}/forfeit`)).body as BattleStep;
    expect(end.battle.winner).toBe(1);
    expect((await p.call('get', '/player')).body.balances).toEqual(before);
  });
  it('counts nothing towards missions when the player gives up', async () => {
    const { p, battle } = await ready();
    const { battle: shielded } = (await p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action: { type: 'defend' } })).body as BattleStep;
    expect(shielded.winner).toBeNull();
    await p.call('post', `/battles/${battle.id}/forfeit`);
    const counted = await game.db.select().from(counters).where(eq(counters.playerId, p.id));
    expect(counted.filter(({ key }) => !/^(kin|seen):/.test(key))).toEqual([]);
  });
  it('rejects borrowed, repeated or same-species teams', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const twin = await game.give(p.id, 'Filabee'), twin2 = await game.give(p.id, 'Filabee');
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [other.starterId] })).status).toBe(404);
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [twin.id, twin2.id] })).status).toBe(422);
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [twin.id, twin.id] })).status).toBe(422);
  });
});
describe('high stakes', () => {
  it('needs a wager from the team and more than one creature', async () => {
    const p = await game.join();
    const start = (extra: object) => p.call('post', '/battles', { mode: 'highStakes', creatureIds: [p.starterId], ...extra });
    expect((await start({})).body.error.code).toBe('wager_needed');
    expect((await start({ wagerId: p.starterId })).body.error.code).toBe('last_creature');
  });
  it('refuses a throwaway wager', async () => {
    const p = await game.join();
    const strong = await game.give(p.id, 'Borealynx', { level: 60, star: 2 });
    const response = await p.call('post', '/battles', { mode: 'highStakes', creatureIds: [strong.id, p.starterId], wagerId: p.starterId });
    expect([response.status, response.body.error.code]).toEqual([422, 'wager_too_weak']);
  });
  it('never takes one that came with a mission', async () => {
    const p = await game.join();
    const promised = await game.give(p.id, 'Cupidkodok', { level: 5 });
    const response = await p.call('post', '/battles', { mode: 'highStakes', creatureIds: [promised.id, p.starterId], wagerId: promised.id });
    expect([response.status, response.body.error.code]).toEqual([422, 'wager_promised']);
  });
  it('exiles only the wagered creature on a loss, even by forfeit', async () => {
    for (const finish of ['fight', 'forfeit'] as const) {
      const { p, ally, battle } = await ready('highStakes');
      if (finish === 'fight') { await rigLoss(battle.id); await game.playOut(p, battle); } else await p.call('post', `/battles/${battle.id}/forfeit`);
      const rows = await game.db.select().from(creatures).where(eq(creatures.playerId, p.id));
      expect(rows.filter((r) => r.exiledAt).map((r) => r.id)).toEqual([ally.id]);
      const [player] = await game.db.select().from(players).where(eq(players.id, p.id));
      expect(player!.loadout).toEqual([p.starterId]);
      expect((await p.call('get', `/roster/${ally.id}`)).status).toBe(404);
    }
  });
  it('keeps the wager and pays more on a win', async () => {
    const { p, ally, battle } = await ready('highStakes');
    game.dice.next = 0;
    await rigWin(battle.id);
    const { battle: end } = await game.playOut(p, battle);
    expect(end.rewards).toMatchObject({ exiled: null, balances: { draw: WIN_REWARDS.highStakes.draw, moon: 1, shard: 5 } });
    expect((await p.call('get', `/roster/${ally.id}`)).status).toBe(200);
  });
});
