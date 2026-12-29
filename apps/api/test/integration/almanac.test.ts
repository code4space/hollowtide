import { and, eq, like } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AlmanacPage, AlmanacView } from '@hollowtide/contracts';
import { ALMANAC_MILESTONES } from '../../src/content/almanac.js';
import { loreOf } from '../../src/content/lore.js';
import { ROSTER } from '../../src/content/roster.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { SLEEPER_BEASTS, SPECIES, speciesNamed, WARDEN_BEASTS } from '../../src/content/species.js';
import { creatures, ledger } from '../../src/db/schema.js';
import { count } from '../../src/modules/journal/counters.js';
import type { Player } from './adventure-kit.js';
import { tryFor } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const idOf = (name: string) => speciesNamed(name).id;
const listOf = async (p: Player): Promise<AlmanacView> => (await p.call('get', '/almanac')).body;
const pageOf = async (p: Player, name: string): Promise<AlmanacPage> => (await p.call('get', `/almanac/${idOf(name)}`)).body;
const tally = (p: Player, amounts: Parameters<typeof count>[2]) => game.db.transaction((tx) => count(tx, p.id, amounts));
const befriend = (p: Player, amount: number) => game.db.insert(creatures).values(SPECIES.slice(0, amount).map(({ id }) => ({ playerId: p.id, speciesId: id, temperament: 'even' as const })));

describe('the list', () => {
  it('names nothing the player has not met', async () => {
    const p = await game.join(false);
    const almanac = await listOf(p);
    expect(almanac.entries.map(({ id }) => id)).toEqual([...SPECIES, ...WARDEN_BEASTS, ...SLEEPER_BEASTS].map(({ id }) => id));
    expect(almanac).toMatchObject({ befriended: 0, met: 0, total: SPECIES.length });
    expect(almanac.entries.every((entry) => entry.state === 'unknown' && entry.species === null && entry.epithet === null && entry.knowledge === 0 && entry.rumour.length > 0)).toBe(true);
    const sent = JSON.stringify(almanac).toLowerCase();
    for (const { name } of ROSTER) expect(sent).not.toMatch(new RegExp(`\\b${name.toLowerCase()}\\b`));
  });
  it('has at least seven in every chapter and the five beasts apart', async () => {
    const dreams = new Set(SLEEPERS.map(({ familiar }) => idOf(familiar)));
    const chapters = Map.groupBy((await listOf(await game.join(false))).entries.filter(({ id }) => !dreams.has(id)), ({ chapter }) => chapter);
    expect(Object.fromEntries([...chapters].map(([chapter, { length }]) => [chapter, length]))).toEqual({
      tide: 13, ember: 11, bloom: 11, gale: 13, stone: 8, spark: 13, frost: 13, venom: 11, gloom: 8, lumen: 10, warden: 5, sleeper: SLEEPER_BEASTS.length,
    });
    expect(chapters.get('lumen')!.map(({ id }) => id)).toContain(idOf('Wreckluse'));
  });
  it('tells met from befriended, and leaves beasts out of the totals', async () => {
    const p = await game.join();
    game.dice.next = 0.999;
    const { encounter } = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    await tally(p, { [`seen:${idOf('Tollgrim')}`]: 1 });
    const met = await listOf(p);
    expect(met).toMatchObject({ befriended: 1, met: 2, total: SPECIES.length });
    expect(met.entries.find(({ id }) => id === encounter.species.id)).toMatchObject({ state: 'met', knowledge: 1, species: encounter.species });
    expect(met.entries.find(({ id }) => id === idOf('Tollgrim'))).toMatchObject({ chapter: 'warden', state: 'met', species: { name: 'Tollgrim' } });
    game.dice.next = null;
    expect((await tryFor(game, p, 'yes', 'moon')).caught).toBe(true);
    expect(await listOf(p)).toMatchObject({ befriended: 2, met: 2 });
  });
});

describe('a page', () => {
  const lore = loreOf(speciesNamed('Brinepup'));
  const [first, second] = lore.secrets;
  // Every text with the level that opens it
  const OPENS: [text: string, level: number][] = [
    [lore.epithet, 1], [lore.size, 1], [lore.diet, 1], [lore.habitat, 1], [first.hint, 1], [second.hint, 1],
    [lore.origin, 2], [lore.nature, 2], [lore.growth, 2], [lore.note.text, 2], [lore.gift, 3], [first.text, 3], [second.text, 4],
  ];
  it.each<[string, number, (p: Player) => Promise<unknown>]>([
    ['Unmet', 0, () => Promise.resolve()],
    ['Sighted', 1, (p) => tally(p, { [`seen:${idOf('Brinepup')}`]: 1 })],
    ['Befriended', 2, (p) => game.give(p.id, 'Brinepup')],
    ['Trusted', 3, (p) => game.give(p.id, 'Brinepup', { level: 20 })],
    ['Kindred', 4, (p) => game.give(p.id, 'Brinepup', { level: 30, star: 3 })],
  ])('of somebody %s sends that much and no more', async (name, level, reach) => {
    const p = await game.join(false);
    await reach(p);
    const page = await pageOf(p, 'Brinepup');
    expect(page.knowledge).toMatchObject({ level, name });
    expect(page.knowledge.next === null).toBe(level === 4);
    const sent = JSON.stringify(page);
    for (const [text, opens] of OPENS) expect(sent.includes(JSON.stringify(text)), `${opens}: ${text}`).toBe(level >= opens);
    expect([page.skills === null, page.trait === null, page.passive === null]).toEqual([level < 2, level < 2, level < 1]);
    expect(page.secrets.map(({ text }) => text !== null)).toEqual(level === 0 ? [] : [level >= 3, level >= 4]);
    expect(page.entry.rumour).toBe(lore.rumour);
    if (level === 0) expect(sent).not.toContain('Brinepup');
  });
  it('shows the family with only the known names', async () => {
    const p = await game.join(false);
    const pup = await game.give(p.id, 'Brinepup');
    const { family, creatureId, previous, following } = await pageOf(p, 'Brinepup');
    expect(family.map(({ id, from, current }) => [id, from, current])).toEqual([[2101, null, true], [2102, 2101, false], [2103, 2102, false], [2107, 2102, false]]);
    expect(family.map(({ species }) => species?.name ?? null)).toEqual(['Brinepup', null, null, null]);
    expect(family.map(({ whisper }) => whisper !== null)).toEqual([false, true, false, false]);
    expect([creatureId, previous, following]).toEqual([pup.id, null, 2102]);
  });
  it('stays as open as it was after the friend evolved', async () => {
    const p = await game.join(false);
    const kid = await game.give(p.id, 'Cinderkid', { level: 40, star: 3 });
    await game.stock(p.id, { dust: 500 });
    expect((await pageOf(p, 'Cinderkid')).knowledge.level).toBe(4);
    expect((await p.call('post', `/roster/${kid.id}/evolve`, { targetSpeciesId: idOf('Slagbuck') })).status).toBe(200);
    expect(await pageOf(p, 'Cinderkid')).toMatchObject({ knowledge: { level: 4 }, entry: { state: 'befriended' }, creatureId: null });
    expect(await pageOf(p, 'Slagbuck')).toMatchObject({ knowledge: { level: 4 }, creatureId: kid.id });
  });
  it('of a Warden beast opens by facing and beating it', async () => {
    const p = await game.join(false);
    expect(await pageOf(p, 'Tollgrim')).toMatchObject({ habitat: null, skills: null, family: [], knowledge: { level: 0 } });
    await tally(p, { [`seen:${idOf('Tollgrim')}`]: 1, [`wins:${idOf('Tollgrim')}`]: 1 });
    const page = await pageOf(p, 'Tollgrim');
    expect(page).toMatchObject({ knowledge: { level: 2, name: 'Beaten' }, entry: { chapter: 'warden', state: 'met' }, gift: null });
    expect(page.origin).toBe(loreOf(speciesNamed('Tollgrim')).origin);
  });
  it('does not exist for an invented id', async () => {
    const p = await game.join(false);
    expect((await p.call('get', '/almanac/9')).status).toBe(404);
    for (const id of ['abc', '-1', '1.5', '99999999999']) expect((await p.call('get', `/almanac/${id}`)).status, id).toBe(400);
  });
});

describe('milestones', () => {
  const claim = (p: Player, at: number) => p.call('post', '/almanac/milestones', { at });
  it('pay once, however often they are asked for', async () => {
    const p = await game.join(false);
    await befriend(p, 10);
    expect((await listOf(p)).milestones.map(({ state }) => state)).toEqual(['ready', 'active', 'active', 'active', 'active', 'active', 'active']);
    const before = (await p.call('get', '/player')).body.balances;
    const all = await Promise.all(Array.from({ length: 6 }, () => claim(p, 10)));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409, 409]);
    const { reward } = ALMANAC_MILESTONES[0]!;
    const result = all.find(({ status }) => status === 200)!.body;
    expect(result.balances).toEqual(reward);
    expect(result.almanac.milestones[0]).toEqual({ at: 10, reward, state: 'claimed' });
    const after = (await p.call('get', '/player')).body.balances;
    expect([after.draw, after.shell, after.dust]).toEqual([before.draw + reward.draw!, before.shell + reward.shell!, before.dust + reward.dust!]);
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'almanac:%')))).toHaveLength(Object.keys(reward).length);
  });
  it('wait until the book is full enough', async () => {
    const p = await game.join(false);
    await befriend(p, 9);
    await tally(p, Object.fromEntries(WARDEN_BEASTS.map(({ id }) => [`seen:${id}`, 1])));
    expect((await claim(p, 10)).body.error.code).toBe('milestone_not_reached');
    expect((await claim(p, 11)).status).toBe(404);
    expect((await p.call('post', '/almanac/milestones', { at: 10, reward: { moon: 9 } })).status).toBe(400);
  });
});

it('needs a login', async () => {
  for (const path of ['/api/almanac', '/api/almanac/2101']) expect((await request(game.app).get(path)).status).toBe(401);
  expect((await request(game.app).post('/api/almanac/milestones').set('x-requested-with', 'game').send({ at: 10 })).status).toBe(401);
});
