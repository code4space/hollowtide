import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CreatureView, MillView, ReadResult, ShiftResult, StartShiftBody } from '@hollowtide/contracts';
import { BOOKS } from '../../src/content/books.js';
import { MILL_LEVELS, shiftExp } from '../../src/content/mill.js';
import { MASTERY_AT } from '../../src/content/mastery.js';
import { speciesNamed } from '../../src/content/species.js';
import { counters, creatures, families, islandProgress, players, shifts } from '../../src/db/schema.js';
import { expToNext } from '../../src/engine/stats.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const HOUR = 3_600_000;
const mill = async (p: Player): Promise<MillView> => (await p.call('get', '/mill')).body;
const look = async (p: Player, id: string): Promise<CreatureView> => (await p.call('get', `/roster/${id}`)).body;
const send = (p: Player, creatureId: string, body: Partial<StartShiftBody> = {}) => p.call('post', '/mill/shifts', { creatureId, program: 'wheel', hours: 8, ...body });
const home = async (p: Player, shiftId: string): Promise<ShiftResult> => (await p.call('post', `/mill/shifts/${shiftId}/home`)).body;
const codeOf = async (sent: Promise<{ body: { error?: { code: string } } }>) => (await sent).body.error?.code;
const at = (p: Player, millLevel: number) => game.db.update(players).set({ millLevel }).where(eq(players.id, p.id));
// As if it had started that much sooner
async function later(shiftId: string, hours: number) {
  const [row] = await game.db.select().from(shifts).where(eq(shifts.id, shiftId));
  await game.db.update(shifts).set({ startedAt: new Date(row!.startedAt.getTime() - hours * HOUR), endsAt: new Date(row!.endsAt.getTime() - hours * HOUR) }).where(eq(shifts.id, shiftId));
}

// Four at home, the strongest is level 30
async function harbour(level = 1) {
  const p = await game.join(false);
  await at(p, level);
  const rows = [
    await game.give(p.id, 'Brinehelm', { level: 30, star: 3 }), await game.give(p.id, 'Halcyora', { level: 24, star: 2 }),
    await game.give(p.id, 'Slagbuck', { level: 22, star: 2 }), await game.give(p.id, 'Dewmote', { level: 10, star: 2, exp: 20 }), await game.give(p.id, 'Quarrat', { level: 5, star: 2 }),
  ];
  const [best, second, third, young, small] = rows.map(({ id }) => id) as [string, string, string, string, string];
  return { p, best, second, third, young, small };
}
const start = async (p: Player, id: string, body?: Partial<StartShiftBody>) => {
  const { status, body: view } = await send(p, id, body);
  expect(status, JSON.stringify(view)).toBe(201);
  return (view as MillView).workers.find(({ creature }) => creature.id === id)!;
};

describe('a shift', () => {
  it('keeps the promise of its forecast, and waits for as long as it takes', async () => {
    const { p, young } = await harbour();
    const [, , long] = (await p.call('get', `/mill/forecast?creatureId=${young}&program=wheel`)).body;
    const worker = await start(p, young);
    expect(worker).toMatchObject({ ready: false, forecast: long, hours: 8 });
    expect(long.exp).toBe(shiftExp('wheel', 8, 10, 1));
    await later(worker.id, 100);
    expect((await mill(p)).workers[0]).toMatchObject({ ready: true, soFar: long.exp });
    const result = await home(p, worker.id);
    expect(result).toMatchObject({ early: false, expGained: long.exp, levelBefore: 10, balances: {}, echoes: 0, mastery: null, mill: { workers: [] } });
    expect([result.creature.level, (await look(p, young)).level]).toEqual([long.levelTo, long.levelTo]);
    expect((await look(p, young)).awayUntil).toBeNull();
    expect((await p.call('post', `/mill/shifts/${worker.id}/home`)).status).toBe(404);
  });
  it('gives part of it to whoever is called home early', async () => {
    const { p, young } = await harbour();
    const { id, forecast } = await start(p, young);
    await later(id, 4);
    const result = await home(p, id);
    expect(result.early).toBe(true);
    expect(Math.abs(result.expGained - forecast.exp / 2)).toBeLessThanOrEqual(2);
    expect((await game.db.select().from(shifts).where(eq(shifts.id, id)))[0]).toMatchObject({ status: 'called' });
  });
  it('never lifts anybody above the strongest at home', async () => {
    const { p, best, second } = await harbour();
    await game.db.update(creatures).set({ level: 11 }).where(eq(creatures.playerId, p.id));
    await game.db.update(creatures).set({ level: 12 }).where(eq(creatures.id, best));
    expect((await mill(p)).ceiling).toEqual({ level: 12, name: 'Brinehelm' });
    const { id, forecast } = await start(p, second);
    expect(forecast).toMatchObject({ levelTo: 12, capped: true });
    await later(id, 8);
    const { creature, expGained } = await home(p, id);
    expect([creature.level, creature.exp, expGained]).toEqual([12, 0, expToNext(11)]);
  });
  it('pays once, however often it is asked', async () => {
    const { p, young } = await harbour(2);
    const { id } = await start(p, young, { program: 'errands', hours: 4 });
    await later(id, 4);
    const all = await Promise.all(Array.from({ length: 5 }, () => p.call('post', `/mill/shifts/${id}/home`)));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 404, 404, 404, 404]);
    const { balances, expGained } = all.find(({ status }) => status === 200)!.body as ShiftResult;
    expect(expGained).toBe(0);
    expect(balances.dust).toBeGreaterThan(0);
    const purse = (await p.call('get', '/player')).body.balances;
    for (const [resource, amount] of Object.entries(balances)) expect(purse[resource], resource).toBeGreaterThanOrEqual(amount as number);
  });
  it('brings errands and echoes only when it is done', async () => {
    const { p, young, small } = await harbour(3);
    const [errand, song] = [await start(p, young, { program: 'errands', hours: 4 }), await start(p, small, { program: 'songs' })];
    await later(errand.id, 3);
    await later(song.id, 7);
    expect(await home(p, errand.id)).toMatchObject({ early: true, balances: {} });
    expect(await home(p, song.id)).toMatchObject({ early: true, echoes: 0, mastery: null });
    const again = await start(p, small, { program: 'songs' });
    await later(again.id, 8);
    expect(await home(p, again.id)).toMatchObject({ early: false, echoes: 1, mastery: { echoes: 1, earned: 1 } });
  });
});

describe('whoever is away', () => {
  it('is asked for nothing else', async () => {
    const { p, best, second, third, young } = await harbour();
    await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'drybell', cleared: [], revealed: [], completed: true });
    await start(p, young);
    expect((await look(p, young)).awayUntil).not.toBeNull();
    const team = [best, young];
    const refusals = await Promise.all([
      codeOf(p.call('post', '/battles', { mode: 'normal', creatureIds: team })), codeOf(p.call('post', '/battles', { mode: 'highStakes', creatureIds: team, wagerId: best })),
      codeOf(p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: team })), codeOf(p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })),
      codeOf(p.call('post', '/deep/fights', { sleeperId: 'harrowhull', depth: 1, creatureIds: team })), codeOf(p.call('put', '/player/loadout', { creatureIds: team })),
      codeOf(send(p, young)), codeOf(p.call('post', `/roster/${young}/read`, { book: 'notes', count: 1 })),
    ]);
    expect(refusals).toEqual(Array(8).fill('at_the_mill'));
    const { status, body: suggested } = await p.call('get', '/roster/suggestion');
    expect(status).toBe(200);
    expect(JSON.stringify(suggested)).toContain(best);
    expect(JSON.stringify(suggested)).not.toContain(young);
    expect((await p.call('post', '/battles', { mode: 'normal', creatureIds: [best, second, third] })).status).toBe(201);
  });
  it('gives up its place in the team, and never leaves it empty', async () => {
    const { p, best, second, young } = await harbour(2);
    const loadout = async () => (await p.call('get', '/player')).body.loadout;
    await p.call('put', '/player/loadout', { creatureIds: [young, second] });
    await start(p, young);
    expect(await loadout()).toEqual([second]);
    await start(p, second);
    expect(await loadout()).toEqual([best]);
  });
  it('does not teach the others while it is gone', async () => {
    const { p, best } = await harbour();
    await start(p, best);
    expect((await mill(p)).ceiling).toEqual({ level: 24, name: 'Halcyora' });
  });
});

describe('the mill refuses', () => {
  it('somebody who is out already', async () => {
    const [sailing, climbing, fighting] = [await harbour(), await harbour(), await harbour()];
    expect((await sailing.p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [sailing.young] })).status).toBe(201);
    expect((await climbing.p.call('post', '/tower/runs', { creatureIds: [climbing.young], floor: 1 })).status).toBe(201);
    expect((await fighting.p.call('post', '/battles', { mode: 'normal', creatureIds: [fighting.young] })).status).toBe(201);
    expect([await codeOf(send(sailing.p, sailing.young)), await codeOf(send(climbing.p, climbing.young)), await codeOf(send(fighting.p, fighting.young))]).toEqual(['on_expedition', 'on_climb', 'in_battle']);
  });
  it('to take the last three, or more than it has room for', async () => {
    const { p, best, second, young, small } = await harbour(5);
    await start(p, young);
    await start(p, small);
    expect(await codeOf(send(p, second))).toBe('nobody_left');
    const other = await harbour(1);
    await start(other.p, other.young);
    expect(await codeOf(send(other.p, other.small))).toBe('mill_full');
    expect((await mill(p)).workers).toHaveLength(2);
    expect((await look(p, best)).awayUntil).toBeNull();
  });
  it('what is not running, or not for that long, and somebody else\'s Familiar', async () => {
    const [{ p, young }, other] = [await harbour(), await harbour()];
    expect(await codeOf(send(p, young, { program: 'songs' }))).toBe('program_locked');
    expect(await codeOf(send(p, young, { hours: 7 }))).toBe('wrong_hours');
    expect((await send(p, other.young)).status).toBe(404);
    const { id } = await start(other.p, other.young);
    expect((await p.call('post', `/mill/shifts/${id}/home`)).status).toBe(404);
  });
});

describe('mending the mill', () => {
  it('costs what the table says, level by level', async () => {
    const { p } = await harbour();
    await game.stock(p.id, { dust: 199 - ((await p.call('get', '/player')).body.balances.dust as number) });
    expect(await codeOf(p.call('post', '/mill/upgrade'))).toBe('not_enough');
    await game.stock(p.id, MILL_LEVELS.slice(1).map(({ cost }) => cost).reduce((sum, cost) => ({ dust: sum.dust! + (cost.dust ?? 0), wick: 1, glass: 1, amber: 2 }), { dust: 0 }));
    for (const { places } of MILL_LEVELS.slice(1)) expect((await p.call('post', '/mill/upgrade')).body.places).toBe(places);
    expect((await mill(p)).upgrade).toBeNull();
    expect(await codeOf(p.call('post', '/mill/upgrade'))).toBe('mill_done');
    expect((await p.call('get', '/player')).body.balances).toMatchObject({ dust: 199, wick: 0, glass: 0, amber: 0 });
  });
  it('is paid once when asked twice at the same time', async () => {
    const { p } = await harbour();
    await game.stock(p.id, { dust: 500 });
    await Promise.all([p.call('post', '/mill/upgrade'), p.call('post', '/mill/upgrade')]);
    expect((await mill(p)).level).toBe(2);
  });
});

describe('reading aloud', () => {
  const read = (p: Player, id: string, book: keyof typeof BOOKS, count: number) => p.call('post', `/roster/${id}/read`, { book, count });
  it('teaches what the book says, and gives back what is not needed', async () => {
    const { p, young } = await harbour();
    await game.stock(p.id, { log: 3 });
    const one = (await read(p, young, 'log', 1)).body as ReadResult;
    expect(one).toMatchObject({ used: 1, expGained: BOOKS.log.exp, levelBefore: 10, balances: { log: 2 } });
    await game.db.update(creatures).set({ level: 29, exp: 0 }).where(eq(creatures.id, young));
    await game.stock(p.id, { notes: 20 });
    const rest = (await read(p, young, 'notes', 20)).body as ReadResult;
    const used = Math.ceil(expToNext(29) / BOOKS.notes.exp);
    expect(rest).toMatchObject({ used, expGained: expToNext(29), creature: { level: 30, exp: 0 }, balances: { notes: 20 - used } });
  });
  it('stops at the strongest, and never opens a book for nothing', async () => {
    const { p, best, second } = await harbour();
    await game.stock(p.id, { memoir: 2, notes: 2 });
    expect(await codeOf(read(p, best, 'notes', 1))).toBe('knows_it_all');
    await game.db.update(creatures).set({ level: 29 }).where(eq(creatures.id, second));
    expect(await codeOf(read(p, second, 'memoir', 1))).toBe('book_too_long');
    expect((await p.call('get', '/player')).body.balances).toMatchObject({ memoir: 2, notes: 2 });
  });
  it('needs the book', async () => {
    const { p, young } = await harbour();
    expect((await read(p, young, 'log', 1)).body.error.code).toMatch(/not_enough|insufficient/);
    expect((await look(p, young)).exp).toBe(20);
  });
  it('goes a quarter further in a family that learns fast', async () => {
    const { p, young } = await harbour();
    const earned = MASTERY_AT.find(([rank]) => rank === 4)![1];
    await game.db.insert(families).values({ playerId: p.id, family: speciesNamed('Dewmote').id, echoes: 0, earned });
    await game.stock(p.id, { log: 1 });
    expect((await read(p, young, 'log', 1)).body.expGained).toBe(BOOKS.log.exp * 1.25);
  });
});

it('is closed until the guide is done, and counts whole shifts for the Journal', async () => {
  const fresh = await game.join(false, true);
  expect((await fresh.call('get', '/mill')).status).toBe(403);
  const { p, young } = await harbour();
  const { id } = await start(p, young, { hours: 1 });
  await later(id, 1);
  await home(p, id);
  await home(p, (await start(p, young)).id);
  const counted = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.key, 'millShifts'), eq(counters.period, '')));
  expect(counted.map(({ value }) => value)).toEqual([1]);
});
