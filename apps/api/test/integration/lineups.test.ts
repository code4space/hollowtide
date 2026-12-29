import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { DryRunView, LineupsView, SavedLineup } from '@hollowtide/contracts';
import { creatures, lineups, shifts } from '../../src/db/schema.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const CREW = ['Brinehelm', 'Cairnox', 'Thunderjack', 'Slagbuck', 'Kitelet', 'Thimbloom', 'Filabee', 'Cumulamb', 'Lullamoth', 'Lampincer', 'Fizzard', 'Tonicat'];
async function captain() {
  const p = await game.join(false);
  const ids = new Map<string, string>();
  for (const name of CREW) ids.set(name, (await game.give(p.id, name, { level: 20 })).id);
  const read = async (query = '') => (await p.call('get', `/roster/lineups${query}`)).body as LineupsView;
  return { p, ids, read, of: (...names: string[]) => names.map((name) => ids.get(name)!) };
}
const everybodyIn = ({ lineups: all }: LineupsView) => new Set(all.flatMap(({ members, upgrades }) => [...members.map(({ creatureId }) => creatureId), ...upgrades.map(({ joins }) => joins.id)]));

describe('lineups', () => {
  it('are read from the own crew, for the foes at hand', async () => {
    const { ids, read } = await captain();
    const view = await read('?foes=ember,tide.frost&level=22');
    expect(view.lineups).toHaveLength(8);
    expect([view.saved, view.slots, view.picks.length]).toEqual([[], 6, 3]);
    for (const { members, plan, against, axes } of view.lineups) {
      expect([members.length, plan.length, Object.keys(axes).length]).toEqual([3, 3, 6]);
      expect(against!.score >= 0 && against!.score <= 100).toBe(true);
      for (const { creatureId } of members) expect([...ids.values()]).toContain(creatureId);
    }
  });
  it('refuse foes nobody has heard of', async () => {
    const { p } = await captain();
    expect((await p.call('get', '/roster/lineups?foes=mustard')).status).toBe(400);
    expect((await p.call('get', '/roster/lineups?rule=odd')).status).toBe(400);
  });
  it('greet somebody without a crew', async () => {
    const p = await game.join(false);
    const { status, body } = await p.call('get', '/roster/lineups');
    expect([status, body.lineups, body.picks]).toEqual([200, [], []]);
  });
  it('never send for whoever is at the mill or on an island', async () => {
    const { p, of, read } = await captain();
    const [worker, traveller, gone] = of('Thimbloom', 'Kitelet', 'Lullamoth') as [string, string, string];
    await game.db.insert(shifts).values({ playerId: p.id, creatureId: worker, program: 'wheel', hours: 2, endsAt: new Date(Date.now() + 7_200_000) });
    const { status } = await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [traveller] });
    expect(status).toBe(201);
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, gone));
    const seen = everybodyIn(await read());
    for (const id of [worker, traveller, gone]) expect(seen).not.toContain(id);
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe('saved lineups', () => {
  it('are kept under a name, changed and dropped', async () => {
    const { p, of, read } = await captain();
    const [first, second] = [of('Brinehelm', 'Thunderjack', 'Thimbloom'), of('Fizzard', 'Kitelet', 'Cairnox')];
    const saved = await p.call('put', '/roster/saved-lineups/2', { name: '  Rainy days ', creatureIds: first });
    expect([saved.status, saved.body]).toEqual([200, [{ slot: 2, name: 'Rainy days', creatureIds: first }]]);
    await p.call('put', '/roster/saved-lineups/1', { name: 'Loud', creatureIds: second });
    const changed = (await p.call('put', '/roster/saved-lineups/2', { name: 'Quiet', creatureIds: second })).body as SavedLineup[];
    expect(changed.map(({ slot, name }) => [slot, name])).toEqual([[1, 'Loud'], [2, 'Quiet']]);
    expect((await read()).saved).toEqual(changed);
    expect((await p.call('delete', '/roster/saved-lineups/1')).body).toEqual([changed[1]]);
    expect((await p.call('delete', '/roster/saved-lineups/1')).body).toEqual([changed[1]]);
  });
  it('still show somebody who was let go', async () => {
    const { p, of, read } = await captain();
    const team = of('Brinehelm', 'Thunderjack', 'Thimbloom');
    await p.call('put', '/roster/saved-lineups/1', { name: 'Old friends', creatureIds: team });
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, team[0]!));
    expect((await read()).saved).toEqual([{ slot: 1, name: 'Old friends', creatureIds: team }]);
  });
  it('take three different ones of the own crew, and a short name', async () => {
    const { p, of } = await captain();
    const stranger = await game.join(false);
    const other = await game.give(stranger.id, 'Quarrat');
    const twin = await game.give(p.id, 'Brinehelm');
    const [a, b, c] = of('Brinehelm', 'Thunderjack', 'Thimbloom') as [string, string, string];
    const put = async (slot: string, name: string, creatureIds: string[]) => (await p.call('put', `/roster/saved-lineups/${slot}`, { name, creatureIds })).status;
    expect(await put('1', 'Theirs', [a, b, other.id])).toBe(404);
    expect(await put('1', 'Twins', [a, twin.id, c])).toBe(422);
    expect([await put('1', 'Same', [a, a, c]), await put('1', 'Two', [a, b]), await put('1', '   ', [a, b, c]), await put('1', 'x'.repeat(25), [a, b, c])]).toEqual([400, 400, 400, 400]);
    expect([await put('0', 'Low', [a, b, c]), await put('7', 'High', [a, b, c]), await put('two', 'Word', [a, b, c])]).toEqual([400, 400, 400]);
    expect(await game.db.select().from(lineups).where(eq(lineups.playerId, p.id))).toEqual([]);
  });
});

describe('a dry run', () => {
  it('rehearses the own team, and changes nothing', async () => {
    const { p, of } = await captain();
    const team = of('Brinehelm', 'Thunderjack', 'Thimbloom');
    const before = await game.db.select().from(creatures).where(eq(creatures.playerId, p.id));
    const { status, body } = await p.call('post', '/roster/dry-run', { creatureIds: team, foes: [['ember'], ['tide']], level: 22 });
    const view = body as DryRunView;
    expect([status, view.falls.map(({ id }) => id)]).toEqual([200, team]);
    expect(view.fights >= 1 && view.won <= view.fights).toBe(true);
    expect(await game.db.select().from(creatures).where(eq(creatures.playerId, p.id))).toEqual(before);
  });
  it('asks for a pause after many in a minute, and holds up nothing else', async () => {
    const { p } = await captain();
    const asked = [];
    for (let i = 0; i < 16; i++) asked.push((await p.call('post', '/roster/dry-run', { creatureIds: [] })).status);
    expect([asked[14], asked[15]]).toEqual([400, 429]);
    expect((await p.call('get', '/roster/lineups')).status).toBe(200);
  });
  it('refuses the creatures of others and odd questions', async () => {
    const [{ p, of }, stranger] = [await captain(), await game.join(false)];
    const other = await game.give(stranger.id, 'Quarrat');
    const status = async (body: object) => (await p.call('post', '/roster/dry-run', body)).status;
    expect(await status({ creatureIds: [other.id] })).toBe(404);
    expect([await status({ creatureIds: [] }), await status({ creatureIds: of('Brinehelm'), foes: [['mustard']] }), await status({ creatureIds: of('Brinehelm'), won: 12 })]).toEqual([400, 400, 400]);
  });
});
