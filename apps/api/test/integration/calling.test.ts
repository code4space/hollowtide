import { and, eq, like } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { CallPlan, CallResult, GachaState } from '@hollowtide/contracts';
import { attemptsFor, ESCAPE_COMFORT, RARE_GUARANTEE } from '../../src/content/capture.js';
import { HOLLOW_TALES } from '../../src/content/tales/hollows.js';
import { PATIENCE, poolOf } from '../../src/content/places.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { counters, creatures, encounters, ledger, trails } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { bait, befriend, draw, goTo, guestOf, placeIn, shore, wanderer } from './catching-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const PLAN: CallPlan = { place: 'glade', tier: null, species: null, bait: ['reed'], offers: 3 };
const NO = 0.999999;
// Past somebody grown, and answered with a yes by nearly everybody
const YES = 0.1;
const send = (p: Player, plan: Partial<CallPlan> = {}, currentEncounterId: string | null = null) => p.call('post', '/gacha/call', { plan: { ...PLAN, ...plan }, currentEncounterId });
const call = async (p: Player, plan: Partial<CallPlan> = {}, currentEncounterId: string | null = null): Promise<CallResult> => {
  const { status, body } = await send(p, plan, currentEncounterId);
  if (status !== 200) throw new Error(JSON.stringify(body));
  return body;
};
const codeOf = async (sent: ReturnType<Player['call']>) => { const { status, body } = await sent; return [status, body.error?.code]; };
const WILD = SPECIES.filter(({ source }) => source === 'wild');
// Every wild kind is in the crew, or only those that are named
async function captain(crew = WILD) {
  const p = await wanderer(game);
  await game.db.delete(creatures).where(eq(creatures.playerId, p.id));
  // Its starter was never here either
  await game.db.delete(counters).where(and(eq(counters.playerId, p.id), like(counters.key, 'kin:%')));
  await befriend(game, p, crew);
  await game.stock(p.id, { draw: 40, reed: 60 });
  return p;
}
const allBut = (...names: string[]) => WILD.filter(({ name }) => !names.includes(name));

describe('calling', () => {
  it('opens with 24 kinds', async () => {
    const p = await wanderer(game);
    expect(await codeOf(send(p))).toEqual([403, 'feature_locked']);
    await befriend(game, p, SPECIES.slice(0, 25));
    expect((await send(p)).status).toBe(200);
  });
  it('searches once and wins over somebody the crew knows', async () => {
    const p = await captain();
    const { balances } = await shore(p);
    game.dice.next = YES;
    const { guest, outcome, offers, duplicate, spent, stop, state } = await call(p);
    expect(guest).toMatchObject({ meeting: 'crew', grown: false, trail: false });
    expect([outcome, stop, offers.length]).toEqual(['joined', null, 1]);
    expect(offers[0]).toMatchObject({ charm: 'reed', accepted: true });
    expect(duplicate).toMatchObject({ starGained: true, echoes: 2 });
    expect(spent).toEqual({ draw: 1, reed: 1 });
    expect(state).toMatchObject({ encounter: null, shadows: null, balances: { draw: balances.draw - 1, reed: balances.reed - 1 } });
  });
  it('offers exactly the chance of a hand that is always Good, never of a Perfect', async () => {
    const p = await captain();
    game.dice.next = NO;
    const { guest, offers, outcome } = await call(p, { offers: 1 });
    expect(outcome).toBe('passedBy');
    const other = await captain();
    const { chances } = await guestOf(game, other, guest!.species.name);
    game.dice.next = null;
    await bait(other, (await shore(other)).encounter!);
    game.dice.next = NO;
    const { encounter } = await shore(other);
    const byHand = (await other.call('post', '/gacha/offer', { encounterId: encounter!.id, refusals: 0, touches: null })).body;
    expect(byHand).toMatchObject({ quality: 50, chance: offers[0]!.chance });
    expect(new Set(byHand.touches.filter((touch: string) => touch !== 'ignored'))).toEqual(new Set(['good']));
    expect(offers[0]!.chance).toBeLessThan(chances.reed.best);
  });
  it('lets go of somebody after the offers of the plan, without a trail', async () => {
    const p = await captain();
    game.dice.next = NO;
    const { offers, outcome, spent, state } = await call(p, { offers: 2 });
    expect([outcome, offers.map(({ accepted }) => accepted)]).toEqual(['passedBy', [false, false]]);
    expect(offers[1]!.chance).toBeGreaterThanOrEqual(offers[0]!.chance);
    expect(spent).toEqual({ draw: 1, reed: 2 });
    expect(state).toMatchObject({ encounter: null, trails: [] });
  });
  it('leaves a trail when somebody flees, and the dust that comes with it', async () => {
    const p = await captain();
    const guest = await guestOf(game, p, 'Dewmote', { failedThrows: attemptsFor(1) + PATIENCE - 1 });
    const { dust } = (await shore(p)).balances;
    game.dice.next = NO;
    const { outcome, offers, spent, state } = await call(p, {}, guest.id);
    expect([outcome, offers.length, spent]).toEqual(['escaped', 1, { reed: 1 }]);
    expect(state).toMatchObject({ encounter: null, trails: [{ species: { name: 'Dewmote' }, escapes: 1 }], balances: { dust: dust + ESCAPE_COMFORT.dust! } });
  });
  it('makes no offer at all when the plan says none', async () => {
    const p = await captain();
    game.dice.next = 0.4;
    expect(await call(p, { offers: 0, bait: [] })).toMatchObject({ outcome: 'passedBy', offers: [], spent: { draw: 1 }, stop: null });
  });
  it('uses the bait in the order of the plan', async () => {
    const p = await captain();
    const { shell } = (await shore(p)).balances;
    await game.stock(p.id, { shell: 1 - shell });
    game.dice.next = NO;
    const { offers, spent } = await call(p, { bait: ['shell', 'reed'], offers: 3 });
    expect(offers.map(({ charm }) => charm)).toEqual(['shell', 'reed', 'reed']);
    expect(spent).toEqual({ draw: 1, shell: 1, reed: 2 });
  });
});

describe('the first mate leaves to the player', () => {
  const waits = async (p: Player, plan: Partial<CallPlan> = {}) => {
    const result = await call(p, plan);
    expect(result).toMatchObject({ outcome: 'waits', offers: [], spent: { draw: 1 }, duplicate: null });
    expect(result.state.encounter).toMatchObject({ species: { id: result.guest!.species.id }, refusals: 0, approach: null });
    expect(result.stop!.text).toContain(result.guest!.species.name);
    return result;
  };
  it('everybody who is new', async () => {
    const p = await captain(SPECIES.filter(({ source }) => source !== 'wild').slice(0, 24));
    await befriend(game, p, WILD.filter(({ evolvesFrom }) => evolvesFrom !== null).slice(0, 24));
    game.dice.next = 0.4;
    const { stop, guest } = await waits(p);
    expect([stop!.why, guest!.meeting]).toEqual(['fresh', 'new']);
  });
  it('everybody who comes grown, known or not', async () => {
    const p = await captain();
    game.dice.next = 0;
    const { stop, guest, state } = await waits(p);
    expect([stop!.why, guest!.grown, guest!.meeting]).toEqual(['grown', true, 'crew']);
    expect(state.encounter!.grown).not.toBeNull();
  });
  it('the kind that was hoped for, and the tier', async () => {
    const p = await captain();
    game.dice.next = 0.4;
    const { guest } = await call(p, { offers: 0, bait: [] });
    expect((await waits(p, { species: guest!.species.id })).stop!.why).toBe('species');
    const waiting = (await shore(p)).encounter!;
    // Nothing more is searched for or spent while it waits
    expect(await call(p, { tier: guest!.species.tier }, waiting.id)).toMatchObject({ outcome: 'waits', stop: { why: 'tier' }, spent: {} });
    expect((await shore(p)).encounter).toEqual(waiting);
  });
  it('bait that is already out', async () => {
    const p = await captain();
    const guest = await guestOf(game, p, 'Dewmote');
    const open: GachaState = (await bait(p, guest)).body;
    expect(await call(p, {}, guest.id)).toMatchObject({ outcome: 'waits', stop: { why: 'approach' }, offers: [], spent: {}, state: { encounter: { approach: open.encounter!.approach } } });
  });
  it('a search that nobody can pay for, or without the bait it needs', async () => {
    const p = await captain();
    const before = await shore(p);
    await game.stock(p.id, { reed: -before.balances.reed });
    expect(await call(p)).toMatchObject({ guest: null, outcome: 'none', stop: { why: 'noBait' }, spent: {}, state: { balances: { draw: before.balances.draw } } });
    await game.stock(p.id, { reed: 1 });
    game.dice.next = NO;
    const half = await call(p);
    expect(half).toMatchObject({ outcome: 'waits', offers: [{ accepted: false }], spent: { draw: 1, reed: 1 }, stop: { why: 'noBait' }, state: { encounter: { refusals: 1 } } });
    const { encounter, balances } = await shore(p);
    await draw(p, encounter!.id);
    await game.stock(p.id, { draw: 1 - balances.draw });
    const last = (await shore(p)).encounter!;
    await game.db.update(encounters).set({ status: 'skipped' }).where(eq(encounters.id, last.id));
    expect(await call(p)).toMatchObject({ guest: null, outcome: 'none', stop: { why: 'noDraws' } });
  });
});

describe('a request to call', () => {
  it('is only good for the guest it knows of', async () => {
    const p = await captain();
    const guest = await guestOf(game, p, 'Dewmote');
    expect(await codeOf(send(p))).toEqual([409, 'encounter_changed']);
    game.dice.next = NO;
    expect((await send(p, { offers: 1 }, guest.id)).status).toBe(200);
    expect(await codeOf(send(p, {}, guest.id))).toEqual([409, 'encounter_changed']);
  });
  it('sent twice for the same guest is answered once', async () => {
    const p = await captain();
    const guest = await guestOf(game, p, 'Dewmote');
    game.dice.next = NO;
    const answers = await Promise.all([send(p, { offers: 1 }, guest.id), send(p, { offers: 1 }, guest.id)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.source, 'approach')))).toHaveLength(1);
  });
  it('goes to the hollow of the plan, but not to a closed one', async () => {
    const p = await captain();
    game.dice.next = 0.4;
    const { state } = await call(p, { place: 'orrery', offers: 0, bait: [] });
    expect(state.place).toBe('orrery');
    expect(placeIn(state, 'orrery').arrival).toEqual(HOLLOW_TALES.orrery.arrival);
    const homebody = await game.join();
    await befriend(game, homebody, SPECIES.slice(0, 25));
    expect(await codeOf(send(homebody, { place: 'stair' }))).toEqual([403, 'feature_locked']);
    expect(await shore(homebody)).toMatchObject({ place: 'glade', encounter: null });
  });
  it('makes sense, or is refused', async () => {
    const p = await captain();
    // Lives elsewhere, is only ever raised, has not been met, and does not exist
    const stranger = await captain(allBut('Dewmote'));
    for (const [who, species] of [[p, speciesNamed('Borealynx').id], [p, speciesNamed('Buccanotter').id], [stranger, speciesNamed('Dewmote').id], [p, 999_999]] as const) {
      expect(await codeOf(send(who, { species }))).toEqual([422, 'not_here']);
    }
    expect((await send(p, { offers: 6 as 5 })).status).toBe(400);
    expect((await send(p, { bait: ['coin' as 'reed'] })).status).toBe(400);
  });
});

describe('at the Stair', () => {
  const rows = (p: Player) => game.db.select().from(encounters).where(eq(encounters.playerId, p.id));
  const shadowsFor = async (p: Player, left: string, right: string) => {
    await goTo(p, 'stair');
    const [a, b] = [speciesNamed(left).id, speciesNamed(right).id];
    await game.db.insert(encounters).values({ playerId: p.id, speciesId: a, shadows: [a, b], place: 'stair' });
  };
  it('calls the one that was hoped for', async () => {
    const p = await captain();
    await shadowsFor(p, 'Dewmote', 'Yaklet');
    const { guest, stop } = await call(p, { place: 'stair', species: speciesNamed('Yaklet').id });
    expect([guest!.species.name, stop!.why]).toEqual(['Yaklet', 'species']);
  });
  it('calls a new face before an old one', async () => {
    const p = await captain(allBut('Yaklet'));
    await shadowsFor(p, 'Dewmote', 'Yaklet');
    const { guest, stop } = await call(p, { place: 'stair' });
    expect([guest!.species.name, stop!.why, guest!.meeting]).toEqual(['Yaklet', 'fresh', 'new']);
  });
  it('calls the first when both are the same to it, and offers it bait', async () => {
    const p = await captain();
    await shadowsFor(p, 'Yaklet', 'Dewmote');
    game.dice.next = NO;
    expect(await call(p, { place: 'stair', offers: 1 })).toMatchObject({ guest: { species: { name: 'Yaklet' } }, outcome: 'passedBy' });
    expect((await rows(p)).map(({ shadows }) => shadows)).toEqual([null]);
  });
  it('knows of shadows that came with its own search', async () => {
    const p = await captain();
    game.dice.next = 0.4;
    const { guest, state } = await call(p, { place: 'stair', offers: 0, bait: [] });
    expect(poolOf('stair').map(({ name }) => name)).toContain(guest!.species.name);
    expect(state.shadows).toBeNull();
    expect((await rows(p)).map(({ shadows, status }) => [shadows, status])).toEqual([[null, 'skipped']]);
  });
});

it('calls exactly what a hand that is always Good would have won', async () => {
  const p = await captain();
  const runs = 160;
  await game.stock(p.id, { draw: runs, reed: runs * 3 });
  const tally = { won: 0, expected: 0 };
  for (let i = 0; i < runs; i++) {
    const { encounter } = await shore(p);
    const { offers, stop } = await call(p, { offers: 1 }, encounter?.id ?? null);
    for (const { chance, accepted } of offers) { tally.won += Number(accepted); tally.expected += chance / 100; }
    // Whoever was left to the player is let go
    if (stop) await game.db.update(encounters).set({ status: 'skipped' }).where(and(eq(encounters.playerId, p.id), eq(encounters.status, 'open')));
  }
  expect(Math.abs(tally.won - tally.expected)).toBeLessThan(4.5 * Math.sqrt(runs / 4));
  expect((await game.db.select().from(trails).where(eq(trails.playerId, p.id))).length).toBe(0);
  expect((await shore(p)).pity.drawsSinceRare).toBeLessThan(RARE_GUARANTEE);
}, 60_000);
