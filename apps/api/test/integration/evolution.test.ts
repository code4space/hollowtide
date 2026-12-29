import { and, eq, like, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CreatureView, EvolveResult } from '@hollowtide/contracts';
import { FRIENDLY, RANKS } from '../../src/content/affinity.js';
import { ECHOES } from '../../src/content/mastery.js';
import type { Memories } from '../../src/content/memories.js';
import { speciesNamed } from '../../src/content/species.js';
import { balances, creatures, families, islandProgress, ledger, players } from '../../src/db/schema.js';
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
const passed = (...names: string[]) => Object.fromEntries(names.map((name) => [idOf(name), { tries: 1, passed: true }]));
// All that a great change into tier 6 asks for, but amber and echoes
const GROWN = { level: 36, affinity: RANKS[FRIENDLY]!.at, care: { echoed: FRIENDLY } } as const;
const hear = (p: Player, name: string, echoes: number) =>
  game.db.insert(families).values({ playerId: p.id, family: idOf(name), echoes, earned: echoes }).onConflictDoUpdate({ target: [families.playerId, families.family], set: { echoes, earned: echoes } });
const echoesOf = async (p: Player, name: string) => (await game.db.select().from(families).where(and(eq(families.playerId, p.id), eq(families.family, idOf(name)))))[0]?.echoes ?? 0;
async function ledgerMatches(p: Player) {
  const sums = await game.db.select({ resource: ledger.resource, total: sql<number>`sum(${ledger.delta})::int` }).from(ledger).where(eq(ledger.playerId, p.id)).groupBy(ledger.resource);
  const rows = await game.db.select().from(balances).where(eq(balances.playerId, p.id));
  expect(Object.fromEntries(sums.map((sum) => [sum.resource, sum.total]))).toEqual(Object.fromEntries(rows.map((row) => [row.resource, row.amount])));
}

interface Case { from: string; to: string; level: number; great?: string; cost: Amounts; finish: (p: Player, id: string, cost: Amounts) => Promise<unknown> }
const finished = (p: Player, islandId: string, cleared: string[] = []) => game.db.insert(islandProgress).values({ playerId: p.id, islandId, cleared, revealed: [], completed: true });
const CASES: [string, Case][] = [
  ['level, dust and wins', { from: 'Brinepup', to: 'Brinehelm', level: 16, cost: { dust: 50 }, finish: (_, id) => remember(id, { wins: 8 }) }],
  ['a keepsake and knockouts', { from: 'Brinehelm', to: 'Buccanotter', level: 36, great: 'Brinepup', cost: { bell: 1, amber: 1 }, finish: (_, id) => remember(id, { knockouts: 25 }) }],
  ['a memory alone', { from: 'Quarrat', to: 'Cragnaw', level: 15, cost: {}, finish: (_, id) => remember(id, { guards: 12 }) }],
  ['kinds of an element', { from: 'Dewmote', to: 'Medusong', level: 14, cost: { dust: 40 }, finish: (p) => Promise.all([game.give(p.id, 'Lampinch'), game.give(p.id, 'Prismite')]) }],
  ['the rank of its signature', { from: 'Erminence', to: 'Stoatiletto', level: 36, great: 'Erminkle', cost: { drop: 1, amber: 1 }, finish: (_, id) => change(id, { signatureSkillRank: 3 }) }],
  ['hidden places', { from: 'Lurelet', to: 'Anglurk', level: 25, cost: { dust: 60 }, finish: (p) => Promise.all([finished(p, 'drybell', ['stair']), finished(p, 'lanternmire', ['hazel'])]) }],
  ['the Tower', { from: 'Lampincer', to: 'Pharoclaw', level: 36, great: 'Lampinch', cost: { amber: 1 }, finish: (p) => game.db.update(players).set({ towerBest: 15 }).where(eq(players.id, p.id)) }],
  ['a finished island', { from: 'Lampincer', to: 'Wreckluse', level: 36, great: 'Lampinch', cost: { drop: 1, amber: 1 }, finish: (p) => finished(p, 'stillwater') }],
  ['its level', { from: 'Hopfuse', to: 'Jackafuse', level: 17, cost: { dust: 60 }, finish: (_, id) => change(id, { level: 18 }) }],
];

describe('evolving', () => {
  it.each(CASES)('waits for %s, then keeps everything that is not the form', async (_, { from, to, level, great, cost, finish }) => {
    const p = await game.join(false);
    if (great) await hear(p, great, 4);
    const row = await game.give(p.id, from, { ...(great && { ...GROWN, trials: passed(to) }), level, star: 4, exp: 11, roleSkillRank: 2, elementSkillRank: 3 });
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
    if (great) expect(await echoesOf(p, great)).toBe(4 - 3 + ECHOES.raised);
    expect(creature.origin).toBe('raised');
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
  it('spends amber and a keepsake together, no dust, and keeps what it remembers', async () => {
    const p = await game.join(false);
    const memories = { guards: 14, wins: 3, rains: 1 };
    const row = await game.give(p.id, 'Slagbuck', { ...GROWN, trials: passed('Forgehorn'), star: 2, memories });
    await hear(p, 'Cinderkid', 3);
    const before = await purseOf(p);
    await game.stock(p.id, { dust: 150, glass: 3, amber: 2 });
    expect((await evolve(p, row.id, 'Forgehorn')).body.balances).toEqual(combined(before, { dust: 150, glass: 2, amber: 1 }));
    expect((await game.db.select().from(creatures).where(eq(creatures.id, row.id)))[0]!.memories).toEqual(memories);
    await ledgerMatches(p);
  });
});

describe('a team', () => {
  it('lets one go that would become the second of its kind', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { dust: 500, glass: 1, amber: 1 });
    await hear(p, 'Cinderkid', 3);
    const [twin, row] = [await game.give(p.id, 'Forgehorn', { level: 40, star: 2 }), await game.give(p.id, 'Slagbuck', { ...GROWN, trials: passed('Forgehorn'), star: 2 })];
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
    await game.stock(p.id, { glass: 1 });
    await hear(p, 'Cinderkid', 3);
    const row = await game.give(p.id, 'Slagbuck', { ...GROWN, trials: passed('Forgehorn'), star: 2 });
    expect(await refused(p, row.id, 'Forgehorn')).toEqual([422, 'not_enough', 'You need 1 Deep Amber']);
    await game.stock(p.id, { amber: 1 });
    await hear(p, 'Cinderkid', 2);
    expect(await refused(p, row.id, 'Forgehorn')).toEqual([422, 'not_enough', 'You need 3 echoes of its family']);
    expect(await purseOf(p)).toMatchObject({ amber: 1, glass: 1 });
    expect(await echoesOf(p, 'Cinderkid')).toBe(2);
    expect((await look(p, row.id)).species.name).toBe('Slagbuck');
  });
  it('sends whoever has not looked into the water yet', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { glass: 1, amber: 1 });
    await hear(p, 'Cinderkid', 3);
    const row = await game.give(p.id, 'Slagbuck', { ...GROWN, star: 2 });
    expect(await refused(p, row.id, 'Forgehorn')).toEqual([422, 'not_ready', expect.stringContaining('Pass its trial')]);
  });
  it('gives away no more than the hint', async () => {
    const p = await game.join(false);
    const row = await game.give(p.id, 'Brinehelm', { level: 30, star: 2 });
    for (const memories of [{}, { knockouts: 8 }]) {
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
    await game.stock(p.id, { dust: 1000, glass: 5, amber: 5 });
    await hear(p, 'Cinderkid', 9);
    const before = await purseOf(p);
    const row = await game.give(p.id, 'Slagbuck', { ...GROWN, trials: passed('Forgehorn'), star: 2 });
    const all = await Promise.all(Array.from({ length: 6 }, () => evolve(p, row.id, 'Forgehorn')));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    expect(await purseOf(p)).toEqual(combined(before, { amber: -1, glass: -1 }));
    expect(await echoesOf(p, 'Cinderkid')).toBe(9 - 3 + ECHOES.raised);
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'evolve:%')))).toHaveLength(2);
  });
  it('takes one of two ways, never both', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { amber: 5, glass: 5, feather: 5 });
    await hear(p, 'Cinderkid', 9);
    const row = await game.give(p.id, 'Slagbuck', { ...GROWN, trials: passed('Forgehorn', 'Blazehart'), star: 2, memories: { reactions: 12 } });
    const all = await Promise.all(['Forgehorn', 'Blazehart', 'Forgehorn', 'Blazehart'].map((to) => evolve(p, row.id, to)));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    const { glass, feather } = await purseOf(p);
    expect(glass + feather).toBe(9);
  });
  it('gives one keepsake to one of two friends', async () => {
    const p = await game.join(false);
    await game.stock(p.id, { glass: 1, amber: 9 });
    await hear(p, 'Cinderkid', 9);
    const ready = { ...GROWN, trials: passed('Forgehorn'), star: 2 };
    const pair = [await game.give(p.id, 'Slagbuck', ready), await game.give(p.id, 'Slagbuck', ready)];
    const all = await Promise.all(pair.map(({ id }) => evolve(p, id, 'Forgehorn')));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 422]);
    expect((await purseOf(p)).glass).toBe(0);
  });
});
