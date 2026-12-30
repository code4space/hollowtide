import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, DeepView, Depth, JournalView, PlayerView, StartSleeperBody } from '@hollowtide/contracts';
import { getSleeper, SLEEPERS } from '../../src/content/sleepers.js';
import { titleName } from '../../src/content/titles.js';
import { creatures, islandProgress, ledger, players, sleeperProgress } from '../../src/db/schema.js';
import { RESTLESS_REWARD } from '../../src/modules/deep/progress.js';
import { speciesNamed } from '../../src/content/species.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

type Player = Awaited<ReturnType<Game['join']>>;
const look = async (p: Player): Promise<DeepView> => (await p.call('get', '/deep')).body;
const [HARROW] = SLEEPERS;
const finish = (p: Player, islandId: string) => game.db.insert(islandProgress).values({ playerId: p.id, islandId, cleared: [], revealed: [], completed: true });
async function diver(done = true) {
  const p = await game.join();
  if (done) await finish(p, 'drybell');
  const ally = await game.give(p.id, 'Borealynx', { level: 20 });
  const dive = (body: Partial<StartSleeperBody> = {}) => p.call('post', '/deep/fights', { sleeperId: 'harrowhull', depth: 1, creatureIds: [p.starterId, ally.id], ...body });
  return { p, ally, dive };
}
async function putToSleep(p: Player, step: BattleStep, phase = 3): Promise<BattleStep> {
  await game.rigState(step.battle.id, (state) => {
    state.sleeper!.phase = phase as 3;
    for (const unit of state.units) if (unit.side === 1) Object.assign(unit, { hp: unit.part === 'lead' ? 1 : 0, fainted: unit.part !== 'lead', barrier: 0, atk: 1, def: 1 });
  });
  return game.playOut(p, ((await p.call('get', '/battles/active')).body as BattleStep).battle);
}
const win = async (p: Player, sent: Promise<{ body: BattleStep }>) => putToSleep(p, (await sent).body);
const lose = async (p: Player, sent: Promise<{ body: BattleStep }>) => {
  const { battle } = (await sent).body;
  await game.rig(battle.id, (unit) => { if (unit.side === 0) Object.assign(unit, { hp: 300, maxHp: 300, atk: 1, anchored: false }); });
  return game.playOut(p, battle);
};
const reached = (p: Player, depth: Depth) => game.db.insert(sleeperProgress).values({ playerId: p.id, sleeperId: 'harrowhull', depth, tries: depth, wins: depth });

describe('the Undertow', () => {
  it('shows who sleeps where, and what is still shut', async () => {
    const { p } = await diver(false);
    const { sleepers, restless, flags, flag } = await look(p);
    expect(sleepers.map(({ id }) => id)).toEqual(SLEEPERS.map(({ id }) => id));
    expect(sleepers[0]).toMatchObject({ open: false, opensWith: 'Finish Drybell Cay', tries: 0, familiar: { name: null, sprite: null, joined: false } });
    expect(sleepers[0]!.depths.map(({ state }) => state)).toEqual(['locked', 'locked', 'locked']);
    expect({ restless, flags, flag }).toEqual({ restless: null, flags: [], flag: null });
  });
  it('keeps to itself what nobody has seen yet', async () => {
    const { p } = await diver();
    const [sleeper] = (await look(p)).sleepers;
    expect(sleeper!.phases.map(({ name }) => name)).toEqual([HARROW!.phases[0].name, '?', '?']);
    expect(sleeper!.notes.every(({ text }) => text === null)).toBe(true);
    expect(JSON.stringify(sleeper)).not.toContain(HARROW!.familiar);
    expect(sleeper!.depths.map(({ state }) => state)).toEqual(['open', 'locked', 'locked']);
  });
  it('refuses a dive that is not open yet, or that nobody offers', async () => {
    const { p, dive } = await diver(false);
    expect((await dive()).body.error.code).toBe('sleeper_locked');
    await finish(p, 'drybell');
    expect((await dive({ depth: 2 })).body.error.code).toBe('depth_locked');
    expect((await dive({ restless: true })).body.error.code).toBe('not_restless');
    expect((await dive({ sleeperId: 'nobody' as 'harrowhull' })).status).toBe(400);
    expect((await dive({ depth: 4 as 3 })).status).toBe(400);
    const stranger = await game.join();
    expect((await dive({ creatureIds: [stranger.starterId] })).status).toBe(404);
  });
  it('is behind the guide', async () => {
    const newcomer = await game.join(false, true);
    expect((await newcomer.call('get', '/deep')).body.error.code).toBe('feature_locked');
  });
});

describe('a first win', () => {
  it('brings its dream, a title, the reward and new notes, once', async () => {
    const { p, dive } = await diver();
    const { battle } = await win(p, dive() as never);
    expect(battle).toMatchObject({ mode: 'deep', winner: 0, boss: { sleeper: { id: 'harrowhull', depth: 1 } } });
    const { deep, balances } = battle.rewards!;
    expect(deep).toMatchObject({ first: true, title: titleName(getSleeper('harrowhull').depths[1].title), familiar: { species: { name: 'Inkeeper' } }, flag: null, advice: null });
    expect(deep!.learned.length).toBeGreaterThan(0);
    expect(balances).toMatchObject({ moon: HARROW!.depths[1].reward.moon });
    const [sleeper] = (await look(p)).sleepers;
    expect(sleeper).toMatchObject({ tries: 1, wins: 1, familiar: { name: 'Inkeeper', joined: true } });
    expect(sleeper!.depths.map(({ state, best }) => [state, best !== null])).toEqual([['beaten', true], ['open', false], ['locked', false]]);

    const again = await win(p, dive() as never);
    expect(again.battle.rewards!.deep).toMatchObject({ first: false, familiar: null, title: null });
    expect(again.battle.rewards!.balances.moon).toBeUndefined();
    const dreams = await game.db.select().from(creatures).where(eq(creatures.playerId, p.id));
    expect(dreams.filter(({ speciesId }) => speciesId === speciesNamed('Inkeeper').id)).toHaveLength(1);
  });
  it('lets the title be worn, and opens its page in the Almanac', async () => {
    const { p, dive } = await diver();
    const title = getSleeper('harrowhull').depths[1].title;
    expect((await p.call('put', '/journal/title', { titleId: title })).status).toBe(422);
    await win(p, dive() as never);
    expect(((await p.call('get', '/journal')).body as JournalView).titles.map(({ id }) => id)).toContain(title);
    expect((await p.call('put', '/journal/title', { titleId: title })).status).toBe(200);
    const { body } = await p.call('get', `/almanac/${speciesNamed('Harrowhull').id}`);
    expect(body.entry).toMatchObject({ chapter: 'sleeper', knowledge: 2, species: { name: 'Harrowhull' } });
    expect(body.origin).toContain('The Harrow went down');
  });
  it('raises a flag at the second depth, and puts gold on it at the third', async () => {
    const { p, dive } = await diver();
    await reached(p, 1);
    const second = await win(p, dive({ depth: 2 }) as never);
    expect(second.battle.rewards!.deep!.flag).toEqual({ id: 'harrowhull', name: HARROW!.flag, gilded: false });
    const me = async () => ((await p.call('get', '/player')).body as PlayerView).flag;
    expect(await me()).toEqual({ id: 'harrowhull', name: HARROW!.flag, gilded: false });
    await win(p, dive({ depth: 3 }) as never);
    expect(await me()).toMatchObject({ gilded: true });
    expect((await p.call('put', '/deep/flag', { flag: null })).body.flag).toBeNull();
    expect(await me()).toBeNull();
    expect((await p.call('put', '/deep/flag', { flag: 'harrowhull' })).body).toMatchObject({ flag: 'harrowhull', flags: [{ gilded: true }] });
  });
  it('does not lend a flag nobody won', async () => {
    const { p } = await diver();
    expect((await p.call('put', '/deep/flag', { flag: 'harrowhull' })).body.error.code).toBe('flag_not_earned');
  });
  it('pays a feat once', async () => {
    const { p, dive } = await diver();
    const { battle } = await win(p, dive() as never);
    expect(battle.rewards!.deep!.feats).toContain('Dry Feet');
    await win(p, dive() as never);
    const paid = await game.db.select().from(ledger).where(eq(ledger.playerId, p.id));
    expect(paid.filter(({ key, resource }) => key === 'deep:feat:harrowhull-dry' && resource === 'pearl')).toHaveLength(1);
  });
});

describe('a defeat', () => {
  it('teaches something, and says what hurt most', async () => {
    const { p, dive } = await diver();
    const { battle } = await lose(p, dive() as never);
    expect(battle.winner).toBe(1);
    const { deep } = battle.rewards!;
    expect(deep).toMatchObject({ first: false, familiar: null, advice: { name: expect.any(String), share: expect.any(Number), text: expect.any(String) } });
    expect(deep!.learned).toHaveLength(2);
    const [sleeper] = (await look(p)).sleepers;
    expect(sleeper).toMatchObject({ tries: 1, wins: 0 });
    expect(sleeper!.notes.filter(({ text }) => text)).toHaveLength(2);
    // Nobody is lost down there
    expect((await game.db.select().from(creatures).where(eq(creatures.playerId, p.id))).every(({ exiledAt }) => exiledAt === null)).toBe(true);
  });
});

describe('the restless one', () => {
  it('turns over only after it was beaten, with a twist, and pays once a week', async () => {
    const { p, dive } = await diver();
    await reached(p, 1);
    const { restless } = await look(p);
    expect(restless).toMatchObject({ sleeperId: 'harrowhull', depth: 1, done: false, reward: RESTLESS_REWARD });
    const { battle } = await win(p, dive({ restless: true }) as never);
    expect(battle.rewards!.balances.draw).toBe(RESTLESS_REWARD.draw);
    expect((await look(p)).restless).toMatchObject({ done: true });
    const again = await win(p, dive({ restless: true }) as never);
    expect(again.battle.rewards!.balances.draw).toBeUndefined();
  });
});

it('lets a player leave a dive, which counts as a try', async () => {
  const { p, dive } = await diver();
  const { battle } = (await dive()).body as BattleStep;
  expect((await p.call('post', `/battles/${battle.id}/forfeit`)).body.battle.winner).toBe(1);
  expect((await look(p)).sleepers[0]).toMatchObject({ tries: 1, wins: 0 });
  const [me] = await game.db.select().from(players).where(eq(players.id, p.id));
  expect(me!.losses).toBe(1);
});
