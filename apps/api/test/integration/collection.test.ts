import { and, eq, sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DUPLICATE_DUST, DUPLICATE_STAR_LIMIT, duplicateShards, WELCOME } from '../../src/content/economy.js';
import { ECHOES } from '../../src/content/mastery.js';
import { SPECIES } from '../../src/content/species.js';
import { balances, creatures, ledger } from '../../src/db/schema.js';
import { grantReward } from '../../src/economy/ledger.js';
import { bait, draw, offer, tryFor } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });
const grant = (id: string, amounts: Parameters<typeof grantReward>[2], key: string) => game.db.transaction((tx) => grantReward(tx, id, amounts, 'test', key));

async function ledgerMatches(playerId: string) {
  const sums = await game.db.select({ resource: ledger.resource, total: sql<number>`sum(${ledger.delta})::int` }).from(ledger).where(eq(ledger.playerId, playerId)).groupBy(ledger.resource);
  const rows = await game.db.select().from(balances).where(eq(balances.playerId, playerId));
  expect(Object.fromEntries(sums.map((s) => [s.resource, s.total]))).toEqual(Object.fromEntries(rows.map((r) => [r.resource, r.amount])));
}

describe('starter', () => {
  it('offers one creature per role and can be taken once', async () => {
    const p = await game.join(false);
    const { options } = (await p.call('get', '/starter')).body;
    expect(options.map((o: { role: string }) => o.role).sort()).toEqual(['Combat', 'Support', 'Tanker']);
    expect((await p.call('post', '/starter', { speciesId: 2706 })).status).toBe(422);
    const picks = await Promise.all(options.map((o: { id: number }) => p.call('post', '/starter', { speciesId: o.id })));
    expect(picks.filter((r) => r.status === 201)).toHaveLength(1);
  });
});
describe('gacha', () => {
  it('spends a draw, then the bait, and adds the catch', async () => {
    const p = await game.join();
    // Never the kind of a starter
    game.dice.next = 0.999;
    const drawn = (await draw(p)).body;
    expect(drawn.balances.draw).toBe(WELCOME.draw! - 1);
    const result = await tryFor(game, p, 'yes', 'shell');
    expect(result).toMatchObject({ caught: true, escaped: false, creature: { species: { id: drawn.encounter.species.id } }, consolation: {}, state: { encounter: null, balances: { shell: WELCOME.shell! - 1 } } });
    expect((await p.call('get', '/roster')).body.total).toBe(2);
    await ledgerMatches(p.id);
  });
  it('charges once when a draw, a bait or an offer is sent in parallel', async () => {
    const p = await game.join();
    game.dice.next = 0.999;
    const draws = await Promise.all(Array.from({ length: 5 }, () => draw(p)));
    expect(draws.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409]);
    const { encounter } = draws.find((r) => r.status === 200)!.body;
    const baits = await Promise.all(Array.from({ length: 5 }, () => bait(p, encounter, 'moon')));
    expect(baits.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409]);
    const offers = await Promise.all(Array.from({ length: 5 }, () => offer(p, encounter)));
    expect(offers.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await p.call('get', '/player')).body).toMatchObject({ creatureCount: 2, balances: { draw: WELCOME.draw! - 1, moon: 0 } });
    expect(await game.db.select().from(creatures).where(and(eq(creatures.playerId, p.id), eq(creatures.speciesId, encounter.species.id)))).toMatchObject([{ star: 1 }]);
    await ledgerMatches(p.id);
  });
  it('ignores client-made odds, stats and foreign encounters', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const { encounter } = (await draw(p)).body;
    const body = { encounterId: encounter.id, refusals: 0 };
    for (const more of [{ charm: 'reed', baseExp: 1 }, { charm: 'reed', rings: [] }, { charm: 'gold' }]) expect((await p.call('post', '/gacha/approach', { ...body, ...more })).status).toBe(400);
    expect((await bait(other, encounter)).status).toBe(409);
    expect((await bait(p, encounter)).status).toBe(200);
    for (const more of [{ touches: [], quality: 1 }, { touches: [-1] }, { touches: Array(31).fill(5) }, { touches: ['now'] }, { touches: [[500, 400]] }, { touches: [[100]] }, { touches: [[1, 2, 3]] }, { touches: [[100, 60_001]] }, {}]) expect((await p.call('post', '/gacha/offer', { ...body, ...more })).status, JSON.stringify(more)).toBe(400);
    expect((await offer(other, encounter)).status).toBe(409);
  });
  it('refuses to go below zero', async () => {
    const p = await game.join();
    await grant(p.id, { moon: -1 }, 'drain');
    const { encounter } = (await draw(p)).body;
    const response = await bait(p, encounter, 'moon');
    expect([response.status, response.body.error.code]).toEqual([422, 'not_enough']);
    expect((await p.call('get', '/gacha')).body.encounter).toMatchObject({ refusals: 0, approach: null });
  });
  it('turns duplicates into the first stars, then shards', async () => {
    const p = await game.join();
    const owned = await game.give(p.id, 'Filabee', { star: DUPLICATE_STAR_LIMIT - 1 });
    const { addCreature } = await import('../../src/modules/roster/join.js');
    const add = (key: string) => game.db.transaction((tx) => addCreature(tx, p.id, 2604, key));
    expect((await add('one')).duplicate).toMatchObject({ starGained: true, shards: 0, dust: DUPLICATE_DUST, echoes: ECHOES.duplicate, rankUp: { rank: 1 } });
    expect((await add('two')).duplicate).toMatchObject({ starGained: false, shards: duplicateShards(3), dust: DUPLICATE_DUST, echoes: ECHOES.duplicate });
    expect((await game.db.select().from(creatures).where(and(eq(creatures.playerId, p.id), eq(creatures.speciesId, 2604))))).toMatchObject([{ id: owned.id, star: DUPLICATE_STAR_LIMIT }]);
  });
});
describe('economy', () => {
  it('pays a reward key exactly once under parallel claims', async () => {
    const p = await game.join();
    const paid = await Promise.all(Array.from({ length: 10 }, () => grant(p.id, { dust: 100, draw: 1 }, 'same-key')));
    expect(paid.filter(Boolean)).toHaveLength(1);
    expect((await p.call('get', '/player')).body.balances).toMatchObject({ dust: WELCOME.dust! + 100, draw: WELCOME.draw! + 1 });
    await ledgerMatches(p.id);
  });
  it.each([['patch', '/player'], ['patch', '/player/balances'], ['post', '/roster'], ['patch', '/roster/1']] as const)('lets nobody help themselves with %s %s', async (method, path) => {
    const p = await game.join(false);
    expect((await p.call(method, path, { drawAmount: 999, upLevel: 99 })).status).toBe(404);
  });
});
describe('growth', () => {
  it('evolves and keeps level, star and skill ranks', async () => {
    const p = await game.join();
    await grant(p.id, { dust: 1000 }, 'dust');
    const row = await game.give(p.id, 'Thimbloom', { level: 25, star: 2, elementSkillRank: 3, roleSkillRank: 2 });
    const before = (await p.call('get', `/roster/${row.id}`)).body;
    const target = before.evolutions[0].speciesId;
    const after = (await p.call('post', `/roster/${row.id}/evolve`, { targetSpeciesId: target })).body;
    expect(after).toMatchObject({ creature: { id: row.id, level: 25, star: 2, species: { id: target } }, from: { species: before.species } });
    expect(after.creature.skills.map((s: { rank: number }) => s.rank)).toEqual([2, 3, 1]);
  });
  it('refuses a wrong target, a low level or another player\'s creature', async () => {
    const [p, other] = [await game.join(), await game.join()];
    await grant(p.id, { dust: 1000 }, 'dust');
    const low = await game.give(p.id, 'Brinepup'), ready = await game.give(p.id, 'Cinderkid', { level: 20 });
    expect((await p.call('post', `/roster/${ready.id}/evolve`, { targetSpeciesId: 2706 })).body.error.code).toBe('invalid_evolution');
    expect((await p.call('post', `/roster/${low.id}/evolve`, { targetSpeciesId: 2102 })).body.error.code).toBe('not_ready');
    expect((await other.call('post', `/roster/${ready.id}/evolve`, { targetSpeciesId: 2202 })).status).toBe(404);
  });
  it('upgrades skills and stars for the listed price', async () => {
    const p = await game.join();
    await grant(p.id, { dust: 60, shard: 20 }, 'fund');
    const creature = (await p.call('get', `/roster/${p.starterId}`)).body;
    expect((await p.call('post', `/roster/${p.starterId}/skill`, { skillId: creature.skills[1].id })).body.skills[1].rank).toBe(2);
    expect((await p.call('post', `/roster/${p.starterId}/star`)).body).toMatchObject({ star: 2, levelCap: 60 });
    expect((await p.call('post', `/roster/${p.starterId}/star`)).status).toBe(422);
    await ledgerMatches(p.id);
  });
});
describe('roster', () => {
  it('sorts across every page and filters', async () => {
    const p = await game.join(false);
    await Promise.all(Array.from({ length: 45 }, (_, i) => game.give(p.id, SPECIES[i]!.name, { level: (i % 30) + 1 })));
    const first = (await p.call('get', '/roster?sort=level')).body, second = (await p.call('get', '/roster?sort=level&page=2')).body;
    expect([first.creatures.length, second.creatures.length, first.pageCount]).toEqual([40, 5, 2]);
    const levels = [...first.creatures, ...second.creatures].map((c) => c.level);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
    const three = first.creatures.slice(2, 5) as { id: string; species: { name: string } }[];
    const few = await p.call('get', `/roster?sort=name&ids=${three.map(({ id }) => id).join()}`);
    expect(few.body.creatures.map(({ species }: { species: { name: string } }) => species.name)).toEqual(three.map(({ species }) => species.name).sort((a, b) => a.localeCompare(b)));
    expect((await (await game.join()).call('get', `/roster?ids=${three[0]!.id}`)).body.total).toBe(0);
    expect((await p.call('get', '/roster?ids=nobody')).status).toBe(400);
    const ember = (await p.call('get', '/roster?element=ember')).body.creatures;
    expect(ember.length).toBeGreaterThan(0);
    expect(ember.every((c: { species: { elements: string[] } }) => c.species.elements.includes('ember'))).toBe(true);
  });
  it('tells what a team does together before the battle says the same', async () => {
    const [p, stranger] = [await game.join(false), await game.join()];
    const ids = (await Promise.all(['Toadstork', 'Nudibaron', 'Apothecat'].map((name) => game.give(p.id, name, { level: 30 })))).map(({ id }) => id);
    const team = await p.call('get', `/roster/scout?team=${ids.join()}`);
    expect([team.status, team.body.team.bonds.length > 0]).toEqual([200, true]);
    const { battle } = (await p.call('post', '/battles', { mode: 'normal', creatureIds: ids })).body;
    expect(battle.teamBonuses).toEqual(team.body.team.bonuses);
    expect((await p.call('get', `/roster/scout?team=${stranger.starterId}`)).status).toBe(404);
    for (const bad of ['nobody', [...ids, stranger.starterId].join()]) expect((await p.call('get', `/roster/scout?team=${bad}`)).status).toBe(400);
  });
  it('finds somebody by what it does, and who suits a fight', async () => {
    const p = await game.join(false);
    const given = await Promise.all(['Thimbloom', 'Cinderkid', 'Brinepup', 'Quarrat'].map((name) => game.give(p.id, name, { level: 10 })));
    const found = async (query: string) => (await p.call('get', `/roster?sort=name&${query}`)).body.creatures.map(({ species }: { species: { name: string } }) => species.name);
    expect(await found('search=heals')).toEqual(['Thimbloom']);
    expect(await found('talent=burn')).toEqual(['Cinderkid']);
    expect(await found('strong=true&foes=frost')).toEqual(['Cinderkid']);
    expect(await found(`tier=${given[1] && SPECIES.find(({ name }) => name === 'Cinderkid')!.tier}`)).toContain('Cinderkid');
    // The team itself stays in sight, so a pick never vanishes
    expect(await found(`fits=true&team=${given[3]!.id}`)).toContain('Quarrat');
    for (const bad of ['talent=juggles', 'foes=mustard', 'tier=9']) expect((await p.call('get', `/roster?${bad}`)).status).toBe(400);
  });
  it('scouts a team and whoever is looked at, but nobody else\'s', async () => {
    const [p, stranger] = [await game.join(false), await game.join()];
    const ids = (await Promise.all(['Brinepup', 'Cinderkid', 'Thimbloom', 'Quarrat'].map((name) => game.give(p.id, name, { level: 12 })))).map(({ id }) => id);
    const { status, body } = await p.call('get', `/roster/scout?team=${ids.slice(0, 3)}&looks=${[ids[3], stranger.starterId]}&foes=frost,ember.gale`);
    expect(status).toBe(200);
    expect(body.team).toMatchObject({ covers: [{ foe: ['frost'], weakTo: ['ember', 'lumen'], by: ['Cinderkid'] }, { foe: ['ember', 'gale'] }], bonuses: expect.arrayContaining([expect.stringContaining('Full Crew')]) });
    expect(body.looks).toHaveLength(1);
    expect(body.looks[0]).toMatchObject({ id: ids[3], swaps: [{ place: 0 }, { place: 1 }, { place: 2 }] });
    expect((await p.call('get', `/roster/scout?team=${stranger.starterId}`)).status).toBe(404);
    expect(Object.keys(body.team.axes)).toHaveLength(6);
    const nobody = (await p.call('get', '/roster/scout')).body.team;
    expect([nobody.bonuses, nobody.axes]).toEqual([[], undefined]);
    const { creatureIds } = (await p.call('get', `/roster/suggestion?without=${ids[1]}`)).body;
    expect([...creatureIds].sort()).toEqual([ids[0], ids[2], ids[3]].sort());
  });
});
