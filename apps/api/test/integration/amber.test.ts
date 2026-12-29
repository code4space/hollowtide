import { and, eq, like } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ClaimResult, CreatureView, GoalView, GuideView, JournalView, TowerStep } from '@hollowtide/contracts';
import { RANKS } from '../../src/content/affinity.js';
import { speciesNamed } from '../../src/content/species.js';
import { creatures, encounters, families, islandProgress, ledger, players, sleeperProgress, towerRuns } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const journal = async (p: Player): Promise<GoalView[]> => ((await p.call('get', '/journal')).body as JournalView).goals;
const goalOf = async (p: Player, id: string) => (await journal(p)).find((goal) => goal.id === id);
const claim = (p: Player, goalId: string) => p.call('post', '/journal/claim', { goalId });
const amberOf = async (p: Player) => (await p.call('get', '/player')).body.balances.amber as number;
const paidAmber = (p: Player) => game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.resource, 'amber')));
const finish = (p: Player, ...islands: string[]) => game.db.insert(islandProgress).values(islands.map((islandId) => ({ playerId: p.id, islandId, cleared: [], revealed: [], completed: true })));

// Two islands, three depths and 34 floors, all before there was amber
async function veteran() {
  const p = await game.join();
  await finish(p, 'drybell', 'lanternmire');
  await game.db.insert(sleeperProgress).values([{ playerId: p.id, sleeperId: 'harrowhull', depth: 2 }, { playerId: p.id, sleeperId: 'axolullaby', depth: 1 }]);
  await game.db.update(players).set({ towerBest: 34, wins: 31 }).where(eq(players.id, p.id));
  return p;
}

describe('what was beaten before', () => {
  it('is paid once through the Journal, for each of them', async () => {
    const p = await veteran();
    const due = { 'debt-wardens': 2, 'debt-sleepers': 3, 'debt-spire': 3 };
    for (const [id, amber] of Object.entries(due)) {
      expect(await goalOf(p, id), id).toMatchObject({ state: 'ready', reward: { amber } });
      expect(((await claim(p, id)).body as ClaimResult).balances).toEqual({ amber });
      expect((await claim(p, id)).status).toBe(409);
      expect((await goalOf(p, id))!.state).toBe('claimed');
    }
    expect(await amberOf(p)).toBe(8);
    expect(await paidAmber(p)).toHaveLength(3);
  });
  it('is paid once when it is asked for many times at once', async () => {
    const p = await veteran();
    const all = await Promise.all(Array.from({ length: 5 }, () => claim(p, 'debt-wardens')));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    expect(await amberOf(p)).toBe(2);
  });
  it('is not on the board when nothing is due', async () => {
    const p = await game.join();
    expect((await journal(p)).filter(({ id }) => id.startsWith('debt-'))).toEqual([]);
    expect((await claim(p, 'debt-wardens')).body.error.code).toBe('goal_not_active');
  });
});

describe('what is beaten from now on', () => {
  // Strong enough to outlast the opening
  async function climber() {
    const p = await game.join();
    await game.db.update(creatures).set({ level: 60, star: 2 }).where(eq(creatures.id, p.starterId));
    return p;
  }
  const winAt = async (p: Player, floor: number) => {
    const [run] = await game.db.select().from(towerRuns).where(and(eq(towerRuns.playerId, p.id), eq(towerRuns.status, 'active')));
    await game.db.update(towerRuns).set({ floor, offers: [] }).where(eq(towerRuns.id, run!.id));
    const { battle } = ((await p.call('post', `/tower/runs/${run!.id}/climb`)).body as TowerStep).battle!;
    await game.rig(battle.id, (unit) => { Object.assign(unit, unit.side === 1 ? { hp: 1, barrier: 0, atk: 1, def: 1 } : { hp: 9000, maxHp: 9000, atk: 900 }); });
    const end = (await game.playOut(p, battle)).battle;
    expect(end.winner).toBe(0);
    return end.rewards!;
  };
  it('pays amber on the landing of a boss, once, and owes nothing for it', async () => {
    const p = await climber();
    await p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor: 1 });
    expect((await winAt(p, 10)).balances).toMatchObject({ amber: 1, log: 1, notes: 2 });
    expect(await goalOf(p, 'debt-spire')).toBeUndefined();
    expect((await winAt(p, 10)).balances).not.toHaveProperty('amber');
    expect(await amberOf(p)).toBe(1);
  });
  it('does not stumble over floors that an older save was paid for', async () => {
    const p = await climber();
    await game.db.insert(ledger).values((['draw', 'shell', 'pearl', 'shard', 'dust'] as const).map((resource) => ({ playerId: p.id, resource, delta: 1, source: 'tower', key: 'tower:first:10' })));
    await game.db.update(players).set({ towerBest: 12 }).where(eq(players.id, p.id));
    await p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor: 1 });
    const { balances } = await winAt(p, 10);
    expect(balances).toMatchObject({ notes: 2 });
    expect(balances).not.toHaveProperty('amber');
    expect(await goalOf(p, 'debt-spire')).toMatchObject({ state: 'ready', reward: { amber: 1 } });
  });
});

describe('an older save', () => {
  it('has the doors open that its deeds have earned', async () => {
    const p = await veteran();
    const { journey } = (await p.call('get', '/guide')).body as GuideView;
    // 31 wins, though its counters never saw one
    expect(journey.open).toEqual(expect.arrayContaining(['mate', 'stair', 'mill']));
    expect(journey.open).not.toContain('orrery');
  });
  it('counts everybody who was raised before anyone kept count', async () => {
    const p = await game.join(false);
    await game.give(p.id, 'Forgehorn', { level: 40, star: 2 });
    await game.give(p.id, 'Maelshield', { level: 40, star: 2, origin: 'grown' });
    await game.give(p.id, 'Brinehelm', { level: 20 });
    expect(await goalOf(p, 'ladder-raised-1')).toMatchObject({ state: 'ready', progress: 1 });
    await claim(p, 'ladder-raised-1');
    expect(await goalOf(p, 'ladder-raised-2')).toMatchObject({ state: 'active', progress: 1 });
  });
  it('hears the echoes of old friendships at the next kind word', async () => {
    const p = await game.join(false);
    await finish(p, 'drybell');
    const row = await game.give(p.id, 'Slagbuck', { level: 20, affinity: RANKS[3]!.at });
    const echoes = async () => (await game.db.select().from(families).where(eq(families.playerId, p.id))).map(({ family, echoes: heard }) => [family, heard]);
    expect((await p.call('post', `/roster/${row.id}/care`, { act: 'pet' })).status).toBe(200);
    expect(await echoes()).toEqual([[speciesNamed('Cinderkid').id, 3]]);
    await p.call('post', `/roster/${row.id}/care`, { act: 'talk' });
    expect(await echoes()).toEqual([[speciesNamed('Cinderkid').id, 3]]);
  });
  it('keeps a last form that was raised for less', async () => {
    const p = await game.join(false);
    const { id } = await game.give(p.id, 'Pharoclaw', { level: 12 });
    const view: CreatureView = (await p.call('get', `/roster/${id}`)).body;
    expect(view).toMatchObject({ species: { name: 'Pharoclaw' }, evolutions: [], origin: null });
    expect((await game.db.select().from(creatures).where(eq(creatures.id, id)))[0]!.trials).toEqual({});
  });
  it('remembers the hollows somebody has searched', async () => {
    const p = await game.join(false);
    expect(await goalOf(p, 'hollow-glade-1')).toMatchObject({ state: 'active' });
    await game.db.insert(encounters).values({ playerId: p.id, speciesId: speciesNamed('Dewmote').id, status: 'skipped' });
    expect(await goalOf(p, 'hollow-glade-1')).toMatchObject({ state: 'ready' });
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'goal:%')))).toEqual([]);
  });
});
