import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CareAct, CareBody, CareResult, CompanionView, CoveView, Food, SearchResult } from '@hollowtide/contracts';
import { AFFINITY, RANKS, type CareLog } from '../../src/content/affinity.js';
import { STARTER_PANTRY } from '../../src/content/economy.js';
import { companionOf } from '../../src/content/companions.js';
import { speciesNamed } from '../../src/content/species.js';
import { TIDES } from '../../src/content/tides.js';
import { wishesOf } from '../../src/modules/bond/mood.js';
import { dayOf } from '../../src/modules/journal/calendar.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { vi.useRealTimers(); });

type Player = Awaited<ReturnType<Game['join']>>;
const NAME = 'Brinepup';
const brine = companionOf(speciesNamed(NAME));
const PANTRY = { plum: 5, kelp: 5, nut: 5, root: 5, mint: 5, ribbon: 5, marble: 5, whistle: 5, pebble: 5, posy: 5 };
const DAY = 86_400_000;

// Joining later keeps the login valid on earlier days
const joinedLater = (days = 0) => vi.useFakeTimers({ now: Date.now() + days * DAY, toFake: ['Date'] });
async function meet(affinity = 0, care: CareLog = {}) {
  const p = await game.join();
  await game.stock(p.id, PANTRY);
  const { id } = await game.give(p.id, NAME, { affinity, care });
  const act = async (body: CareBody): Promise<CareResult> => {
    const response = await p.call('post', `/roster/${id}/care`, body);
    expect(response.status, JSON.stringify(response.body)).toBe(200);
    return response.body;
  };
  const bond = async (): Promise<CompanionView> => (await p.call('get', `/roster/${id}/bond`)).body;
  return { p, id, act, bond };
}
const needsItem = (act: CareAct): CareBody => (act === 'feed' ? { act, item: brine.food } : act === 'gift' ? { act, item: brine.gift } : { act });
const affinityOf = async (p: Player, id: string) => (await p.call('get', `/roster/${id}`)).body.bond.affinity as number;

describe('looking after one', () => {
  it('answers in its own way, and saves it', async () => {
    const { p, id, act, bond } = await meet();
    expect((await bond()).tastes).toEqual({ food: null, gift: null, loves: null, dislikes: null, home: null });
    const result = await act({ act: 'feed', item: brine.food });
    expect(result).toMatchObject({ act: 'feed', outcome: 'loved', text: brine.acts.feed, learned: ['food'] });
    expect(result.balances[brine.food]).toBe(PANTRY[brine.food] + STARTER_PANTRY[brine.food]! - 1);
    expect((await bond()).tastes.food).toBe(brine.food);
    expect(await affinityOf(p, id)).toBe(result.gained);
  });
  it('takes one item for one act, also when asked many times at once', async () => {
    const { p, id } = await meet();
    const [{ balances: before }] = [(await p.call('get', '/player')).body];
    const answers = await Promise.all(Array.from({ length: 8 }, () => p.call('post', `/roster/${id}/care`, { act: 'feed', item: brine.food })));
    const results = answers.filter(({ status }) => status === 200).map(({ body }) => body as CareResult);
    expect(results.filter(({ gained }) => gained > 0)).toHaveLength(1);
    const after = (await p.call('get', '/player')).body.balances;
    expect(before[brine.food] - after[brine.food]).toBe(results.length);
    expect(await affinityOf(p, id)).toBe(results.reduce((sum, { gained }) => sum + gained, 0));
  });
  it('pays for each act once a day, and again tomorrow', async () => {
    joinedLater(1);
    const { act, bond } = await meet();
    joinedLater(-1);
    expect((await bond()).spent).toEqual([]);
    const first = await act({ act: 'talk' });
    expect(first.gained).toBeGreaterThan(0);
    expect(first.companion.spent).toEqual(['talk']);
    expect(await act({ act: 'talk' })).toMatchObject({ outcome: 'bored', gained: 0 });
    joinedLater(1);
    expect((await bond()).spent).toEqual([]);
    expect((await act({ act: 'talk' })).gained).toBeGreaterThan(0);
  });
  it('refuses what does not fit, and what is not there', async () => {
    const { p, id } = await meet();
    const ask = (body: object, of = id) => p.call('post', `/roster/${of}/care`, body);
    expect((await ask({ act: 'feed' })).body.error.code).toBe('item_needed');
    expect((await ask({ act: 'feed', item: 'ribbon' })).body.error.code).toBe('wrong_item');
    expect((await ask({ act: 'pet', item: 'plum' })).body.error.code).toBe('wrong_item');
    expect((await ask({ act: 'tickle' })).status).toBe(400);
    await game.db.execute(`update balances set amount = 0 where player_id = '${p.id}' and resource = 'mint'`);
    expect((await ask({ act: 'feed', item: 'mint' })).status).toBe(422);
    const stranger = await meet();
    expect((await ask({ act: 'pet' }, stranger.id)).status).toBe(404);
  });
  it('grants three wishes a day, and counts them for the journal', async () => {
    const { p, id, act, bond } = await meet();
    const wishes = wishesOf(id, brine, dayOf());
    expect((await bond()).wishes.map(({ act: wish }) => wish)).toEqual(wishes);
    for (const wish of wishes) expect((await act(needsItem(wish))).wish, wish).toBe(true);
    expect((await bond()).wishes.every(({ granted }) => granted)).toBe(true);
    const goal = (await p.call('get', '/journal')).body.goals.find((one: { id: string }) => one.id === 'ladder-wishes-1');
    expect(goal.progress).toBe(3);
    expect(await affinityOf(p, id)).toBeGreaterThanOrEqual(3 * (AFFINITY.wish + AFFINITY.care));
  });
});

describe('growing closer', () => {
  it('says which rank was reached and what comes with it', async () => {
    const { act, bond } = await meet(RANKS[2]!.at - 1);
    const { rankUp } = await act({ act: 'talk' });
    expect(rankUp).toMatchObject({ name: 'Friendly', gifts: [{ kind: 'emote', name: brine.emote.name }, { kind: 'idle' }] });
    expect((await bond()).emote).toBe(brine.emote.name);
  });
  it('wears only what it has been given', async () => {
    const { p, id } = await meet(RANKS[3]!.at);
    const wear = (look: object) => p.call('put', `/roster/${id}/look`, look);
    expect((await wear({ accessory: false })).body.creature.bond.look).toEqual({ accessory: false, voice: false, skin: false });
    expect((await wear({ accessory: true })).body.creature.bond.look.accessory).toBe(true);
    for (const look of [{ skin: true }, { voice: true }]) expect((await wear(look)).body.error.code).toBe('look_locked');
    expect((await wear({ crown: true })).status).toBe(400);
  });
  it('plays each scene once for affinity, and keeps later ones back', async () => {
    const { p, id } = await meet(RANKS[3]!.at);
    const watch = (sceneId: string) => p.call('post', `/roster/${id}/scenes`, { sceneId });
    expect((await watch('last')).body.error.code).toBe('scene_locked');
    expect((await watch('third')).status).toBe(404);
    expect((await watch('first')).body.scenes[0]).toMatchObject({ seen: true, title: brine.scenes[0].title });
    await watch('first');
    expect(await affinityOf(p, id)).toBe(RANKS[3]!.at + AFFINITY.scene);
  });
  it('hands in its errand once', async () => {
    const { p, id, bond } = await meet(RANKS[4]!.at - 1);
    const finish = () => p.call('post', `/roster/${id}/errand`);
    expect((await finish()).body.error.code).toBe('no_errand');
    await p.call('post', `/roster/${id}/care`, { act: 'talk' });
    expect((await bond()).errand).toMatchObject({ state: 'active', progress: 0 });
    expect((await finish()).body.error.code).toBe('errand_not_finished');
    const { need } = brine.errand;
    if ('memory' in need) await game.db.execute(`update creatures set memories = '{"${need.memory}": ${need.target}}' where id = '${id}'`);
    if ('visit' in need) await game.db.execute(`update creatures set care = jsonb_set(care, '{visits}', '{"${need.visit}": 9}') where id = '${id}'`);
    if ('care' in need) await game.db.execute(`update creatures set care = jsonb_set(care, '{days}', '{"${need.care}": 99}') where id = '${id}'`);
    const before = await affinityOf(p, id);
    const answers = await Promise.all([finish(), finish()]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await affinityOf(p, id)).toBe(before + AFFINITY.errand);
    expect((await bond()).errand).toMatchObject({ state: 'done', text: brine.errand.done });
  });
  it('keeps the bond through an evolution', async () => {
    const { p, id } = await meet(150);
    await game.db.execute(`update creatures set level = 28, memories = '{"wins": 30}' where id = '${id}'`);
    await game.stock(p.id, { dust: 5000, bell: 5, wick: 5, glass: 5, feather: 5, drop: 5 });
    const path = (await p.call('get', `/roster/${id}`)).body.evolutions.find((one: { ready: boolean }) => one.ready);
    expect(path).toBeDefined();
    const { body } = await p.call('post', `/roster/${id}/evolve`, { targetSpeciesId: path.speciesId });
    expect(body.creature.bond).toMatchObject({ affinity: 150, rankName: 'Close', look: { accessory: true } });
  });
  it('opens the last page of the Almanac to a soulbound friend', async () => {
    const { p, id } = await meet(10);
    const page = async () => (await p.call('get', `/almanac/${speciesNamed(NAME).id}`)).body.bondPage;
    expect(await page()).toEqual({ hint: brine.page.hint, text: null });
    expect((await p.call('get', `/almanac/${speciesNamed('Bogre').id}`)).body.bondPage).toBeNull();
    await game.db.execute(`update creatures set affinity = 400 where id = '${id}'`);
    expect((await page()).text).toBe(brine.page.text);
  });
});

describe('the Cove', () => {
  const coveOf = async (p: Player): Promise<CoveView> => (await p.call('get', '/cove')).body;
  const search = (p: Player, spot: string) => p.call('post', `/cove/spots/${spot}`);
  it('gives something at each spot once a day', async () => {
    joinedLater(1);
    const { p } = await meet();
    joinedLater(-1);
    const answers = await Promise.all(Array.from({ length: 5 }, () => search(p, 'rockpool')));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
    const found: SearchResult = answers.find(({ status }) => status === 200)!.body;
    expect(Object.values(found.balances).reduce((sum, amount) => sum + amount, 0)).toBeGreaterThan(0);
    expect(found.cove.spots.find(({ id }) => id === 'rockpool')!.searched).toBe(true);
    joinedLater(1);
    expect((await search(p, 'rockpool')).status).toBe(200);
  });
  it('opens a corner with each island', async () => {
    const { p } = await meet();
    expect((await coveOf(p)).corners.filter(({ open }) => open).map(({ id }) => id)).toEqual(['shore']);
    expect((await search(p, 'hollowtree')).status).toBe(404);
    await game.db.execute(`insert into island_progress (player_id, island_id, cleared, revealed, completed) values ('${p.id}', 'drybell', '{}', '{}', true)`);
    expect((await coveOf(p)).spots.map(({ id }) => id)).toContain('hollowtree');
    expect((await search(p, 'hollowtree')).status).toBe(200);
    expect((await search(p, 'attic')).status).toBe(404);
  });
  it('is home to the team first, then to whoever is closest', async () => {
    const { p, id } = await meet(90);
    const [far] = [await game.give(p.id, 'Cairnlet')];
    const { crew } = await coveOf(p);
    expect(crew.map((one) => one.id)).toEqual([p.starterId, id, far!.id]);
  });
  it('trades treats on Market Day only, three times', async () => {
    joinedLater(12);
    const { p } = await meet();
    joinedLater(-12);
    const swap = (give: Food, take: Food) => p.call('post', '/cove/swaps', { give, take });
    const dayWith = (id: string) => { for (let i = 1; ; i++) if (TIDES[(dayOf().index + i) % TIDES.length]!.id === id) return Date.now() + i * DAY; };
    vi.setSystemTime(dayWith('gullRaid'));
    expect((await swap('plum', 'nut')).body.error.code).toBe('no_market');
    vi.setSystemTime(dayWith('marketDay'));
    expect((await coveOf(p)).swapsLeft).toBe(3);
    expect((await swap('plum', 'plum')).body.error.code).toBe('same_treat');
    const answers = await Promise.all(Array.from({ length: 5 }, () => swap('plum', 'nut')));
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(3);
    const { balances } = (await p.call('get', '/player')).body;
    expect([balances.plum, balances.nut]).toEqual([PANTRY.plum + 2 - 3, PANTRY.nut + 2 + 3]);
    expect((await coveOf(p)).swapsLeft).toBe(0);
  });
});
