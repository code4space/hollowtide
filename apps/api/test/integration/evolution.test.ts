import { and, eq, like, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CreatureView, EvolveResult } from '@hollowtide/contracts';
import type { Memories } from '../../src/content/memories.js';
import { speciesNamed } from '../../src/content/species.js';
import { balances, creatures, islandProgress, ledger, players } from '../../src/db/schema.js';
import { combined, type Amounts } from '../../src/economy/ledger.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const idOf = (name: string) => speciesNamed(name).id;
const evolve = (p: Player, id: string, to: string) => p.call('post', `/roster/${id}/evolve`, { targetSpeciesId: idOf(to) });
const look = async (p: Player, id: string): Promise<CreatureView> => (await p.call('get', `/roster/${id}`)).body;
const pathTo = ({ evolutions }: CreatureView, to: string) => evolutions.find(({ speciesId }) => speciesId === idOf(to))!;
const purseOf = async (p: Player) => (await p.call('get', '/player')).body.balances;
const change = (id: string, values: Partial<typeof creatures.$inferInsert>) => game.db.update(creatures).set(values).where(eq(creatures.id, id));
const remember = (id: string, memories: Memories) => change(id, { memories });
async function ledgerMatches(p: Player) {
  const sums = await game.db.select({ resource: ledger.resource, total: sql<number>`sum(${ledger.delta})::int` }).from(ledger).where(eq(ledger.playerId, p.id)).groupBy(ledger.resource);
  const rows = await game.db.select().from(balances).where(eq(balances.playerId, p.id));
  expect(Object.fromEntries(sums.map((sum) => [sum.resource, sum.total]))).toEqual(Object.fromEntries(rows.map((row) => [row.resource, row.amount])));
}

interface Case { from: string; to: string; level: number; cost: Amounts; finish: (p: Player, id: string, cost: Amounts) => Promise<unknown> }
const finished = (p: Player, islandId: string, cleared: string[] = []) => game.db.insert(islandProgress).values({ playerId: p.id, islandId, cleared, revealed: [], completed: true });
const CASES: [string, Case][] = [
  ['level, dust and wins', { from: 'Brinepup', to: 'Brinehelm', level: 16, cost: { dust: 50 }, finish: (_, id) => remember(id, { wins: 8 }) }],
  ['a keepsake and knockouts', { from: 'Brinehelm', to: 'Buccanotter', level: 32, cost: { bell: 1 }, finish: (_, id) => remember(id, { knockouts: 25 }) }],
  ['a memory alone', { from: 'Quarrat', to: 'Cragnaw', level: 15, cost: {}, finish: (_, id) => remember(id, { guards: 12 }) }],
  ['kinds of an element', { from: 'Dewmote', to: 'Medusong', level: 14, cost: { dust: 40 }, finish: (p) => Promise.all([game.give(p.id, 'Lampinch'), game.give(p.id, 'Prismite')]) }],
  ['the rank of its signature', { from: 'Erminence', to: 'Stoatiletto', level: 32, cost: { drop: 1 }, finish: (_, id) => change(id, { signatureSkillRank: 3 }) }],
  ['hidden places', { from: 'Lurelet', to: 'Anglurk', level: 25, cost: { dust: 60 }, finish: (p) => Promise.all([finished(p, 'drybell', ['stair']), finished(p, 'lanternmire', ['hazel'])]) }],
  ['the Tower', { from: 'Lampincer', to: 'Pharoclaw', level: 34, cost: { dust: 100 }, finish: (p) => game.db.update(players).set({ towerBest: 15 }).where(eq(players.id, p.id)) }],
  ['a finished island', { from: 'Lampincer', to: 'Wreckluse', level: 34, cost: { drop: 1 }, finish: (p) => finished(p, 'stillwater') }],
  ['its level', { from: 'Hopfuse', to: 'Jackafuse', level: 17, cost: { dust: 60 }, finish: (_, id) => change(id, { level: 18 }) }],
];

describe('evolving', () => {
  it.each(CASES)('waits for %s, then keeps everything that is not the form', async (_, { from, to, level, cost, finish }) => {
    const p = await game.join(false);
    const row = await game.give(p.id, from, { level, star: 4, exp: 11, roleSkillRank: 2, elementSkillRank: 3 });
    await game.stock(p.id, { wick: 2 });
    const before = await purseOf(p);
    await game.stock(p.id, cost);
    expect(pathTo(await look(p, row.id), to)).toMatchObject({ ready: false, species: null, changes: null });
    expect((await evolve(p, row.id, to)).status).toBe(422);
    await finish(p, row.id, cost);

    const old = await look(p, row.id);
    const { ready, species, changes } = pathTo(old, to);
    expect([ready, species!.name]).toEqual([true, to]);
    const response = await evolve(p, row.id, to);
    expect(response.status).toBe(200);
    const { creature, from: past, balances: left }: EvolveResult = response.body;
    expect(past).toEqual({ species: old.species, stats: old.stats, power: old.power });
    expect(creature).toMatchObject({ id: row.id, level: old.level, star: 4, exp: 11, temperament: old.temperament, wins: old.wins, species, stats: changes!.stats, trait: changes!.trait, passive: changes!.passive });
    expect(creature.skills.map(({ rank }) => rank)).toEqual(old.skills.map(({ rank }) => rank));
    expect(creature.skills).toMatchObject([changes!.knack, changes!.element, changes!.signature]);
    expect(creature.ultimate).toMatchObject(changes!.ultimate);
    expect(creature.species.role).toBe(changes!.role);
    expect(left).toEqual(before);
    expect(await purseOf(p)).toEqual(before);
    await ledgerMatches(p);
  });
  it('lists only those that are ready when asked', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { dust: 500 });
    const ready = await game.give(p.id, 'Prismite', { level: 14, memories: { knockouts: 20 } });
    await game.give(p.id, 'Yaklet', { level: 2 });
    await game.give(p.id, 'Halcyora', { level: 20 });
    const { creatures: found, total } = (await p.call('get', '/roster?ready=true')).body;
    expect([found.map(({ id }: CreatureView) => id), total]).toEqual([[ready.id], 1]);
    expect((await p.call('get', '/roster?ready=perhaps')).status).toBe(400);
  });
  it('spends dust and a keepsake together, and keeps what it remembers', async () => {
    const p = await game.join(false);
    const memories = { guards: 14, wins: 3, rains: 1 };
    const row = await game.give(p.id, 'Slagbuck', { level: 34, star: 2, memories });
    const before = await purseOf(p);
    await game.stock(p.id, { dust: 150, glass: 3 });
    expect((await evolve(p, row.id, 'Forgehorn')).body.balances).toEqual(combined(before, { dust: 50, glass: 2 }));
    expect((await game.db.select().from(creatures).where(eq(creatures.id, row.id)))[0]!.memories).toEqual(memories);
    await ledgerMatches(p);
  });
});

describe('a team', () => {
  it('lets one go that would become the second of its kind', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { dust: 500, glass: 1 });
    const [twin, row] = [await game.give(p.id, 'Forgehorn', { level: 40, star: 2 }), await game.give(p.id, 'Slagbuck', { level: 34, star: 2 })];
    const loadout = async () => (await p.call('get', '/player')).body.loadout;
    expect((await p.call('put', '/player/loadout', { creatureIds: [row.id, twin.id] })).status).toBe(200);
    expect((await evolve(p, row.id, 'Forgehorn')).status).toBe(200);
    expect(await loadout()).toEqual([twin.id]);
    const cinder = await game.give(p.id, 'Cinderkid', { level: 60, star: 2 });
    await p.call('put', '/player/loadout', { creatureIds: [cinder.id, twin.id] });
    expect((await evolve(p, cinder.id, 'Slagbuck')).status).toBe(200);
    expect(await loadout()).toEqual([cinder.id, twin.id]);
  });
});

describe('a refusal', () => {
  const refused = async (p: Player, id: string, to: string) => { const { status, body } = await evolve(p, id, to); return [status, body.error?.code, body.error?.message]; };
  it('names a known cost, and spends nothing', async () => {
    const p = await game.join(false);
    const { dust } = await purseOf(p);
    await game.stock(p.id, { dust: 99 - dust, glass: 1 });
    const row = await game.give(p.id, 'Slagbuck', { level: 34, star: 2 });
    expect(await refused(p, row.id, 'Forgehorn')).toEqual([422, 'not_enough', 'You need 100 dust']);
    expect(await purseOf(p)).toMatchObject({ dust: 99, glass: 1 });
    expect((await look(p, row.id)).species.name).toBe('Slagbuck');
  });
  it('gives away no more than the hint', async () => {
    const p = await game.join(false);
    const row = await game.give(p.id, 'Brinehelm', { level: 32, star: 2 });
    for (const memories of [{}, { knockouts: 25 }]) {
      await remember(row.id, memories);
      const [status, code, message] = await refused(p, row.id, 'Buccanotter');
      expect([status, code]).toEqual([422, 'not_ready']);
      expect(message).not.toMatch(/\d|Bell|Buccanotter/);
    }
  });
  it('of a wrong target, a last form or somebody else', async () => {
    const [p, other] = [await game.join(false), await game.join(false)];
    const row = await game.give(p.id, 'Cinderkid', { level: 60, star: 2 });
    await game.stock(p.id, { dust: 500, glass: 1 });
    for (const to of ['Forgehorn', 'Blazehart', 'Cinderkid', 'Medusong']) expect((await refused(p, row.id, to))[1]).toBe('invalid_evolution');
    expect((await refused(other, row.id, 'Slagbuck'))[0]).toBe(404);
    expect((await p.call('post', `/roster/${row.id}/evolve`, { targetSpeciesId: idOf('Slagbuck'), dust: 0 })).status).toBe(400);
  });
});

describe('the same request many times', () => {
  it('evolves and pays once', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { dust: 1000, glass: 5 });
    const before = await purseOf(p);
    const row = await game.give(p.id, 'Slagbuck', { level: 40, star: 2 });
    const all = await Promise.all(Array.from({ length: 6 }, () => evolve(p, row.id, 'Forgehorn')));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    expect(await purseOf(p)).toEqual(combined(before, { dust: -100, glass: -1 }));
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'evolve:%')))).toHaveLength(2);
  });
  it('takes one of two ways, never both', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { dust: 1000, glass: 5, feather: 5 });
    const row = await game.give(p.id, 'Slagbuck', { level: 40, star: 2, memories: { reactions: 12 } });
    const all = await Promise.all(['Forgehorn', 'Blazehart', 'Forgehorn', 'Blazehart'].map((to) => evolve(p, row.id, to)));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    const { glass, feather } = await purseOf(p);
    expect(glass + feather).toBe(9);
  });
  it('gives one keepsake to one of two friends', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { glass: 1, dust: 1000 });
    const pair = [await game.give(p.id, 'Slagbuck', { level: 40, star: 2 }), await game.give(p.id, 'Slagbuck', { level: 40, star: 2 })];
    const all = await Promise.all(pair.map(({ id }) => evolve(p, id, 'Forgehorn')));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 422]);
    expect((await purseOf(p)).glass).toBe(0);
  });
});
