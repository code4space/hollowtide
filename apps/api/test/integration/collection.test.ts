import { and, eq, sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ThrowResult } from '@hollowtide/contracts';
import { DUPLICATE_DUST, DUPLICATE_STAR_LIMIT, duplicateShards, WELCOME } from '../../src/content/economy.js';
import { SPECIES } from '../../src/content/species.js';
import { balances, creatures, ledger } from '../../src/db/schema.js';
import { grantReward } from '../../src/economy/ledger.js';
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
  it('spends a draw, then a charm, and adds the catch', async () => {
    const p = await game.join();
    const drawn = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    expect(drawn.balances.draw).toBe(WELCOME.draw! - 1);
    game.dice.next = 0;
    const result: ThrowResult = (await p.call('post', '/gacha/throw', { encounterId: drawn.encounter.id, charm: 'shell' })).body;
    expect(result.caught).toBe(true);
    expect(result.state.balances.shell).toBe(WELCOME.shell! - 1);
    expect(result.state.encounter).toBeNull();
    await ledgerMatches(p.id);
  });
  it('keeps the encounter after a miss and raises the chance', async () => {
    const p = await game.join();
    game.dice.next = 0.999;
    const { encounter } = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    expect(encounter.species.tier).toBe(8);
    const result: ThrowResult = (await p.call('post', '/gacha/throw', { encounterId: encounter.id, charm: 'reed' })).body;
    expect(result).toMatchObject({ caught: false, chance: 8, state: { encounter: { id: encounter.id, failedThrows: 1, chances: { reed: 13 } } } });
  });
  it('charges once when a draw or throw is sent in parallel', async () => {
    const p = await game.join();
    // Never the kind of a starter
    game.dice.next = 0.999;
    const draws = await Promise.all(Array.from({ length: 5 }, () => p.call('post', '/gacha/draw', { currentEncounterId: null })));
    expect(draws.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409]);
    const { encounter } = draws.find((r) => r.status === 200)!.body;
    game.dice.next = 0;
    const throws = await Promise.all(Array.from({ length: 5 }, () => p.call('post', '/gacha/throw', { encounterId: encounter.id, charm: 'moon' })));
    expect(throws.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await p.call('get', '/player')).body).toMatchObject({ creatureCount: 2, balances: { draw: WELCOME.draw! - 1, moon: 0 } });
    expect(await game.db.select().from(creatures).where(and(eq(creatures.playerId, p.id), eq(creatures.speciesId, encounter.species.id)))).toMatchObject([{ star: 1 }]);
    await ledgerMatches(p.id);
  });
  it('ignores client-made odds, stats and foreign encounters', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const { encounter } = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    expect((await p.call('post', '/gacha/throw', { encounterId: encounter.id, charm: 'reed', baseExp: 1 })).status).toBe(400);
    expect((await other.call('post', '/gacha/throw', { encounterId: encounter.id, charm: 'reed' })).status).toBe(409);
  });
  it('refuses to go below zero', async () => {
    const p = await game.join();
    await grant(p.id, { moon: -1 }, 'drain');
    const { encounter } = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    const response = await p.call('post', '/gacha/throw', { encounterId: encounter.id, charm: 'moon' });
    expect([response.status, response.body.error.code]).toEqual([422, 'not_enough']);
  });
  it('turns duplicates into the first stars, then shards', async () => {
    const p = await game.join();
    const owned = await game.give(p.id, 'Filabee', { star: DUPLICATE_STAR_LIMIT - 1 });
    const { addCreature } = await import('../../src/modules/roster/service.js');
    const add = (key: string) => game.db.transaction((tx) => addCreature(tx, p.id, 2604, key));
    expect((await add('one')).duplicate).toEqual({ starGained: true, shards: 0, dust: DUPLICATE_DUST });
    expect((await add('two')).duplicate).toEqual({ starGained: false, shards: duplicateShards(3), dust: DUPLICATE_DUST });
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
    const ember = (await p.call('get', '/roster?element=ember')).body.creatures;
    expect(ember.length).toBeGreaterThan(0);
    expect(ember.every((c: { species: { elements: string[] } }) => c.species.elements.includes('ember'))).toBe(true);
  });
  it('tells what a team does together before the battle says the same', async () => {
    const [p, stranger] = [await game.join(false), await game.join()];
    const ids = (await Promise.all(['Toadstork', 'Nudibaron', 'Apothecat'].map((name) => game.give(p.id, name, { level: 30 })))).map(({ id }) => id);
    const team = await p.call('get', `/roster/team?ids=${ids.join()}`);
    expect([team.status, team.body.bonds.length > 0]).toEqual([200, true]);
    const { battle } = (await p.call('post', '/battles', { mode: 'normal', creatureIds: ids })).body;
    expect(battle.teamBonuses).toEqual(team.body.bonuses);
    expect((await p.call('get', `/roster/team?ids=${stranger.starterId}`)).status).toBe(404);
    for (const bad of ['', 'nobody', [...ids, stranger.starterId].join()]) expect((await p.call('get', `/roster/team?ids=${bad}`)).status).toBe(400);
  });
});
