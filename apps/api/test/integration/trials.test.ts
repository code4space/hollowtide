import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, CreatureView, EvolveResult } from '@hollowtide/contracts';
import { FRIENDLY, RANKS } from '../../src/content/affinity.js';
import { speciesNamed } from '../../src/content/species.js';
import { balances, creatures, families, islandProgress, players } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const idOf = (name: string) => speciesNamed(name).id;
const FAMILY = idOf('Lampinch'), INTO = idOf('Pharoclaw');
const look = async (p: Player, id: string): Promise<CreatureView> => (await p.call('get', `/roster/${id}`)).body;
const pathOf = async (p: Player, id: string) => (await look(p, id)).evolutions.find(({ speciesId }) => speciesId === INTO)!;
const echoesOf = async (p: Player) => (await game.db.select().from(families).where(eq(families.playerId, p.id))).find(({ family }) => family === FAMILY)?.echoes ?? 0;

// Somebody at the edge of the water, with two friends
async function atTheWater(values: Partial<typeof creatures.$inferInsert> = {}) {
  const p = await game.join(false);
  const row = await game.give(p.id, 'Lampincer', { level: 36, star: 2, affinity: RANKS[FRIENDLY]!.at, care: { echoed: FRIENDLY }, ...values });
  const friends = [await game.give(p.id, 'Halcyora', { level: 36, star: 2 }), await game.give(p.id, 'Brinehelm', { level: 36, star: 2 })].map(({ id }) => id);
  const attempt = (creatureIds = [row.id, ...friends], targetSpeciesId = INTO) => p.call('post', `/roster/${row.id}/trial`, { targetSpeciesId, creatureIds });
  return { p, id: row.id, friends, attempt };
}
type Water = Awaited<ReturnType<typeof atTheWater>>;
const begin = async ({ attempt }: Water) => { const { status, body } = await attempt(); expect(status, JSON.stringify(body)).toBe(201); return (body as BattleStep).battle; };
const feeble = (id: string) => game.rig(id, (unit) => { if (unit.side === 1) Object.assign(unit, { hp: 1, barrier: 0, atk: 1 }); });
async function pass(water: Water) {
  const battle = await begin(water);
  await feeble(battle.id);
  return (await game.playOut(water.p, battle)).battle;
}

describe('a trial', () => {
  it('shows its foes, its vow and nobody at the helm', async () => {
    const battle = await begin(await atTheWater());
    expect(battle).toMatchObject({ mode: 'trial', mate: null, vow: { id: 'nobodyFalls', state: 'open', gauge: { value: 3, max: 3 } } });
    expect(battle.units.find(({ side }) => side === 1)!.name).toBe('Pharoclaw');
  });
  it('is passed with the vow kept, pays its echoes once, and changes nothing else', async () => {
    const water = await atTheWater();
    const { p, id } = water;
    const before = [await look(p, id), (await p.call('get', '/player')).body.balances];
    const { rewards, vow } = await pass(water);
    expect(vow!.state).toBe('kept');
    expect(rewards).toMatchObject({ balances: {}, creatures: [], trainerExp: 0, trial: { creatureId: id, name: 'Lampincer', into: 'Pharoclaw', passed: true, kept: true } });
    expect(await echoesOf(p)).toBe(2);
    const again = await pass(water);
    expect(again.rewards!.trial!.text).not.toBe(rewards!.trial!.text);
    expect(await echoesOf(p)).toBe(2);
    expect((await pathOf(p, id)).trial).toMatchObject({ tries: 2, passed: true, opensWith: null });
    const after = await look(p, id);
    expect([after.level, after.exp, after.wins, after.bond]).toEqual([before[0].level, before[0].exp, before[0].wins, before[0].bond]);
    expect((await p.call('get', '/player')).body.balances).toEqual(before[1]);
  });
  it('is not passed by a win that broke the vow, and says why', async () => {
    const water = await atTheWater();
    const battle = await begin(water);
    await game.rigState(battle.id, ({ units, vow }) => {
      for (const unit of units) if (unit.side === 1) Object.assign(unit, { hp: 1, barrier: 0, atk: 1 });
      vow!.broken = 'Halcyora went down in round 3. Guard before the big blow.';
    });
    const { winner, vow, rewards } = (await game.playOut(water.p, battle)).battle;
    expect([winner, vow!.state]).toEqual([0, 'broken']);
    expect(rewards!.trial).toMatchObject({ passed: false, kept: false, text: expect.stringContaining('Halcyora went down in round 3') });
    expect((await pathOf(water.p, water.id)).trial).toMatchObject({ tries: 1, passed: false });
    expect(await echoesOf(water.p)).toBe(0);
  });
  it.each(['lost', 'given up'])('tells the outcome when it is %s, and takes nothing', async (how) => {
    const water = await atTheWater();
    const { p, id } = water;
    const battle = await begin(water);
    const purse = (await p.call('get', '/player')).body;
    let end: BattleStep['battle'];
    if (how === 'lost') {
      await game.rig(battle.id, (unit) => { if (unit.side === 0) Object.assign(unit, { hp: 1, maxHp: 300, def: 1, atk: 1, anchored: false }); });
      end = (await game.playOut(p, battle)).battle;
    } else end = (await p.call('post', `/battles/${battle.id}/forfeit`)).body.battle;
    expect([end.winner, end.vow!.state]).toEqual([1, 'broken']);
    expect(end.rewards).toMatchObject({ balances: {}, creatures: [], exiled: null, trial: { creatureId: id, passed: false, kept: false, text: expect.stringContaining('Guard before the big blow') } });
    expect((await pathOf(p, id)).trial).toMatchObject({ tries: 1, passed: false });
    const after = (await p.call('get', '/player')).body;
    expect([after.balances, after.wins, after.losses, after.loadout]).toEqual([purse.balances, purse.wins, purse.losses, purse.loadout]);
  });
});

describe('nobody gets around it', () => {
  it('by leaving the candidate at home, or by sending somebody else', async () => {
    const { p, id, friends, attempt } = await atTheWater();
    expect((await attempt(friends)).body.error.code).toBe('candidate_needed');
    const twin = await game.give(p.id, 'Lampincer', { level: 36, star: 2 });
    expect((await attempt([twin.id, ...friends])).body.error.code).toBe('candidate_needed');
    expect((await attempt([id], idOf('Maelshield'))).body.error.code).toBe('no_trial');
    expect((await attempt([id], idOf('Lampinch'))).body.error.code).toBe('no_trial');
  });
  it('before the level and the trust are there', async () => {
    const [young, stranger] = [await atTheWater({ level: 30 }), await atTheWater({ affinity: 0, care: {} })];
    expect((await young.attempt()).body.error).toMatchObject({ code: 'trial_locked', message: expect.stringContaining('Reach level 31') });
    expect((await stranger.attempt()).body.error).toMatchObject({ code: 'trial_locked', message: expect.stringContaining('Become Friendly') });
    expect((await pathOf(stranger.p, stranger.id)).trial!.opensWith).toBe('Become Friendly with it');
  });
  it('while another fight is going on, or with somebody else\'s Familiar', async () => {
    const [water, other] = [await atTheWater(), await atTheWater()];
    await begin(water);
    expect((await water.attempt()).status).toBe(409);
    expect((await other.p.call('post', `/roster/${water.id}/trial`, { targetSpeciesId: INTO, creatureIds: [water.id] })).status).toBeGreaterThanOrEqual(404);
    expect((await other.attempt([other.id, water.id])).status).toBeGreaterThanOrEqual(400);
  });
});

it('goes the whole way, from a stranger to a last form', async () => {
  const water = await atTheWater({ affinity: RANKS[FRIENDLY]!.at - 1, care: {}, level: 36 });
  const { p, id } = water;
  await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'drybell', cleared: [], revealed: [], completed: true });
  const evolve = () => p.call('post', `/roster/${id}/evolve`, { targetSpeciesId: INTO });
  expect((await water.attempt()).body.error.code).toBe('trial_locked');

  // One bite and it trusts, which leaves two echoes
  await game.stock(p.id, { plum: 3 });
  expect((await p.call('post', `/roster/${id}/care`, { act: 'feed', item: 'plum' })).status).toBe(200);
  expect((await look(p, id)).bond.rank).toBe(FRIENDLY);
  expect(await echoesOf(p)).toBe(2);

  expect((await pass(water)).rewards!.trial!.passed).toBe(true);
  expect(await echoesOf(p)).toBe(4);
  expect((await evolve()).body.error.code).toBe('not_ready');

  await game.db.update(players).set({ towerBest: 15 }).where(eq(players.id, p.id));
  expect((await evolve()).body.error.message).toBe('You need 1 Deep Amber');
  const debt = (await p.call('get', '/journal')).body.goals.find((goal: { id: string }) => goal.id === 'debt-wardens');
  expect(debt).toMatchObject({ state: 'ready', reward: { amber: 1 } });
  expect((await p.call('post', '/journal/claim', { goalId: 'debt-wardens' })).status).toBe(200);

  const { status, body } = await evolve() as { status: number; body: EvolveResult };
  expect(status).toBe(200);
  expect(body.creature).toMatchObject({ id, level: 36, origin: 'raised', species: { name: 'Pharoclaw' }, evolutions: [] });
  expect(body.balances.amber).toBe(0);
  expect(await echoesOf(p)).toBe(4 - 3 + 3);
  const goals = (await p.call('get', '/journal')).body.goals as { id: string; state: string; progress: number }[];
  expect(goals.find((goal) => goal.id === 'ladder-raised-1')).toMatchObject({ state: 'ready' });
  expect((await game.db.select().from(balances).where(eq(balances.playerId, p.id))).every(({ amount }) => amount >= 0)).toBe(true);
});
