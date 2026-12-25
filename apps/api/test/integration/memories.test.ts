import { and, eq, like } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, BattleView } from '@hollowtide/contracts';
import { battles, counters, creatures } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const memoriesOf = async (id: string) => (await game.db.select().from(creatures).where(eq(creatures.id, id)))[0]!.memories;
const countersOf = async (p: Player, prefix: string) =>
  Object.fromEntries((await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), like(counters.key, `${prefix}:%`)))).map(({ key, value }) => [Number(key.split(':')[1]), value]));
const start = async (p: Player, creatureIds: string[]): Promise<BattleView> => (await p.call('post', '/battles', { mode: 'normal', creatureIds })).body.battle;
const weaken = (battle: BattleView) => game.rig(battle.id, (unit) => {
  if (unit.side === 1) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 });
  else Object.assign(unit, { atk: 9999, def: 9999 });
});
const winNow = async (p: Player, battle: BattleView): Promise<BattleStep> => { await weaken(battle); return game.playOut(p, battle); };

describe('a won battle', () => {
  it('is remembered once by everybody who was there', async () => {
    const p = await game.join();
    const friend = await game.give(p.id, 'Slagbuck', { level: 30, memories: { wins: 4, guards: 1 } });
    const bench = await game.give(p.id, 'Filabee', { level: 30 });
    const battle = await start(p, [p.starterId, friend.id]);
    const end = await winNow(p, battle);
    const [mine, theirs] = [await memoriesOf(friend.id), await memoriesOf(p.starterId)];
    expect([mine.wins, theirs.wins, await memoriesOf(bench.id)]).toEqual([5, 1, {}]);
    expect((mine.knockouts ?? 0) + (theirs.knockouts ?? 0)).toBeGreaterThan(0);

    const again = await Promise.all(Array.from({ length: 4 }, () => p.call('post', `/battles/${battle.id}/actions`, { version: end.battle.version, action: { type: 'defend' } })));
    expect(again.every(({ status }) => status === 409)).toBe(true);
    expect(await memoriesOf(friend.id)).toEqual(mine);
    expect(await countersOf(p, 'wins')).toMatchObject({ [friend.speciesId]: 1 });
  });
  it('is counted once when the last blow is sent many times', async () => {
    const p = await game.join();
    const battle = await start(p, [p.starterId]);
    await weaken(battle);
    const target = battle.units.find(({ side }) => side === 1)!.id;
    const all = await Promise.all(Array.from({ length: 6 }, () => p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action: { type: 'attack', target } })));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    await game.playOut(p, (all.find(({ status }) => status === 200)!.body as BattleStep).battle);
    expect((await memoriesOf(p.starterId)).wins).toBe(1);
  });
  it.each([['kilnHeat', 'heats'], ['springTide', 'rains'], ['thunderhead', 'storms']] as const)('in %s is one of its %s', async (id, key) => {
    const p = await game.join();
    const battle = await start(p, [p.starterId]);
    await game.rigState(battle.id, (state) => { state.weather = { id, rounds: 9 }; });
    await winNow(p, battle);
    expect(await memoriesOf(p.starterId)).toMatchObject({ [key]: 1 });
  });
  it('gives a summary of both sides, in the order of the units', async () => {
    const p = await game.join();
    const battle = await start(p, [p.starterId]);
    const { summary } = (await winNow(p, battle)).battle.rewards!;
    expect(summary.map(({ name }) => name)).toEqual(battle.units.map(({ name }) => name));
    expect(summary[0]).toMatchObject({ fainted: false });
    expect(summary[0]!.dealt).toBeGreaterThan(0);
    expect(summary.slice(1).every(({ fainted, taken }) => fainted && taken > 0)).toBe(true);
  });
  it('tells who is ready to change because of it, and only then', async () => {
    const p = await game.join();
    await game.stock(p.id, { dust: 100 });
    const pup = await game.give(p.id, 'Brinepup', { level: 16, memories: { wins: 7 } });
    await game.give(p.id, 'Cinderkid', { level: 18 });
    const { stirring } = (await winNow(p, await start(p, [pup.id]))).battle.rewards!;
    expect(stirring.filter(({ id }) => id === pup.id)).toEqual([{ id: pup.id, name: 'Brinepup' }]);
    expect(stirring.some(({ name }) => name === 'Cinderkid')).toBe(false);
    expect((await winNow(p, await start(p, [pup.id]))).battle.rewards!.stirring).toEqual([]);
  });
  it('teaches a driftkin that can still evolve a quarter more', async () => {
    const p = await game.join();
    const [young, grown] = [await game.give(p.id, 'Cinderkid', { level: 30 }), await game.give(p.id, 'Borealynx', { level: 30 })];
    const { creatures: learned } = (await winNow(p, await start(p, [young.id, grown.id]))).battle.rewards!;
    const expOf = (id: string) => learned.find((entry) => entry.id === id)!.expGained;
    expect(expOf(young.id)).toBe(Math.round(expOf(grown.id) * 1.25));
  });
});

it('remembers nothing of a battle that was given up, but the foes were seen', async () => {
  const p = await game.join();
  const battle = await start(p, [p.starterId]);
  const [row] = await game.db.select().from(battles).where(eq(battles.id, battle.id));
  const met = row!.state.units.filter(({ side }) => side === 1).map(({ speciesId }) => speciesId);
  expect(Object.keys(await countersOf(p, 'seen')).map(Number)).toEqual(expect.arrayContaining(met));
  await p.call('post', `/battles/${battle.id}/forfeit`);
  expect(await memoriesOf(p.starterId)).toEqual({});
  expect(await countersOf(p, 'wins')).toEqual({});
});
