import { and, eq, like } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ApproachView, GachaState, NatureId, OfferResult, Tier, VisitorsPage } from '@hollowtide/contracts';
import { attemptsFor, BASE_CHANCE, CHANCE_CAP, ESCAPE_COMFORT, LURES, MANNERS, RARE_GUARANTEE, RARE_TIER, TRAIL_TRUST } from '../../src/content/capture.js';
import { natureOf } from '../../src/content/companions.js';
import { WELCOME } from '../../src/content/economy.js';
import { PATIENCE } from '../../src/content/places.js';
import { getSpecies, SPECIES, speciesNamed } from '../../src/content/species.js';
import { counters, creatures, encounters, ledger, players, trails } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { bait, draw, guestOf, offer, perfect, shore, tryFor } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const codeOf = async (sent: ReturnType<Player['call']>) => { const { status, body } = await sent; return [status, body.error?.code]; };
const paid = (p: Player, source: string) => game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.source, source)));
const visitors = async (p: Player, page = 1): Promise<VisitorsPage> => (await p.call('get', `/gacha/visitors?page=${page}`)).body;
const kinOf = (p: Player, amount: number, from = 0) => game.db.insert(creatures).values(SPECIES.slice(from, from + amount).map(({ id }) => ({ playerId: p.id, speciesId: id, temperament: 'even' as const })));
// Of the first tier, and nobody's first partner
const COMMON = 'Dewmote';
// Everybody stays a little longer at the home shore
const triesFor = (tier: Tier) => attemptsFor(tier) + PATIENCE;
// Past somebody grown, and onto the trail
const ONTO_THE_TRAIL = 0.02;

describe('a search', () => {
  it('costs one draw and is counted', async () => {
    const p = await game.join();
    const { encounter, balances, pity, waiting }: GachaState = (await draw(p)).body;
    expect(encounter).toMatchObject({ refusals: 0, attempts: triesFor(encounter!.species.tier), place: 'glade', base: BASE_CHANCE[encounter!.species.tier], approach: null, trail: false });
    expect(balances.draw).toBe(WELCOME.draw! - 1);
    expect(waiting).toBe(0);
    expect(pity.drawsSinceRare).toBe(encounter!.species.tier >= RARE_TIER ? 0 : 1);
    expect((await paid(p, 'draw')).map(({ resource, delta, key }) => [resource, delta, key])).toEqual([['draw', -1, `draw:${encounter!.id}`]]);
  });
  it('spends nothing when there is nothing to spend', async () => {
    const p = await game.join();
    await game.stock(p.id, { draw: -WELCOME.draw! });
    expect(await codeOf(draw(p))).toEqual([422, 'not_enough']);
    expect(await shore(p)).toMatchObject({ encounter: null, balances: { draw: 0 }, pity: { drawsSinceRare: 0 } });
    expect((await visitors(p)).total).toBe(0);
  });
  it('waits for the first partner', async () => {
    expect(await codeOf(draw(await game.join(false)))).toEqual([422, 'starter_needed']);
  });
  it('must bring somebody rare in the end, once the rare ones dare to come', async () => {
    const p = await game.join();
    await kinOf(p, 8);
    await game.db.update(players).set({ drawsSinceRare: RARE_GUARANTEE - 1 }).where(eq(players.id, p.id));
    expect((await shore(p)).pity).toMatchObject({ chance: 100, guaranteedAt: RARE_GUARANTEE });
    game.dice.next = 0;
    const { encounter, pity }: GachaState = (await draw(p)).body;
    expect(encounter!.species.tier).toBe(RARE_TIER);
    expect(pity.drawsSinceRare).toBe(0);
  });
  it('lets go of the guest before, whose bait nobody had put out', async () => {
    const p = await game.join();
    const first: GachaState = (await draw(p)).body;
    expect(await codeOf(draw(p))).toEqual([409, 'encounter_changed']);
    const second: GachaState = (await draw(p, first.encounter!.id)).body;
    expect(second.encounter!.id).not.toBe(first.encounter!.id);
    expect(await codeOf(bait(p, first.encounter!))).toEqual([409, 'encounter_changed']);
    expect((await visitors(p)).visitors.map(({ fate }) => fate)).toEqual(['here', 'left']);
    // Going on is no escape
    expect(second.trails).toEqual([]);
  });
});

describe('a lure', () => {
  it.each(LURES)('of $cost $charm calls somebody in place of a search', async ({ charm, cost }) => {
    const p = await game.join();
    await game.stock(p.id, { [charm]: cost });
    const before = (await shore(p)).balances;
    const { encounter, balances, pity }: GachaState = (await draw(p, null, charm)).body;
    expect(encounter).not.toBeNull();
    expect(balances).toEqual({ ...before, [charm]: before[charm] - cost });
    expect(pity.drawsSinceRare).toBe(encounter!.species.tier >= RARE_TIER ? 0 : 1);
    expect(await codeOf(draw(p, null, charm))).toEqual([409, 'encounter_changed']);
  });
  it('cannot be a Moon Charm, and is not thrown for nothing', async () => {
    const p = await game.join();
    expect(await codeOf(draw(p, null, 'moon'))).toEqual([422, 'no_lure']);
    await game.stock(p.id, { pearl: 1 });
    expect(await codeOf(draw(p, null, 'pearl'))).toEqual([422, 'not_enough']);
    expect(await shore(p)).toMatchObject({ encounter: null, balances: { moon: WELCOME.moon, pearl: WELCOME.pearl! + 1 }, pity: { drawsSinceRare: 0 } });
  });
});

describe('an approach', () => {
  it('takes the bait at once, and only once', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    const { encounter, balances }: GachaState = (await bait(p, guest, 'shell')).body;
    expect(balances.shell).toBe(WELCOME.shell! - 1);
    expect(encounter!.approach).toMatchObject({ charm: 'shell' });
    expect(encounter!.approach!.rings.length).toBeGreaterThanOrEqual(3);
    expect(await codeOf(bait(p, guest, 'shell'))).toEqual([409, 'approach_open']);
    expect(await codeOf(bait(p, guest, 'pearl'))).toEqual([409, 'approach_open']);
    const after = (await offer(p, guest, [])).body;
    expect(after.state.balances.shell).toBe(WELCOME.shell! - 1);
    expect((await paid(p, 'approach')).map(({ resource, delta }) => [resource, delta])).toEqual([['shell', -1]]);
  });
  it('is still there after a reload, and nobody new comes before it is over', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    const open: GachaState = (await bait(p, guest)).body;
    for (let i = 0; i < 2; i++) expect(await shore(p)).toEqual(open);
    expect(await codeOf(draw(p, guest.id))).toEqual([409, 'approach_open']);
    expect(await codeOf(draw(p, guest.id, 'reed'))).toEqual([409, 'approach_open']);
    expect((await shore(p)).balances).toEqual(open.balances);
    game.dice.next = 0.999999;
    const { state } = (await offer(p, guest, perfect(open.encounter!.approach!))).body;
    game.dice.next = null;
    expect(state.encounter).toMatchObject({ id: guest.id, approach: null, refusals: 1 });
    expect((await draw(p, guest.id)).status).toBe(200);
  });
  it('comes before the offer', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    expect(await codeOf(offer(p, guest))).toEqual([409, 'no_approach']);
  });
  it('has no rings for a Moon Charm, which is never refused', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, 'Borealynx');
    expect(((await bait(p, guest, 'moon')).body as GachaState).encounter!.approach).toEqual({ charm: 'moon', rings: [], length: 0, breath: null });
    game.dice.next = 0.999999;
    expect((await offer(p, guest, null)).body).toMatchObject({ caught: true, chance: 100, touches: [] });
  });
  it('follows the nature of the guest', async () => {
    const p = await game.join();
    for (const nature of ['mischievous', 'sleepy'] as NatureId[]) {
      const species = SPECIES.find((each) => natureOf(each) === nature && each.tier < 5)!;
      const guest = await guestOf(game, p, species.name);
      expect(guest.nature).toBe(nature);
      const { rings } = ((await bait(p, guest)).body as GachaState).encounter!.approach!;
      expect(rings.filter(({ decoy }) => decoy)).toHaveLength(MANNERS[nature].decoys);
      expect(rings.every(({ pace }) => pace === MANNERS[nature].pace)).toBe(true);
      await game.db.update(encounters).set({ status: 'skipped', approach: null }).where(eq(encounters.id, guest.id));
    }
  });
});

describe('an offer', () => {
  it('pays for good hands, and tells the truth about the chance', async () => {
    const p = await game.join();
    await kinOf(p, 4, 20);
    const before = await guestOf(game, p, COMMON);
    const { least, best } = before.chances.reed;
    expect(best).toBeGreaterThan(least);
    expect(await tryFor(game, p, 'no', 'reed', [])).toMatchObject({ chance: least, quality: 0, caught: false });
    const next = (await shore(p)).encounter!;
    expect(next.chances.reed.least).toBeGreaterThan(least);
    const good = await tryFor(game, p, 'no');
    expect(good).toMatchObject({ chance: next.chances.reed.best, quality: 100, caught: false });
    expect(new Set(good.touches.filter((touch) => touch !== 'ignored'))).toEqual(new Set(['perfect']));
  });
  it('is held through the long rings of the rare, and a run of Perfects makes up for a miss', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, 'Borealynx');
    const { rings, breath } = ((await bait(p, guest)).body as GachaState).encounter!.approach!;
    expect(rings.some(({ hold }) => hold !== null)).toBe(true);
    expect(breath).not.toBeNull();
    game.dice.next = 0.999999;
    const [, ...rest] = perfect({ rings } as ApproachView);
    const { touches, mended, quality }: OfferResult = (await offer(p, guest, rest)).body;
    expect(touches.filter((touch) => touch !== 'ignored')).toEqual(['missed', ...rest.map(() => 'perfect')]);
    expect(mended).toBe(0);
    expect(quality).toBe(94);
  });
  it('still judges bait that was put out before there were long rings', async () => {
    const p = await game.join();
    const old = { opens: 800, meets: 2000, perfect: 90, good: 240, pace: 'even', decoy: false };
    const guest = await guestOf(game, p, COMMON, { approach: { charm: 'reed', rings: [old, { ...old, opens: 1900, meets: 3100 }], length: 4000 } as unknown as ApproachView });
    expect(guest.approach).toMatchObject({ breath: null, rings: [{ hold: null }, { hold: null }] });
    game.dice.next = 0.999999;
    expect((await offer(p, guest, [2000, 3100])).body).toMatchObject({ touches: ['perfect', 'perfect'], quality: 100, mended: null });
  });
  it('is judged once: a repeat or a stale count spends nothing', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    await bait(p, guest);
    game.dice.next = 0.999999;
    const answers = await Promise.all([offer(p, guest), offer(p, guest)]);
    game.dice.next = null;
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await codeOf(offer(p, guest))).toEqual([409, 'encounter_changed']);
    expect(await codeOf(bait(p, guest))).toEqual([409, 'encounter_changed']);
    expect(await codeOf(bait(p, { id: guest.id, refusals: 2 }))).toEqual([409, 'encounter_changed']);
    const { encounter, balances } = await shore(p);
    expect([encounter!.refusals, balances.reed]).toEqual([1, WELCOME.reed! - 1]);
    // The next bait is a new one
    expect((await bait(p, encounter!)).status).toBe(200);
    expect((await shore(p)).balances.reed).toBe(WELCOME.reed! - 2);
  });
  it('can be left to the crew also when its friend of that kind has grown up', async () => {
    const p = await game.join();
    const { id } = await game.give(p.id, COMMON);
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, id));
    const guest = await guestOf(game, p, COMMON);
    const { encounter } = await shore(p);
    expect([encounter!.befriended, encounter!.meeting === 'crew']).toEqual([true, false]);
    await bait(p, guest);
    expect((await offer(p, guest, null)).status).toBe(200);
  });
  it('can be left to the crew only when the crew knows the kind', async () => {
    const p = await game.join();
    const stranger = await guestOf(game, p, COMMON);
    await bait(p, stranger);
    expect(await codeOf(offer(p, stranger, null))).toEqual([422, 'not_known']);
    expect((await shore(p)).encounter).toMatchObject({ refusals: 0, approach: { charm: 'reed' } });
    await game.give(p.id, COMMON);
    game.dice.next = 0.999999;
    const { touches, quality } = (await offer(p, stranger, null)).body;
    expect(new Set(touches)).toEqual(new Set(['good']));
    expect(quality).toBe(50);
  });
  it('makes trust grow with every refusal, up to the cap', async () => {
    const p = await game.join();
    await guestOf(game, p, COMMON);
    const seen: number[] = [];
    for (let i = 0; i < triesFor(1) - 1; i++) {
      seen.push((await shore(p)).encounter!.chances.reed.best);
      expect(await tryFor(game, p, 'no')).toMatchObject({ escaped: false, consolation: {}, state: { encounter: { refusals: i + 1 } } });
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)!).toBeLessThanOrEqual(CHANCE_CAP);
    expect(seen.at(-1)!).toBeGreaterThan(seen[0]!);
  });
});

describe('an escape', () => {
  const chase = async (p: Player, tier: Tier) => { for (let i = 0; i < triesFor(tier) - 1; i++) await tryFor(game, p, 'no'); return tryFor(game, p, 'no'); };
  it('comes after the last attempt, with some dust and a trail', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    const { dust } = (await shore(p)).balances;
    const last = await chase(p, 1);
    expect(last).toMatchObject({ caught: false, escaped: true, consolation: ESCAPE_COMFORT, state: { encounter: null, balances: { dust: dust + ESCAPE_COMFORT.dust! }, trails: [{ species: { name: COMMON }, escapes: 1 }] } });
    expect((await visitors(p)).visitors).toMatchObject([{ id: guest.id, fate: 'escaped', refusals: triesFor(1) }]);
    expect(await codeOf(offer(p, { id: guest.id, refusals: triesFor(1) }))).toEqual([409, 'encounter_changed']);
    await guestOf(game, p, COMMON);
    expect((await chase(p, 1)).state.trails).toMatchObject([{ escapes: 2 }]);
    expect(await paid(p, 'escape')).toHaveLength(2);
  });
  it('is made up for: whoever comes back along a trail trusts more, and the trail ends', async () => {
    const p = await game.join();
    await game.db.insert(trails).values({ playerId: p.id, speciesId: speciesNamed(COMMON).id, escapes: 1 });
    game.dice.next = ONTO_THE_TRAIL;
    const { encounter }: GachaState = (await draw(p)).body;
    game.dice.next = null;
    expect(encounter).toMatchObject({ species: { name: COMMON }, trail: true, refusals: 0 });
    const plain = await guestOf(game, await game.join(), COMMON);
    const trust = (parts: typeof plain.parts) => parts.find(({ id }) => id === 'trust')?.factor ?? 1;
    expect([trust(plain.parts), trust(encounter!.parts)]).toEqual([1, 1 + 0.25 * TRAIL_TRUST]);
    expect((await tryFor(game, p, 'yes')).state.trails).toEqual([]);
  });
  it('takes nobody away who never got bait', async () => {
    const p = await game.join();
    const guest = await guestOf(game, p, COMMON);
    await draw(p, guest.id);
    expect((await shore(p)).trails).toEqual([]);
    expect(await paid(p, 'escape')).toEqual([]);
  });
});

describe('guests of an old party', () => {
  const gather = async (p: Player, names: string[], values: Partial<typeof encounters.$inferInsert> = {}) => {
    const cameAt = new Date(Date.now() - 86_400_000);
    await game.db.insert(encounters).values(names.map((name, i) => ({ playerId: p.id, speciesId: speciesNamed(name).id, status: i ? 'waiting' as const : 'open' as const, createdAt: cameAt, ...values })));
  };
  const CROWD = ['Brinepup', 'Dewmote', 'Slagbuck', 'Quarrat', 'Kitelet'];
  it('step forward one by one, and cost nothing more', async () => {
    const p = await game.join();
    await gather(p, CROWD);
    const met: string[] = [];
    let state = await shore(p);
    for (let left = CROWD.length - 1; left >= 0; left--) {
      expect(state.waiting).toBe(left);
      met.push(state.encounter!.species.name);
      if (left) state = (await draw(p, state.encounter!.id)).body;
    }
    expect(met.sort()).toEqual([...CROWD].sort());
    expect(state.balances.draw).toBe(WELCOME.draw);
    expect(state.pity.drawsSinceRare).toBe(0);
    // Now a search is a search again
    expect((await draw(p, state.encounter!.id)).body.balances.draw).toBe(WELCOME.draw! - 1);
  });
  it('move up when the one in front joins', async () => {
    const p = await game.join();
    await gather(p, CROWD);
    const { encounter } = await shore(p);
    const { state, caught } = await tryFor(game, p, 'yes');
    expect(caught).toBe(true);
    expect(state.waiting).toBe(CROWD.length - 2);
    expect(state.encounter!.id).not.toBe(encounter!.id);
    expect((await bait(p, state.encounter!)).status).toBe(200);
  });
  it('stay for one more attempt, however often they have refused', async () => {
    const p = await game.join();
    await gather(p, ['Brinepup'], { failedThrows: 9 });
    expect((await shore(p)).encounter).toMatchObject({ refusals: 9, attempts: 10 });
    expect(await tryFor(game, p, 'no')).toMatchObject({ escaped: true });
  });
});

describe('a guest', () => {
  it('is new once, then known, then crew', async () => {
    const p = await game.join();
    game.dice.next = 0.999;
    const first: GachaState = (await draw(p)).body;
    expect(first.encounter).toMatchObject({ meeting: 'new', epithet: expect.any(String), rumour: expect.any(String) });
    // Coming back to the page changes nothing
    expect((await shore(p)).encounter!.meeting).toBe('new');
    const again: GachaState = (await draw(p, first.encounter!.id)).body;
    expect(again.encounter).toMatchObject({ species: first.encounter!.species, meeting: 'known' });
    await game.give(p.id, getSpecies(first.encounter!.species.id).name);
    expect((await shore(p)).encounter!.meeting).toBe('crew');
  });
  it('comes from deeper water the more kinds have been befriended', async () => {
    const p = await game.join();
    expect((await shore(p)).standing).toEqual({ kinds: 1, tier: 5, next: { tier: 6, at: 6 }, newcomer: 2 });
    await kinOf(p, 25);
    const { standing } = await shore(p);
    expect(standing).toMatchObject({ tier: 8, next: null, newcomer: 0 });
    expect(standing.kinds).toBeGreaterThanOrEqual(25);
  });
  it('likes a lead of its own element', async () => {
    const p = await game.join();
    const friend = await game.give(p.id, 'Slagbuck');
    const partIds = async () => (await shore(p)).encounter!.parts.filter(({ factor }) => factor !== 1).map(({ id }) => id);
    await guestOf(game, p, SPECIES.find(({ elements, name }) => elements.includes('ember') && name !== 'Slagbuck')!.name);
    await game.db.update(players).set({ loadout: [] }).where(eq(players.id, p.id));
    expect(await partIds()).not.toContain('company');
    await game.db.update(players).set({ loadout: [friend.id] }).where(eq(players.id, p.id));
    expect(await partIds()).toContain('company');
  });
});

describe('the visitors', () => {
  it('are remembered with how it ended, newest first', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const first: GachaState = (await draw(p)).body;
    const second: GachaState = (await draw(p, first.encounter!.id)).body;
    await tryFor(game, p, 'yes', 'shell');
    const third: GachaState = (await draw(p)).body;
    const { visitors: rows, tally, ...counts } = await visitors(p);
    expect(rows.map(({ id }) => id)).toEqual([third, second, first].map(({ encounter }) => encounter!.id));
    expect(rows.map(({ fate }) => fate)).toEqual(['here', 'joined', 'left']);
    expect(counts).toEqual({ total: 3, page: 1, pageCount: 1 });
    expect([tally.reduce((sum, { met }) => sum + met, 0), tally.reduce((sum, { joined }) => sum + joined, 0)]).toEqual([3, 1]);
    expect(await visitors(other)).toMatchObject({ visitors: [], total: 0 });
    expect((await p.call('get', '/gacha/visitors?page=0')).status).toBe(400);
  });
  it('come in pages', async () => {
    const p = await game.join();
    await game.db.insert(encounters).values(Array.from({ length: 35 }, (_, i) => ({ playerId: p.id, speciesId: SPECIES[i]!.id, status: 'skipped' as const })));
    const [one, two] = [await visitors(p), await visitors(p, 2)];
    expect([one.visitors.length, two.visitors.length, one.pageCount]).toEqual([30, 5, 2]);
    expect(new Set([...one.visitors, ...two.visitors].map(({ id }) => id)).size).toBe(35);
  });
  it('count a Moon Charm for the Journal, and every friend once', async () => {
    const p = await game.join();
    await guestOf(game, p, COMMON);
    await tryFor(game, p, 'yes', 'moon');
    const tallied = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.period, ''), like(counters.key, '%o%')));
    expect(Object.fromEntries(tallied.map(({ key, value }) => [key, value]))).toMatchObject({ moonCharmsUsed: 1 });
  });
});
