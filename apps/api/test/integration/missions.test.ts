import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep, ClaimResult, GoalView, SearchResult } from '@hollowtide/contracts';
import { creatures, goalClaims } from '../../src/db/schema.js';
import { depart, openIsland, setOut, win, type Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const claimed = (p: Player, ...goals: string[]) => game.db.insert(goalClaims).values(goals.map((goalId) => ({ playerId: p.id, goalId, period: '' })));
const goalOf = async (p: Player, id: string): Promise<GoalView | undefined> => (await p.call('get', '/journal')).body.goals.find((goal: GoalView) => goal.id === id);
const claim = (p: Player, goalId: string) => p.call('post', '/journal/claim', { goalId });
const search = async (p: Player, spot: string): Promise<SearchResult> => (await p.call('post', `/cove/spots/${spot}`)).body;
const found = async (p: Player, ...finds: string[]) => { for (const find of finds) await game.db.execute(`insert into counters (player_id, key, period, value) values ('${p.id}', 'find:${find}', '', 1)`); };

type Walk = Awaited<ReturnType<typeof depart>>;
async function walk(p: Player, { move, choose }: Walk, ...stops: (string | [node: string, choice: string])[]): Promise<AdventureStep> {
  let step!: AdventureStep;
  for (const stop of stops) {
    const [node, choice] = typeof stop === 'string' ? [stop] : stop;
    const response = await move(node);
    if (response.status !== 200) throw new Error(`${node}: ${JSON.stringify(response.body)}`);
    step = response.body;
    if (step.battle) await win(game, p, step);
    if (choice) expect((await choose(choice)).status).toBe(200);
  }
  return step;
}

describe('the buoy in the mud', () => {
  it('gives nothing away before anybody asks for it', async () => {
    const { p, ...run } = await setOut(game, 'drybell');
    const step = await walk(p, run, 'landing', 'wreck');
    expect(step.result?.find ?? null).toBeNull();
    expect((await search(p, 'mudflat')).find).toBeNull();
    expect(await goalOf(p, 'mission-buoy-parts')).toBeUndefined();
  });
  it('joins once all three parts are found, and then misses a letter', async () => {
    const { p, ...run } = await setOut(game, 'drybell');
    await claimed(p, 'story-drybell-camp', 'story-drybell-road', 'story-drybell-warden');
    const wreck = await walk(p, run, 'landing', ['wreck', 'log']);
    expect(wreck.result).toMatchObject({ find: { id: 'mudLamp' }, text: expect.stringContaining('red glass') });
    const crossing = await walk(p, run, 'hut', 'crossing');
    expect(crossing).toMatchObject({ result: { find: { id: 'mudRope' } }, battle: { battle: { mode: 'adventure' } } });
    expect((await claim(p, 'mission-buoy-parts')).body.error.code).toBe('goal_not_finished');

    await search(p, 'mudflat').then(({ find }) => expect(find?.id).toBe('mudBell'));
    expect((await p.call('get', '/cove')).body.finds.map(({ id }: { id: string }) => id).sort()).toEqual(['mudBell', 'mudLamp', 'mudRope']);
    expect(await goalOf(p, 'mission-buoy-parts')).toMatchObject({ state: 'ready', familiar: { name: 'TBoy', sprite: 'tboy' } });
    const answers = await Promise.all([1, 2, 3].map(() => claim(p, 'mission-buoy-parts')));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409]);
    const { familiar }: ClaimResult = answers.find(({ status }) => status === 200)!.body;
    expect(familiar).toMatchObject({ species: { name: 'TBoy' }, bond: { nature: 'protective', rank: 0 } });
    expect((await game.db.select().from(creatures).where(eq(creatures.playerId, p.id))).filter(({ speciesId }) => speciesId === 2112)).toHaveLength(1);
    expect(await goalOf(p, 'mission-buoy-letter')).toMatchObject({ state: 'active', progress: 0 });
  });
  it('is searched for in the mud even when the mud was searched today', async () => {
    const p = await game.join();
    expect((await search(p, 'mudflat')).find).toBeNull();
    expect((await p.call('post', '/cove/spots/mudflat')).body.error.code).toBe('already_searched');
    await claimed(p, 'story-drybell-warden');
    expect(await search(p, 'mudflat')).toMatchObject({ find: { id: 'mudBell' }, balances: {} });
    expect((await p.call('post', '/cove/spots/mudflat')).body.error.code).toBe('already_searched');
  });
});

describe('the unsent letters', () => {
  const toThePool = ['juniper', 'moss', ['hazel', 'drift']] as const;
  const ready = async () => {
    const p = await game.join();
    const lead = await game.give(p.id, 'Yaklet', { level: 60, star: 2 });
    await openIsland(game, p, 'lanternmire', { cleared: ['hawthorn'], revealed: ['hazel'] });
    await found(p, 'letterOne', 'letterTwo', 'letterThree', 'letterFour');
    await claimed(p, 'story-lanternmire-warden', 'mission-letters');
    return { p, lead, go: () => depart(p, 'lanternmire', 'hawthorn', [lead.id]) };
  };
  it('need somebody Close before the pool answers', async () => {
    const { p, lead, go } = await ready();
    const far = await go();
    const before = await walk(p, far, ...toThePool.map((stop) => (typeof stop === 'string' ? stop : [...stop] as [string, string])));
    expect(before.result?.text).toContain('politely');
    expect(await goalOf(p, 'mission-letters-pool')).toMatchObject({ state: 'active', progress: 0 });
    await p.call('post', `${far.path}/leave`);

    await game.db.update(creatures).set({ affinity: 130 }).where(eq(creatures.id, lead.id));
    const close = await walk(p, await go(), 'juniper', 'moss', 'hazel');
    expect(close.result).toMatchObject({ find: { id: 'heartPool' }, text: expect.stringContaining('two green leaves') });
    expect(await goalOf(p, 'mission-letters-pool')).toMatchObject({ state: 'ready', familiar: { name: 'Cupidkodok' }, titleReward: 'Delivers Letters' });
    const { body }: { body: ClaimResult } = await claim(p, 'mission-letters-pool');
    expect(body.familiar).toMatchObject({ species: { name: 'Cupidkodok', tier: 7 } });
    expect(body.journal.titles.map(({ id }) => id)).toContain('delivers-letters');
  });
});
