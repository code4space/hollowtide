import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import type { BattleStep, CompanionView, Feature, GuideView, JournalView, PlayerView, PracticeId } from '@hollowtide/contracts';
import { DEEDS, JOURNEY } from '../../src/content/journey.js';
import { players } from '../../src/db/schema.js';
import { gateOf } from '../../src/http/gates.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
type Player = Awaited<ReturnType<Game['join']>>;

interface Layer { route?: { path: string; methods: Record<string, boolean> }; handle: { stack?: Layer[] } }
const routesOf = (app: Express): [method: string, path: string][] => {
  const walk = (layers: Layer[]): [string, string][] => layers.flatMap(({ route, handle }) =>
    (route ? Object.keys(route.methods).map((method): [string, string] => [method.toUpperCase(), route.path]) : walk(handle.stack ?? [])));
  return walk((app as unknown as { router: { stack: Layer[] } }).router.stack);
};
const real = (path: string) => path.replace(':speciesId', '2101').replace(':spotId', 'rockpool').replace(':id', '00000000-0000-4000-8000-000000000000');
const guideOf = async (p: Player): Promise<GuideView> => (await p.call('get', '/guide')).body;
// The fight itself is won elsewhere
const drill = (p: Player, id: PracticeId) => game.db.update(players).set({ practised: sql`array_append(${players.practised}, ${id})` }).where(eq(players.id, p.id));
const stepOf = async (p: Player) => (await guideOf(p)).journey.step?.id ?? null;

describe('locked doors', () => {
  it('has a gate in front of every route of the game', () => {
    const routes = routesOf(game.app).filter(([, path]) => !path.startsWith('/auth') && !['/health', '/api/gacha/odds'].includes(path));
    expect(routes.length).toBeGreaterThan(45);
    for (const [method, path] of routes) expect(gateOf(method, real(path)), `${method} ${path}`).not.toBeNull();
  });
  it('refuses everything but the beach to somebody who has just arrived', async () => {
    const p = await game.join(false, true);
    const routes = routesOf(game.app).filter(([, path]) => !path.startsWith('/auth') && !['/health', '/api/gacha/odds', '/live'].includes(path));
    for (const [method, path] of routes) {
      const gate = gateOf(method, real(path));
      if (gate === 'open' || gate === 'cove') continue;
      const { status, body } = await p.call(method.toLowerCase() as 'get', real(path), {});
      expect([status, body.error?.code], `${method} ${path}`).toEqual([403, 'feature_locked']);
    }
  });
  it('is not fooled by capitals, slashes or odd spelling', async () => {
    const p = await game.join(false, true);
    for (const path of ['/TOWER', '/Tower/', '/tower//', '/journal/', '/Roster/00000000-0000-4000-8000-000000000000/EVOLVE/'])
      expect([403, 404], path).toContain((await p.call(path.includes('EVOLVE') ? 'post' : 'get', path)).status);
    expect((await p.call('get', '/nowhere')).status).toBe(404);
  });
  it('says what opens it', async () => {
    const p = await game.join(false, true);
    const { body } = await p.call('get', '/tower');
    expect(body.error.message).toContain('Under a Changing Sky');
  });
});

describe('the way in', () => {
  it('goes from the beach to open water, one step after the other', async () => {
    const p = await game.join(false, true);
    const locked = async (path: string) => (await p.call('get', path)).status === 403;
    expect(await stepOf(p)).toBe('ashore');

    await p.call('post', '/guide/landmarks', { landmarkId: 'boat' });
    await p.call('post', '/guide/landmarks', { landmarkId: 'boat' });
    expect((await guideOf(p)).journey.step).toMatchObject({ progress: 1, target: 3 });
    for (const landmarkId of ['castle', 'constructor']) expect((await p.call('post', '/guide/landmarks', { landmarkId })).status).toBe(404);
    await p.call('post', '/guide/landmarks', { landmarkId: 'bell' });
    await p.call('post', '/guide/landmarks', { landmarkId: 'prints' });
    expect(await stepOf(p)).toBe('partner');

    const { options } = (await p.call('get', '/starter')).body;
    const { id } = (await p.call('post', '/starter', { speciesId: options[0].id })).body;
    expect(await stepOf(p)).toBe('trust');
    expect(await locked('/adventure')).toBe(true);
    // Presents are taught later
    expect((await p.call('post', `/roster/${id}/care`, { act: 'practise' })).status).toBe(403);
    await p.call('post', `/roster/${id}/care`, { act: 'pet' });
    const fed = await p.call('post', `/roster/${id}/care`, { act: 'feed', item: 'plum' });
    expect(fed.status).toBe(200);
    expect((fed.body.companion as CompanionView).wishes).toEqual([]);

    // Nobody sails before the first drill is done
    expect((await guideOf(p)).journey.step).toMatchObject({ id: 'ropes', to: '/practice/turns' });
    expect(await locked('/adventure')).toBe(true);
    expect(await locked('/practice')).toBe(false);
    await drill(p, 'turns');
    expect(await stepOf(p)).toBe('landing');
    expect(await locked('/gacha')).toBe(true);
    await game.db.execute(`update creatures set level = 20 where id = '${id}'`);
    const start = await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [id] });
    const { expedition, islands } = start.body.adventure;
    const first = islands[0].nodes.find((node: { id: string }) => node.id === expedition.moves[0]);
    const { battle } = (await p.call('post', `/adventure/expeditions/${expedition.id}/move`, { nodeId: first.id })).body;
    const end: BattleStep = await game.playOut(p, battle.battle);
    expect(end.battle.winner).toBe(0);
    expect(end.battle.rewards!.creatures[0]).toMatchObject({ affinity: 3 });

    expect(await stepOf(p)).toBe('company');
    expect(await locked('/journal')).toBe(true);
    await game.give(p.id, 'Lurelet');
    await game.db.execute(`insert into counters (player_id, key, period, value) values ('${p.id}', 'kin:2904', '', 1)`);

    expect(await stepOf(p)).toBe('word');
    expect(await locked('/journal')).toBe(true);
    await drill(p, 'captain');
    expect(await stepOf(p)).toBe('pages');
    const journal: JournalView = (await p.call('get', '/journal')).body;
    expect(journal.goals.find(({ id: goal }) => goal === 'side-perrin-second')).toMatchObject({ state: 'ready' });
    expect((await p.call('post', '/journal/claim', { goalId: 'side-perrin-second' })).status).toBe(200);

    expect(await stepOf(p)).toBe('wishes');
    const companion: CompanionView = (await p.call('get', `/roster/${id}/bond`)).body;
    expect(companion.wishes).toHaveLength(3);
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [id] })).status).toBe(403);
    await game.db.execute(`update creatures set affinity = 25 where id = '${id}'`);

    // Opens as soon as it is asked for
    expect(await stepOf(p)).toBe('crew');
    await game.db.execute(`insert into counters (player_id, key, period, value) values ('${p.id}', 'kin:2806', '', 1)`);
    expect(await stepOf(p)).toBe('together');
    await drill(p, 'together');
    expect(await stepOf(p)).toBe('practice');
    await game.db.execute(`insert into counters (player_id, key, period, value) values ('${p.id}', 'arenaWon', '', 1)`);
    expect(await stepOf(p)).toBe('tollgrim');
    expect((await p.call('post', '/battles', { mode: 'highStakes', creatureIds: [id] })).status).toBe(403);
    await game.db.execute(`update island_progress set completed = true where player_id = '${p.id}'`);
    expect(await stepOf(p)).toBe('weather');
    expect([await locked('/tower'), await locked('/deep')]).toEqual([true, true]);
    await drill(p, 'weather');
    expect(await stepOf(p)).toBe('lamps');
    expect([await locked('/tower'), await locked('/deep')]).toEqual([false, false]);
    expect(await locked('/duels/lobby')).toBe(true);
  });

  it('stays open once it is open, and keeps every lesson', async () => {
    const p = await game.join(false, true);
    for (const landmarkId of ['boat', 'bell', 'prints']) await p.call('post', '/guide/landmarks', { landmarkId });
    await guideOf(p);
    await game.db.execute(`delete from counters where player_id = '${p.id}'`);
    const guide = await guideOf(p);
    expect(guide.journey.step!.id).toBe('partner');
    expect(guide.lessons.map(({ state }) => state).slice(0, 3)).toEqual(['done', 'now', 'ahead']);
    expect(guide.lessons[0]!.text.length).toBeGreaterThan(0);
    // Nothing is given away early
    expect(guide.lessons.slice(2).every(({ text }) => text.length === 0)).toBe(true);
    expect(guide.locks.map(({ feature }) => feature)).not.toContain('starter' satisfies Feature);
  });
  it('is over for somebody who has finished it', async () => {
    const p = await game.join();
    const player: PlayerView = (await p.call('get', '/player')).body;
    expect(player.journey.step).toBeNull();
    expect((await guideOf(p)).lessons).toHaveLength(JOURNEY.length);
    // Deeds open the rest, not lessons
    expect((await guideOf(p)).locks.map(({ feature }) => feature)).toEqual(DEEDS.map(({ feature }) => feature));
  });
});
