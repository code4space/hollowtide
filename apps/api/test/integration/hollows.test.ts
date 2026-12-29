import { and, eq, like } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AlmanacPage, GachaState, LookAroundResult, OfferResult, PlaceId, ShadowBody } from '@hollowtide/contracts';
import { attemptsFor, TIERS } from '../../src/content/capture.js';
import { WELCOME } from '../../src/content/economy.js';
import { foundLine, GROWN_STAR, grownLevelOf, grownOf, onlyIn, passingAt, placeNamed, placesOf, PLACE_IDS, poolOf } from '../../src/content/places.js';
import { getSpecies, SPECIES, speciesNamed } from '../../src/content/species.js';
import { HOLLOW_TALES } from '../../src/content/tales/hollows.js';
import { counters, creatures, encounters, families, ledger, players, trails } from '../../src/db/schema.js';
import { weekOf } from '../../src/modules/journal/calendar.js';
import { seenKey } from '../../src/modules/journal/counters.js';
import { openIsland, type Player } from './adventure-kit.js';
import { bait, befriend, draw, goTo, guestOf, offer, placeIn, shore, tryFor, wanderer, wandererAt } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const codeOf = async (sent: ReturnType<Player['call']>) => { const { status, body } = await sent; return [status, body.error?.code]; };
const choose = (p: Player, index: ShadowBody['index']) => p.call('post', '/gacha/shadow', { index });
const lookAt = (p: Player) => p.call('post', '/gacha/look');
const pointAt = (p: Player, element: string | null) => p.call('post', '/gacha/lens', { element });
const rowsOf = (p: Player) => game.db.select().from(encounters).where(eq(encounters.playerId, p.id));
const metBy = async (p: Player) => (await game.db.select({ key: counters.key }).from(counters).where(and(eq(counters.playerId, p.id), like(counters.key, 'seen:%')))).map(({ key }) => key);
const pageOf = async (p: Player, name: string): Promise<AlmanacPage> => (await p.call('get', `/almanac/${speciesNamed(name).id}`)).body;
// Somebody ordinary, in a tier with neighbours
const ORDINARY = 0.4;
// The very first kind of a later form, in the lowest dice
const GROWN = 0;

describe('the hollows', () => {
  it('open one after another, and say what opens them', async () => {
    const p = await game.join();
    const { place, places } = await shore(p);
    expect(place).toBe('glade');
    expect(places.map(({ id, open }) => [id, open])).toEqual([['glade', true], ['stair', false], ['orrery', false]]);
    expect(places.map(({ opensWith }) => opensWith)).toEqual([null, 'Finish Lanternmire', 'Finish Kiln Atoll']);
    for (const closed of ['stair', 'orrery'] as PlaceId[]) expect(await codeOf(goTo(p, closed))).toEqual([403, 'feature_locked']);
    expect((await shore(p)).place).toBe('glade');
    await openIsland(game, p, 'lanternmire', { completed: true });
    expect((await shore(p)).places.map(({ open }) => open)).toEqual([true, true, false]);
    expect((await goTo(p, 'stair')).status).toBe(200);
    expect(await codeOf(goTo(p, 'orrery'))).toEqual([403, 'feature_locked']);
    expect(await codeOf(p.call('post', '/gacha/place', { place: 'cellar' }))).toEqual([400, expect.any(String)]);
  });
  it('tell of the arrival once, and remember where the player stands', async () => {
    const p = await wanderer(game);
    // Nobody has searched yet
    expect(placeIn(await shore(p), 'glade').arrival).toEqual(HOLLOW_TALES.glade.arrival);
    const first: GachaState = (await goTo(p, 'stair')).body;
    expect(first.place).toBe('stair');
    expect(placeIn(first, 'stair').arrival).toEqual(HOLLOW_TALES.stair.arrival);
    expect(placeIn(await shore(p), 'stair').arrival).toBeNull();
    await goTo(p, 'glade');
    expect(placeIn((await goTo(p, 'stair')).body, 'stair').arrival).toBeNull();
    game.dice.next = ORDINARY;
    await draw(p);
    expect(placeIn(await shore(p), 'glade').arrival).toBeNull();
  });
  it('wait until the guest has been seen to', async () => {
    const p = await wanderer(game);
    await guestOf(game, p, 'Dewmote');
    expect(await codeOf(goTo(p, 'orrery'))).toEqual([409, 'guest_waits']);
    expect((await goTo(p, 'glade')).status).toBe(200);
    await tryFor(game, p, 'yes');
    expect((await goTo(p, 'orrery')).body.place).toBe('orrery');
  });
  it('bring their own guests, who remember where they came', async () => {
    const p = await wandererAt(game, 'orrery');
    let current: string | null = null;
    await game.stock(p.id, { draw: 12 });
    for (let i = 0; i < 12; i++) {
      const { encounter }: GachaState = (await draw(p, current)).body;
      expect(encounter!.place).toBe('orrery');
      expect([...poolOf('orrery'), ...grownOf('orrery')].map(({ id }) => id)).toContain(encounter!.species.id);
      if (!encounter!.grown) expect(encounter!.attempts).toBe(attemptsFor(encounter!.species.tier));
      current = encounter!.id;
    }
  });
  it('share one promise', async () => {
    const p = await wanderer(game);
    await befriend(game, p, SPECIES.slice(0, 8));
    await game.db.update(players).set({ drawsSinceRare: 29 }).where(eq(players.id, p.id));
    const { pity }: GachaState = (await goTo(p, 'stair')).body;
    expect(pity).toMatchObject({ drawsSinceRare: 29, chance: 100 });
    game.dice.next = 0;
    expect((await draw(p)).body.encounter).toMatchObject({ species: { tier: 6 }, place: 'stair', grown: null });
    expect((await shore(p)).pity.drawsSinceRare).toBe(0);
  });
  it('keep quiet about everybody the player has not met', async () => {
    const p = await wanderer(game);
    const starter = (await p.call('get', `/roster/${p.starterId}`)).body.species.name as string;
    for (const { id, kinds, passing, rare, grown } of (await shore(p)).places) {
      const pool = poolOf(id);
      expect([kinds.all, kinds.onlyHere.length, grown]).toEqual([pool.length, pool.filter(onlyIn).length, placeNamed(id).grown]);
      for (const { species } of kinds.onlyHere) if (species) expect(species.name).toBe(starter);
      if (passing!.species) expect(passing!.species.name).toBe(starter);
      expect(rare).toBe(0);
    }
    for (const id of PLACE_IDS) await game.db.insert(counters).values({ playerId: p.id, key: seenKey(passingAt(id, weekOf().index).id), period: '', value: 1 }).onConflictDoNothing();
    await befriend(game, p, SPECIES.slice(0, 40));
    const known = await shore(p);
    for (const id of PLACE_IDS) expect(placeIn(known, id).passing).toMatchObject({ species: { name: passingAt(id, weekOf().index).name }, endsAt: weekOf().endsAt });
    expect(known.places.map(({ rare }) => rare)).toEqual([4, 7, 8]);
  });
});

describe('the lens', () => {
  it('turns only where it stands, and only to what lives there', async () => {
    const p = await wanderer(game);
    expect(await codeOf(pointAt(p, 'gale'))).toEqual([422, 'no_lens']);
    await goTo(p, 'orrery');
    expect(placeIn((await pointAt(p, 'spark')).body, 'orrery').lens).toBe('spark');
    for (const wrong of ['ember', 'tide', 'moon']) expect((await pointAt(p, wrong)).status).toBe(400);
    const { places } = await shore(p);
    expect(places.map(({ lens }) => lens)).toEqual([null, null, 'spark']);
    expect(placeIn((await pointAt(p, null)).body, 'orrery').lens).toBeNull();
  });
});

describe('two shadows', () => {
  const risen = async () => {
    const p = await wandererAt(game, 'stair');
    game.dice.next = ORDINARY;
    const state: GachaState = (await draw(p)).body;
    game.dice.next = null;
    return { p, state, shadows: state.shadows! };
  };
  it('rise in place of a guest, of one tier, without a name', async () => {
    const { p, state, shadows } = await risen();
    expect(state.encounter).toBeNull();
    expect(state.balances.draw).toBe(WELCOME.draw! - 1);
    const [row] = await rowsOf(p);
    const kinds = row!.shadows!.map(getSpecies);
    expect(new Set(kinds).size).toBe(2);
    expect(kinds.map(({ tier }) => tier)).toEqual([shadows.tier, shadows.tier]);
    expect(shadows.options.map(({ index, elements }) => [index, elements])).toEqual(kinds.map(({ elements }, i) => [i, elements]));
    for (const { name } of kinds) for (const { hint } of shadows.options) expect(hint).not.toContain(name);
    for (const option of shadows.options) expect(Object.keys(option).sort()).toEqual(['elements', 'hint', 'index', 'meeting', 'sprite']);
  });
  it('do not change for a reload, another search or another hollow', async () => {
    const { p, state, shadows } = await risen();
    for (let i = 0; i < 2; i++) expect(await shore(p)).toEqual(state);
    for (const id of [null, shadows.id]) expect(await codeOf(draw(p, id))).toEqual([409, 'shadows_wait']);
    expect(await codeOf(goTo(p, 'glade'))).toEqual([409, 'shadows_wait']);
    expect(await codeOf(bait(p, { id: shadows.id, refusals: 0 }))).toEqual([409, 'shadows_wait']);
    expect(await codeOf(offer(p, { id: shadows.id, refusals: 0 }))).toEqual([409, 'shadows_wait']);
    expect(await shore(p)).toEqual(state);
  });
  it('are nobody the player has met, until one of them is called', async () => {
    const { p } = await risen();
    const [row] = await rowsOf(p);
    const [left, right] = row!.shadows as [number, number];
    const before = await metBy(p);
    expect((await p.call('get', '/gacha/visitors?page=1')).body).toMatchObject({ visitors: [], total: 0, tally: TIERS.map((tier) => ({ tier, met: 0, joined: 0 })) });
    const { encounter, shadows }: GachaState = (await choose(p, 1)).body;
    expect(shadows).toBeNull();
    expect(encounter).toMatchObject({ species: { id: right }, place: 'stair', refusals: 0, trail: false });
    const met = (await metBy(p)).filter((key) => !before.includes(key));
    expect(met).not.toContain(seenKey(left));
    if (!before.includes(seenKey(right))) expect(met).toEqual([seenKey(right)]);
    expect((await p.call('get', '/gacha/visitors?page=1')).body).toMatchObject({ visitors: [{ species: { id: right }, fate: 'here' }], total: 1 });
    // One search, however it ended
    expect((await shore(p)).pity.drawsSinceRare).toBe(1);
    expect(await codeOf(choose(p, 0))).toEqual([409, 'no_shadows']);
  });
  it('answer only one call', async () => {
    const { p } = await risen();
    const answers = await Promise.all([choose(p, 0), choose(p, 1)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await rowsOf(p)).toHaveLength(1);
    expect((await p.call('post', '/gacha/shadow', { index: 2 })).status).toBe(400);
  });
  it('may hide somebody from a trail, whose trail only ends when it joins', async () => {
    const p = await wandererAt(game, 'stair');
    const lost = speciesNamed('Lurelet').id;
    await game.db.insert(trails).values({ playerId: p.id, speciesId: lost, escapes: 1 });
    game.dice.next = 0.02;
    await draw(p);
    game.dice.next = null;
    const [row] = await rowsOf(p);
    expect(row).toMatchObject({ speciesId: lost, trail: true });
    const other: GachaState = (await choose(p, row!.shadows!.indexOf(lost) ? 0 : 1)).body;
    expect(other.encounter).toMatchObject({ trail: false });
    expect(other.encounter!.species.id).not.toBe(lost);
    expect((await tryFor(game, p, 'yes')).state.trails).toMatchObject([{ species: { id: lost } }]);
  });
});

describe('a look around', () => {
  it('finds something small once a day at every hollow', async () => {
    const p = await wanderer(game);
    const { dust } = (await shore(p)).balances;
    const { text, balances, state }: LookAroundResult = (await lookAt(p)).body;
    expect(HOLLOW_TALES.glade.finds).toContain(text);
    expect(balances.dust).toBeGreaterThanOrEqual(8);
    expect(state.balances.dust).toBe(dust + balances.dust!);
    expect(state.places.map(({ look }) => look)).toEqual([false, true, true]);
    expect(await codeOf(lookAt(p))).toEqual([409, 'already_looked']);
    await goTo(p, 'stair');
    expect(HOLLOW_TALES.stair.finds).toContain((await lookAt(p)).body.text);
    const paid = await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.source, 'hollow'), eq(ledger.resource, 'dust')));
    expect(paid).toHaveLength(2);
  });
  it('is paid once for two hands at the same time', async () => {
    const p = await game.join();
    const answers = await Promise.all([lookAt(p), lookAt(p), lookAt(p)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409]);
  });
});

describe('somebody grown', () => {
  const comes = async (p: Player) => { game.dice.next = GROWN; const { encounter }: GachaState = (await draw(p)).body; game.dice.next = null; return encounter!; };
  it('joins with its level, two stars and its signature', async () => {
    const p = await game.join();
    const guest = await comes(p);
    const species = getSpecies(guest.species.id);
    const level = grownLevelOf(species)!;
    expect(guest).toMatchObject({ grown: { level }, meeting: 'new', trail: false });
    const { creature, duplicate }: OfferResult = await tryFor(game, p, 'yes');
    expect(creature).toMatchObject({ level, star: GROWN_STAR, origin: 'grown', species: { id: species.id } });
    expect(creature!.skills.find(({ signature }) => signature)!.unlocksAt).toBeNull();
    expect(duplicate).toBeNull();
  });
  it('teaches the one at home up to its own level, and nothing is lost', async () => {
    const p = await game.join();
    const guest = await comes(p);
    const { name } = guest.species;
    const owned = await game.give(p.id, name, { level: 6, star: 3, affinity: 40 });
    const { duplicate, creature } = await tryFor(game, p, 'yes');
    expect(duplicate).toMatchObject({ learned: { from: 6, to: guest.grown!.level }, echoes: 2 });
    expect(creature).toMatchObject({ id: owned.id, level: guest.grown!.level });
    const [row] = await game.db.select().from(creatures).where(eq(creatures.id, owned.id));
    expect(row).toMatchObject({ affinity: 40, origin: owned.origin });
    expect(row!.star).toBeGreaterThanOrEqual(3);
  });
  it('never pulls anybody down who has learned more', async () => {
    const p = await game.join();
    const guest = await comes(p);
    const owned = await game.give(p.id, guest.species.name, { level: 60, star: 2 });
    const { duplicate } = await tryFor(game, p, 'yes');
    expect(duplicate).not.toHaveProperty('learned');
    expect((await game.db.select().from(creatures).where(eq(creatures.id, owned.id)))[0]!.level).toBe(60);
  });
});

describe('the family of a guest', () => {
  it('speaks for it, more the closer it is', async () => {
    const p = await game.join();
    await guestOf(game, p, 'Hopfuse');
    const kin = async () => (await shore(p)).encounter!.parts.find(({ id }) => id === 'kin');
    const isStarter = (await p.call('get', `/roster/${p.starterId}`)).body.species.name === 'Hopfuse';
    if (!isStarter) expect(await kin()).toBeUndefined();
    const friend = await game.give(p.id, 'Jackafuse');
    expect((await kin())!.factor).toBeCloseTo(1.15);
    await game.db.update(creatures).set({ affinity: 100_000 }).where(eq(creatures.id, friend.id));
    expect((await kin())!.factor).toBeCloseTo(1.4);
  });
  it('makes the rings glow wider, mastery as well', async () => {
    const glowFor = async (prepare: (p: Player) => Promise<unknown>) => {
      const p = await game.join();
      await prepare(p);
      const guest = await guestOf(game, p, 'Hopfuse');
      return ((await bait(p, guest)).body as GachaState).encounter!.approach!.rings[0]!.good;
    };
    const plain = await glowFor(async () => undefined);
    const known = await glowFor((p) => game.db.insert(families).values({ playerId: p.id, family: speciesNamed('Hopfuse').id, echoes: 2, earned: 2 }));
    const loved = await glowFor((p) => game.give(p.id, 'Jackafuse', { affinity: 100_000 }));
    expect(known).toBeGreaterThan(plain);
    expect(loved).toBeGreaterThan(known);
  });
});

describe('what was saved before the hollows', () => {
  it('a guest without a hollow is still met at the home shore', async () => {
    const p = await game.join();
    await game.db.insert(encounters).values({ playerId: p.id, speciesId: speciesNamed('Slagbuck').id });
    const { place, encounter } = await shore(p);
    expect(place).toBe('glade');
    expect(encounter).toMatchObject({ place: 'glade', grown: null, species: { name: 'Slagbuck' } });
    const { creature } = await tryFor(game, p, 'yes');
    expect(creature).toMatchObject({ level: 1, star: 1 });
    expect(creature!.origin).toBeNull();
  });
  it('a trail of a later form leads to the young of its family, and ends with it', async () => {
    const p = await game.join();
    const [old, young] = [speciesNamed('Slagbuck'), speciesNamed('Cinderkid')];
    await game.db.insert(trails).values([{ playerId: p.id, speciesId: old.id, escapes: 2 }, { playerId: p.id, speciesId: young.id, escapes: 1 }]);
    expect((await shore(p)).trails).toMatchObject([{ species: { name: 'Cinderkid' }, escapes: 3, leadsTo: placesOf(young) }]);
    game.dice.next = 0.02;
    expect((await draw(p)).body.encounter).toMatchObject({ species: { name: 'Cinderkid' }, trail: true, grown: null });
    expect((await tryFor(game, p, 'yes')).state.trails).toEqual([]);
    expect(await game.db.select().from(trails).where(eq(trails.playerId, p.id))).toEqual([]);
  });
  it('a trail of somebody who came grown brings it back grown', async () => {
    const p = await game.join();
    const lost = speciesNamed('Slagbuck');
    await game.db.insert(encounters).values({ playerId: p.id, speciesId: lost.id, status: 'escaped', grownLevel: grownLevelOf(lost) });
    await game.db.insert(trails).values({ playerId: p.id, speciesId: lost.id, escapes: 1 });
    game.dice.next = 0.02;
    expect((await draw(p)).body.encounter).toMatchObject({ species: { name: 'Slagbuck' }, trail: true, grown: { level: grownLevelOf(lost) } });
  });
  it('a trail is followed only where its kind lives', async () => {
    const p = await wandererAt(game, 'orrery');
    await game.db.insert(trails).values({ playerId: p.id, speciesId: speciesNamed('Lurelet').id, escapes: 1 });
    game.dice.next = 0.02;
    expect((await draw(p)).body.encounter).toMatchObject({ trail: false });
  });
});

describe('a page of the Almanac', () => {
  it('says where somebody lives once it has been met, and how well its family is known', async () => {
    const p = await game.join();
    expect(await pageOf(p, 'Borealynx')).toMatchObject({ found: null, mastery: { rank: 0, family: speciesNamed('Borealynx').id } });
    for (const name of ['Borealynx', 'Slagbuck', 'Nyumbra', 'Buoyant']) await game.db.insert(counters).values({ playerId: p.id, key: seenKey(speciesNamed(name).id), period: '', value: 1 });
    expect((await pageOf(p, 'Borealynx')).found).toEqual({ places: [{ id: 'stair', name: 'The Sunken Stair' }], text: foundLine(speciesNamed('Borealynx')) });
    expect((await pageOf(p, 'Slagbuck')).found!.places).toEqual([{ id: 'glade', name: 'The Reed Hollow' }]);
    for (const name of ['Nyumbra', 'Buoyant']) expect((await pageOf(p, name)).found).toEqual({ places: [], text: foundLine(speciesNamed(name)) });
    await game.db.insert(families).values({ playerId: p.id, family: speciesNamed('Cinderkid').id, echoes: 1, earned: 5 });
    expect((await pageOf(p, 'Slagbuck')).mastery).toMatchObject({ rank: 2, echoes: 1, family: speciesNamed('Cinderkid').id });
  });
});
