import { and, eq, like } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { AdventureStep, Balances, BattleStep, GoalView, JournalView } from '@hollowtide/contracts';
import { WELCOME } from '../../src/content/economy.js';
import { findGoal } from '../../src/content/goals.js';
import { counters, goalClaims, islandProgress, ledger, players } from '../../src/db/schema.js';
import type { Amounts } from '../../src/economy/ledger.js';
import { dayOf, weekOf } from '../../src/modules/journal/calendar.js';
import { count, type Tally } from '../../src/modules/journal/counters.js';
import { dailiesOf, weekliesOf } from '../../src/modules/journal/rota.js';
import { loadSnapshot } from '../../src/modules/journal/snapshot.js';
import { goalsReady } from '../../src/modules/journal/service.js';
import { tryFor } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; vi.useRealTimers(); });

type Player = Awaited<ReturnType<Game['join']>>;
const DAY = 86_400_000;
const noon = (index: number) => new Date(index * DAY + DAY / 2);
const today = dayOf().index;
const dayWith = (...ids: string[]) => {
  for (let index = today; ; index++) if (ids.every((id) => [...dailiesOf(dayOf(noon(index))), ...weekliesOf(weekOf(noon(index)))].some((goal) => goal.id === id))) return index;
};
// Joining later keeps the login valid on earlier days
async function joinOn(index: number): Promise<Player> {
  vi.setSystemTime(noon(index + 60));
  const player = await game.join();
  vi.setSystemTime(noon(index));
  return player;
}
const journalOf = async (p: Player): Promise<JournalView> => (await p.call('get', '/journal')).body;
const goalIn = ({ goals }: JournalView, id: string): GoalView | undefined => goals.find((goal) => goal.id === id);
const look = async (p: Player, id: string) => goalIn(await journalOf(p), id);
const claim = (p: Player, goalId: string) => p.call('post', '/journal/claim', { goalId });
const balancesOf = async (p: Player) => (await p.call('get', '/player')).body.balances;
const tally = (p: Player, amounts: Tally) => game.db.transaction((tx) => count(tx, p.id, amounts));
const refusal = async (p: Player, goalId: string) => { const { status, body } = await claim(p, goalId); return [status, body.error.code]; };
const claimed = async (p: Player, ...ids: string[]) => { await game.db.insert(goalClaims).values(ids.map((goalId) => ({ playerId: p.id, goalId }))); };
async function winBattle(p: Player, step: BattleStep) {
  await game.rig(step.battle.id, (unit) => { if (unit.side === 1) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 }); });
  return game.playOut(p, step.battle);
}
const winArena = async (p: Player) => winBattle(p, (await p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId] })).body);

describe('the board', () => {
  it('opens with the first chapter, three dailies, three weeklies and every first step', async () => {
    const p = await game.join();
    const journal = await journalOf(p);
    const kinds = Map.groupBy(journal.goals, ({ kind }) => kind);
    expect(kinds.get('story')!.map(({ id }) => id)).toEqual(['story-drybell-camp']);
    expect([kinds.get('daily')!.length, kinds.get('weekly')!.length]).toEqual([3, 3]);
    expect(kinds.get('achievement')!.every(({ step }) => step!.at === 1)).toBe(true);
    expect(journal).toMatchObject({ titles: [], titleId: null, dailyEndsAt: dayOf().endsAt, weeklyEndsAt: weekOf().endsAt });
    expect(JSON.stringify(journal)).not.toContain('Halden');
  });
  it('posts the next chapter once the last one is collected', async () => {
    const p = await game.join();
    await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'drybell', cleared: ['landing', 'tidepools', 'hut', 'crossing', 'kelp', 'belltower'], revealed: [] });
    expect(await look(p, 'story-drybell-road')).toBeUndefined();
    expect(await refusal(p, 'story-drybell-road')).toEqual([422, 'goal_not_active']);
    const { journal } = (await claim(p, 'story-drybell-camp')).body;
    expect(goalIn(journal, 'story-drybell-camp')).toMatchObject({ state: 'claimed', progress: 1 });
    expect(goalIn(journal, 'story-drybell-road')).toMatchObject({ state: 'ready', progress: 6, target: 6 });
    expect(goalIn(journal, 'story-drybell-warden')).toBeUndefined();
    expect(goalIn(journal, 'side-odd-secret')).toMatchObject({ state: 'active', progress: 0 });
    await game.db.update(islandProgress).set({ cleared: ['landing', 'hut', 'stair'] }).where(eq(islandProgress.playerId, p.id));
    expect(await look(p, 'side-odd-secret')).toMatchObject({ state: 'ready' });
  });
  it('shows one step of a ladder, and the last one for good', async () => {
    const p = await game.join();
    await tally(p, { guardsBroken: 80 });
    const steps = async () => (await journalOf(p)).goals.filter(({ id }) => id.startsWith('ladder-guards')).map(({ id, state, progress }) => [id, state, progress]);
    expect(await steps()).toEqual([['ladder-guards-1', 'ready', 10]]);
    await claim(p, 'ladder-guards-1');
    expect(await steps()).toEqual([['ladder-guards-2', 'ready', 75]]);
    await claim(p, 'ladder-guards-2');
    expect(await steps()).toEqual([['ladder-guards-3', 'active', 80]]);
    expect(await refusal(p, 'ladder-guards-1')).toEqual([409, 'already_claimed']);
    await tally(p, { guardsBroken: 220 });
    await claim(p, 'ladder-guards-3');
    expect(await steps()).toEqual([['ladder-guards-3', 'claimed', 300]]);
  });
});

describe('progress', () => {
  it('moves when an arena battle is won', async () => {
    const p = await joinOn(dayWith('daily-wins', 'weekly-wins'));
    await winArena(p);
    const journal = await journalOf(p);
    for (const id of ['daily-wins', 'weekly-wins', 'ladder-wins-1', 'ladder-clean-1']) expect(goalIn(journal, id), id).toMatchObject({ state: 'active', progress: 1 });
  });
  it('moves when a driftkin is drawn and befriended', async () => {
    const p = await joinOn(dayWith('daily-friend', 'weekly-friends', 'weekly-draws'));
    game.dice.next = 0;
    const { encounter } = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    game.dice.next = null;
    expect(await look(p, 'weekly-draws')).toMatchObject({ progress: 1 });
    expect(await look(p, 'daily-friend')).toMatchObject({ progress: 0, state: 'active' });
    expect((await tryFor(game, p, 'yes', 'moon')).creature!.species).toEqual(encounter.species);
    const journal = await journalOf(p);
    expect(goalIn(journal, 'daily-friend')).toMatchObject({ progress: 1, state: 'ready' });
    expect(goalIn(journal, 'weekly-friends')).toMatchObject({ progress: 1, state: 'active' });
    expect(goalIn(journal, 'ladder-kin-1')).toMatchObject({ progress: 2 });
  });
  it('moves when a skill is raised, and the reward covers the dust', async () => {
    const p = await joinOn(dayWith('daily-skill'));
    const { skills } = (await p.call('get', `/roster/${p.starterId}`)).body;
    await p.call('post', `/roster/${p.starterId}/skill`, { skillId: skills[1].id });
    expect(await look(p, 'ladder-skills-1')).toMatchObject({ progress: 1 });
    expect((await claim(p, 'daily-skill')).body.balances).toEqual(findGoal('daily-skill')!.reward);
    expect((await balancesOf(p)).dust).toBeGreaterThanOrEqual(WELCOME.dust!);
  });
  it('moves when places are cleared, up to the first camp', async () => {
    const p = await joinOn(dayWith('daily-places'));
    const ally = await game.give(p.id, 'Borealynx', { level: 20 });
    const { adventure }: AdventureStep = (await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [ally.id] })).body;
    const move = async (nodeId: string): Promise<AdventureStep> => (await p.call('post', `/adventure/expeditions/${adventure.expedition!.id}/move`, { nodeId })).body;
    for (const nodeId of ['landing', 'tidepools']) await winBattle(p, (await move(nodeId)).battle!);
    expect(await look(p, 'daily-places')).toMatchObject({ progress: 2, state: 'active' });
    expect(await look(p, 'story-drybell-camp')).toMatchObject({ progress: 0, state: 'active' });
    await move('hut');
    const journal = await journalOf(p);
    for (const id of ['daily-places', 'story-drybell-camp']) expect(goalIn(journal, id), id).toMatchObject({ state: 'ready' });
    expect(goalIn(journal, 'ladder-places-1')).toMatchObject({ progress: 3 });
  });
  it('reads creatures, elements and the Tower live', async () => {
    const p = await game.join(false);
    for (const name of ['Brinepup', 'Slagbuck', 'Thimbloom']) await game.give(p.id, name);
    await game.db.update(players).set({ towerBest: 7 }).where(eq(players.id, p.id));
    await claimed(p, 'story-drybell-camp', 'story-drybell-warden');
    const journal = await journalOf(p);
    expect(goalIn(journal, 'side-odd-crew')).toMatchObject({ state: 'ready', progress: 3 });
    expect(goalIn(journal, 'side-odd-buttons')).toMatchObject({ state: 'active', progress: 3 });
    expect(goalIn(journal, 'side-moth-tower')).toMatchObject({ state: 'ready', progress: 5 });
    expect(goalIn(journal, 'ladder-climb-1')).toMatchObject({ state: 'ready' });
    expect(goalIn(journal, 'ladder-kin-1')).toMatchObject({ state: 'active', progress: 3 });
  });
});

const sumOf = (before: Balances, reward: Amounts) =>
  Object.fromEntries((Object.entries(reward) as [keyof Balances, number][]).map(([key, amount]) => [key, before[key] + amount]));
describe('claiming', () => {
  it('pays the exact reward', async () => {
    const p = await game.join();
    await tally(p, { battlesWon: 10 });
    const before = await balancesOf(p);
    const response = await claim(p, 'ladder-wins-1');
    const { reward } = findGoal('ladder-wins-1')!;
    expect([response.status, response.body.balances]).toEqual([200, reward]);
    expect(await balancesOf(p)).toEqual({ ...before, ...sumOf(before, reward) });
  });
  it.each(['ladder-wins-1', 'daily-wins'])('pays %s once when it is sent many times', async (id) => {
    const p = await joinOn(dayWith('daily-wins'));
    await tally(p, { battlesWon: 10 });
    const before = await balancesOf(p);
    const all = await Promise.all(Array.from({ length: 8 }, () => claim(p, id)));
    expect(all.map(({ status }) => status).sort()).toEqual([200, ...Array(7).fill(409)]);
    const { reward } = findGoal(id)!;
    expect(await balancesOf(p)).toEqual({ ...before, ...sumOf(before, reward) });
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, `goal:${id}:%`)))).toHaveLength(Object.keys(reward).length);
    expect(await refusal(p, id)).toEqual([409, 'already_claimed']);
  });
  it('refuses unknown, unfinished and invented claims', async () => {
    const p = await joinOn(dayWith('daily-wins'));
    await tally(p, { battlesWon: 2 });
    expect(await refusal(p, 'daily-gold')).toEqual([404, 'not_found']);
    expect(await refusal(p, 'daily-wins')).toEqual([422, 'goal_not_finished']);
    expect(await refusal(p, 'Daily Wins')).toEqual([400, 'invalid_input']);
    expect((await p.call('post', '/journal/claim', { goalId: 'daily-wins', progress: 3 })).status).toBe(400);
    expect(await game.db.select().from(goalClaims).where(eq(goalClaims.playerId, p.id))).toEqual([]);
  });
  it('keeps players apart', async () => {
    const [p, other] = [await game.join(), await game.join()];
    await tally(p, { battlesWon: 10 });
    expect(await refusal(other, 'ladder-wins-1')).toEqual([422, 'goal_not_finished']);
  });
});

describe('days and weeks', () => {
  it('lets a finished daily expire at midnight', async () => {
    const day = dayWith('daily-wins');
    const p = await joinOn(day);
    await tally(p, { battlesWon: 3 });
    expect(await look(p, 'daily-wins')).toMatchObject({ state: 'ready' });
    vi.setSystemTime((day + 1) * DAY);
    expect(await look(p, 'daily-wins')).toBeUndefined();
    expect(await refusal(p, 'daily-wins')).toEqual([422, 'goal_not_active']);
    expect(await look(p, 'ladder-wins-1')).toMatchObject({ progress: 3 });
  });
  it('starts from zero and pays again when a mission returns', async () => {
    const day = dayWith('daily-wins');
    const p = await joinOn(day);
    await tally(p, { battlesWon: 3 });
    expect((await claim(p, 'daily-wins')).status).toBe(200);
    let next = day + 1;
    while (!dailiesOf(dayOf(noon(next))).some(({ id }) => id === 'daily-wins')) next += 1;
    vi.setSystemTime(noon(next));
    expect(await look(p, 'daily-wins')).toMatchObject({ state: 'active', progress: 0 });
    await tally(p, { battlesWon: 3 });
    expect((await claim(p, 'daily-wins')).status).toBe(200);
  });
  it('sweeps counts and claims older than two weeks, and nothing else', async () => {
    const p = await joinOn(today);
    const [old, recent] = [dayOf(noon(today - 15)).id, dayOf(noon(today - 10)).id];
    const oldWeek = weekOf(noon(today - 30)).id;
    await tally(p, { battlesWon: 10 });
    await game.db.insert(counters).values([old, recent, oldWeek].map((period) => ({ playerId: p.id, key: 'draws', period, value: 1 })));
    await game.db.insert(goalClaims).values([old, recent].map((period) => ({ playerId: p.id, goalId: 'daily-draw', period })));
    await claim(p, 'ladder-wins-1');
    const kept = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.key, 'draws')));
    expect(kept.map(({ period }) => period)).toEqual([recent]);
    const wins = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.key, 'battlesWon')));
    expect(wins.map(({ period }) => period).sort()).toEqual(['', dayOf().id, weekOf().id]);
    const claims = await game.db.select().from(goalClaims).where(eq(goalClaims.playerId, p.id));
    expect(claims.map(({ goalId, period }) => [goalId, period]).sort()).toEqual([['daily-draw', recent], ['ladder-wins-1', '']]);
  });
});

describe('titles', () => {
  it('can be worn once earned, and taken off', async () => {
    const p = await game.join();
    const wear = (titleId: string | null) => p.call('put', '/journal/title', { titleId });
    for (const id of ['professional-knocker', 'king']) expect((await wear(id)).body.error.code).toBe('title_not_earned');
    await claimed(p, 'ladder-guards-1', 'ladder-guards-2');
    await tally(p, { guardsBroken: 300 });
    expect(await look(p, 'ladder-guards-3')).toMatchObject({ state: 'ready', titleReward: 'Professional Knocker' });
    expect((await wear('professional-knocker')).status).toBe(422);
    const { journal } = (await claim(p, 'ladder-guards-3')).body;
    expect(journal).toMatchObject({ titles: [{ id: 'professional-knocker', name: 'Professional Knocker' }], titleId: null });
    expect((await wear('professional-knocker')).body).toMatchObject({ titleId: 'professional-knocker' });
    expect((await p.call('get', '/player')).body.title).toBe('Professional Knocker');
    expect((await wear(null)).body.titleId).toBeNull();
    expect((await p.call('get', '/player')).body.title).toBeNull();
  });
});

describe('the badge', () => {
  it('counts what is ready, in one query', async () => {
    const p = await game.join();
    expect((await p.call('get', '/player')).body).toMatchObject({ title: null, goalsReady: 0 });
    await tally(p, { battlesWon: 10, evolved: 2 });
    const { goals } = await journalOf(p);
    const ready = goals.filter(({ state }) => state === 'ready').length;
    expect(ready).toBeGreaterThanOrEqual(2);
    const queries = vi.spyOn((game.db as unknown as { $client: { query: () => unknown } }).$client, 'query');
    expect(goalsReady(await loadSnapshot(game.db, p.id))).toBe(ready);
    expect(queries).toHaveBeenCalledTimes(1);
    queries.mockRestore();
    await claim(p, 'ladder-wins-1');
    expect((await p.call('get', '/player')).body.goalsReady).toBe(ready - 1);
  });
});

it('needs a login', async () => {
  const { default: request } = await import('supertest');
  expect((await request(game.app).get('/api/journal')).status).toBe(401);
});
