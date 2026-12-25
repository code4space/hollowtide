import { describe, expect, it } from 'vitest';
import type { Charm, Tier } from '@hollowtide/contracts';
import {
  APPROACH_BONUS, attemptsFor, BAIT, BASE_CHANCE, CHANCE_CAP, CHARMS, COMPANY, ENCOUNTER_WEIGHTS, FAVOURED_FACTOR, favouredOn, KINDS_NEEDED, LURE_FACTOR, LURES, NEWCOMER, RARE_GROWS, RARE_GUARANTEE,
  RARE_TIER, STANDING, TIERS, TRAIL_CHANCE, TRAIL_TRUST, TRUST_PER_REFUSAL,
} from '../../src/content/capture.js';
import { ELEMENTS } from '../../src/content/elements.js';
import { getSpecies, SPECIES_BY_TIER, speciesNamed } from '../../src/content/species.js';
import { roll } from '../../src/engine/rng.js';
import { chancesFor, offerChance, openTiers, partsOf, publishedOdds, rareChance, rollEncounter, tierShares, type Found, type Meet, type Search } from '../../src/modules/gacha/odds.js';

const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };
const search = (over: Partial<Search> = {}): Search => ({ drawsSinceRare: 0, kinds: 40, favoured: [], trails: [], ...over });
const RUNS = 60_000;
const drawn = (over: Partial<Search>, runs = RUNS, seed = 5): Found[] => { const random = seeded(seed); return Array.from({ length: runs }, () => rollEncounter(random, search(over))); };
const share = (found: Found[], fits: (each: Found) => boolean) => found.filter(fits).length / found.length;
const tierIs = (...tiers: Tier[]) => ({ species }: Found) => tiers.includes(species.tier);
const weightOf = (...tiers: Tier[]) => tiers.reduce((sum, tier) => sum + ENCOUNTER_WEIGHTS[tier], 0);

describe('how deep a search goes', () => {
  it('depends on the kinds befriended', () => {
    expect([0, 5, 6, 13, 14, 23, 24, 90].map((kinds) => openTiers(kinds).at(-1))).toEqual([5, 5, 6, 6, 7, 7, 8, 8]);
    for (const tier of TIERS) {
      expect(openTiers(KINDS_NEEDED[tier])).toContain(tier);
      if (KINDS_NEEDED[tier]) expect(openTiers(KINDS_NEEDED[tier] - 1)).not.toContain(tier);
      expect(publishedOdds().encounter.find((row) => row.tier === tier)!.kindsNeeded).toBe(KINDS_NEEDED[tier]);
    }
  });
  it.each([0, 5, 6, 14, 24])('never brings a deeper tier, with %i kinds', (kinds) => {
    const open = openTiers(kinds);
    const found = drawn({ kinds }, 30_000);
    expect(new Set(found.map(({ species }) => species.tier))).toEqual(new Set(open));
    for (const tier of open) expect(Math.abs(share(found, tierIs(tier)) - ENCOUNTER_WEIGHTS[tier] / weightOf(...open))).toBeLessThan(0.012);
  });
  it('lets the guarantee wait until somebody rare can come', () => {
    for (const drawsSinceRare of [28, 29, 60]) expect(rareChance({ drawsSinceRare, kinds: 5 })).toBe(0);
    const shallow = drawn({ kinds: 5, drawsSinceRare: 60 }, 500);
    expect(shallow.every(({ species, drawsSinceRare }) => species.tier < RARE_TIER && drawsSinceRare === 61)).toBe(true);
    expect(drawn({ kinds: 6, drawsSinceRare: 60 }, 500).every(({ species, drawsSinceRare }) => species.tier === RARE_TIER && drawsSinceRare === 0)).toBe(true);
  });
});

describe('the rare guarantee', () => {
  const base = weightOf(6, 7, 8) / 100;
  it('grows from the search it names, by the points it names, up to a certain one', () => {
    const nth = (at: number) => rareChance({ drawsSinceRare: at - 1, kinds: 40 });
    const { growsFrom, growsBy, guaranteedAt } = publishedOdds().pity;
    expect([growsFrom, growsBy, guaranteedAt]).toEqual([RARE_GROWS.from, RARE_GROWS.by, RARE_GUARANTEE]);
    expect(nth(1)).toBeCloseTo(base);
    expect(nth(growsFrom - 1)).toBeCloseTo(base);
    for (let at = growsFrom; at < guaranteedAt; at++) expect(nth(at)).toBeCloseTo(base + ((at - growsFrom + 1) * growsBy) / 100);
    expect(nth(guaranteedAt)).toBe(1);
  });
  it.each([0, 13, 14, 20, 28, 29])('is what really happens after %i searches without one', (drawsSinceRare) => {
    expect(Math.abs(share(drawn({ drawsSinceRare }, 30_000), tierIs(6, 7, 8)) - rareChance({ drawsSinceRare, kinds: 40 }))).toBeLessThan(0.012);
  });
  it('is kept while somebody common left a trail', () => {
    const late = { drawsSinceRare: RARE_GUARANTEE - 1, trails: [speciesNamed('Dewmote').id] };
    expect(rareChance(search(late))).toBe(1);
    expect(share(drawn(late, 2000), ({ species }) => species.tier >= RARE_TIER)).toBe(1);
  });
  it('starts again with every rare guest, a trail included', () => {
    const rare = SPECIES_BY_TIER.get(6)![0]!.id;
    for (const { species, drawsSinceRare } of drawn({ drawsSinceRare: 9, trails: [rare] }, 2000)) expect(drawsSinceRare).toBe(species.tier >= RARE_TIER ? 0 : 10);
  });
});

describe('the elements of the day', () => {
  it('are two different ones, and all of them get their turn', () => {
    const days = Array.from({ length: 90 }, (_, day) => favouredOn(20_000 + day));
    for (const [one, other] of days) expect(one).not.toBe(other);
    expect(new Set(days.map((pair) => pair.join())).size).toBe(ELEMENTS.length * (ELEMENTS.length - 1));
    expect(new Set(days.slice(0, ELEMENTS.length).flat())).toEqual(new Set(ELEMENTS));
  });
  it('make their kinds twice as likely, without changing a tier', () => {
    const favoured = favouredOn(3);
    const found = drawn({ favoured });
    for (const tier of [1, 2, 3, 4] as Tier[]) {
      const pool = SPECIES_BY_TIER.get(tier)!;
      const [warm, cold] = [true, false].map((wanted) => pool.filter(({ elements }) => elements.some((element) => favoured.includes(element)) === wanted).length);
      const met = found.filter(tierIs(tier));
      expect(Math.abs(met.length / found.length - ENCOUNTER_WEIGHTS[tier] / 100)).toBeLessThan(0.01);
      expect(Math.abs(share(met, (each) => each.favoured) - (warm! * FAVOURED_FACTOR) / (warm! * FAVOURED_FACTOR + cold!))).toBeLessThan(0.025);
    }
    for (const { species, favoured: told } of found) expect(told).toBe(species.elements.some((element) => favoured.includes(element)));
  });
});

describe('a trail', () => {
  const lost = ['Slagbuck', 'Brinepup'].map((name) => speciesNamed(name).id);
  it('brings somebody back in one search of four', () => {
    const found = drawn({ trails: lost });
    expect(Math.abs(share(found, ({ trail }) => trail) - TRAIL_CHANCE)).toBeLessThan(0.01);
    const back = found.filter(({ trail }) => trail);
    expect(new Set(back.map(({ species }) => species.id))).toEqual(new Set(lost));
    expect(Math.abs(share(back, ({ species }) => species.id === lost[0]) - 0.5)).toBeLessThan(0.02);
    expect(drawn({}, 2000).some(({ trail }) => trail)).toBe(false);
  });
  it('still tells whether the day favours the kind', () => {
    const { elements } = getSpecies(lost[0]!);
    expect(drawn({ trails: [lost[0]!], favoured: [elements[0]!] }, 400).filter(({ trail }) => trail).every(({ favoured }) => favoured)).toBe(true);
  });
});

it('publishes the share of each tier that really comes', () => {
  const [common, rare] = [speciesNamed('Dewmote').id, SPECIES_BY_TIER.get(6)![0]!.id];
  const cases: Partial<Search>[] = [{}, { kinds: 0 }, { kinds: 8, drawsSinceRare: 24, trails: [common] }, { drawsSinceRare: 20, trails: [common, rare], lure: 'pearl' }, { kinds: 20, lure: 'shell' }, { drawsSinceRare: 29, trails: [common] }, { kinds: 2, drawsSinceRare: 40, trails: [common] }];
  for (const over of cases) {
    const [shares, found] = [tierShares(search(over)), drawn(over, 30_000)];
    expect(TIERS.reduce((sum, tier) => sum + shares[tier], 0)).toBeCloseTo(1);
    for (const tier of TIERS) expect(Math.abs(share(found, tierIs(tier)) - shares[tier]), `${JSON.stringify(over)} tier ${tier}`).toBeLessThan(0.012);
  }
});

describe('a lure', () => {
  it.each(LURES)('of $charm does what it says: $text', ({ charm, tiers }) => {
    const found = drawn({ lure: charm });
    const weight = (tier: Tier) => ENCOUNTER_WEIGHTS[tier] * (tiers.includes(tier) ? LURE_FACTOR : 1);
    const total = TIERS.reduce((sum, tier) => sum + weight(tier), 0);
    for (const tier of TIERS) expect(Math.abs(share(found, tierIs(tier)) - weight(tier) / total)).toBeLessThan(0.01);
  });
  it('of a Pearl never goes deeper than the standing allows, and never spoils the guarantee', () => {
    expect(new Set(drawn({ lure: 'pearl', kinds: 2 }, 5000).map(({ species }) => species.tier))).toEqual(new Set([1, 2, 3, 4, 5]));
    for (const { charm } of LURES) for (let drawsSinceRare = 0; drawsSinceRare < RARE_GUARANTEE; drawsSinceRare++) {
      const chance = rareChance({ drawsSinceRare, kinds: 40, lure: charm });
      expect(chance).toBeLessThanOrEqual(1);
      if (charm === 'pearl') expect(chance).toBeGreaterThanOrEqual(rareChance({ drawsSinceRare, kinds: 40 }));
      if (drawsSinceRare === RARE_GUARANTEE - 1) expect(chance).toBe(1);
    }
  });
  it('of Shell and Pearl always brings more of what it names', () => {
    const chance = (over: Partial<Search>, tiers: Tier[]) => tiers.reduce((sum, tier) => sum + tierShares(search(over))[tier], 0);
    for (const { charm, tiers } of LURES.slice(1)) for (const kinds of [0, 6, 14, 24]) expect(chance({ kinds, lure: charm }, tiers)).toBeGreaterThan(chance({ kinds }, tiers) * 1.3);
    expect(chance({ lure: 'shell' }, [6, 7, 8])).toBeLessThan(chance({}, [6, 7, 8]));
  });
  it('is never a Moon Charm', () => expect(LURES.map(({ charm }) => charm)).toEqual(['reed', 'shell', 'pearl']));
});

const MEETS: Meet[] = TIERS.flatMap((tier) => [0, 1, 3, 5].flatMap((trust) => [0, 2, 3, 10, 40].flatMap((kinds) => [true, false].map((company) => ({ tier, trust, kinds, company })))));
const QUALITIES = [0, 0.25, 0.5, 0.75, 1];
describe('the chance that it stays', () => {
  it('is the product of the parts it shows, within the floor and the cap', () => {
    for (const meet of MEETS) for (const charm of CHARMS.filter((id) => id !== 'moon')) for (const quality of QUALITIES) {
      const parts = partsOf(meet);
      const product = BASE_CHANCE[meet.tier] * parts.reduce((total, { factor }) => total * factor, 1) * BAIT[charm].factor * (1 + APPROACH_BONUS * quality);
      const floor = parts.some(({ id }) => id === 'newcomer') ? NEWCOMER.least + (NEWCOMER.best - NEWCOMER.least) * quality : 0;
      // Shown with one decimal
      expect(Math.abs(offerChance(meet, charm, quality) - Math.min(CHANCE_CAP, Math.max(floor, product)))).toBeLessThan(0.051);
    }
  });
  it('names every part that counts, and only those', () => {
    const ids = (over: Partial<Meet>) => partsOf({ tier: 3, trust: 0, kinds: 0, company: false, ...over }).map(({ id }) => id);
    expect(ids({})).toEqual(['base', 'newcomer']);
    expect(ids({ kinds: 3 })).toEqual(['base', 'standing']);
    expect(ids({ kinds: 3, trust: 1, company: true })).toEqual(['base', 'trust', 'standing', 'company']);
    const factor = (id: string, over: Partial<Meet>) => partsOf({ tier: 3, trust: 0, kinds: 5, company: false, ...over }).find((part) => part.id === id)!.factor;
    expect([1, 2, 3].map((trust) => factor('trust', { trust }))).toEqual([1, 2, 3].map((trust) => 1 + trust * TRUST_PER_REFUSAL));
    expect([10, 25, 90].map((kinds) => factor('standing', { kinds }))).toEqual([1 + 10 * STANDING.perKind, 1 + STANDING.upTo, 1 + STANDING.upTo]);
    expect(factor('company', { company: true })).toBe(1 + COMPANY);
    for (const meet of MEETS) for (const { name } of partsOf(meet)) expect(name).toBeTruthy();
  });
  it('is 60% at least until the third kind has joined, and good touches lift it', () => {
    for (const tier of TIERS) for (const charm of CHARMS) {
      const met = (kinds: number) => offerChance({ tier, trust: 0, kinds, company: false }, charm, 0);
      for (let kinds = 0; kinds < NEWCOMER.until; kinds++) expect(met(kinds)).toBeGreaterThanOrEqual(NEWCOMER.least);
      expect(offerChance({ tier, trust: 0, kinds: 0, company: false }, charm, 1)).toBeGreaterThanOrEqual(NEWCOMER.best);
      if (tier >= 5 && charm !== 'moon') expect(met(NEWCOMER.until)).toBeLessThan(NEWCOMER.least);
    }
  });
  it('never passes 95%, except with a Moon Charm', () => {
    const warmest: Meet = { tier: 1, trust: 20, kinds: 90, company: true };
    for (const charm of CHARMS) expect(offerChance(warmest, charm, 1)).toBe(charm === 'moon' ? 100 : CHANCE_CAP);
    for (const meet of MEETS) expect(offerChance(meet, 'moon', 0)).toBe(100);
  });
  it('grows with every refusal, and more for somebody who was lost once', () => {
    const at = (trust: number) => offerChance({ tier: 8, trust, kinds: 24, company: false }, 'reed', 0.5);
    for (let trust = 0; trust < 5; trust++) expect(at(trust + 1)).toBeGreaterThan(at(trust));
    expect(at(TRAIL_TRUST)).toBeGreaterThan(at(1));
  });
  it('shows the ends that every ring missed and every ring perfect give', () => {
    for (const meet of MEETS) for (const [charm, { least, best }] of Object.entries(chancesFor(meet)) as [Charm, { least: number; best: number }][]) {
      expect(best).toBe(offerChance(meet, charm, 1));
      expect(least).toBe(offerChance(meet, charm, charm === 'pearl' ? 0.5 : 0));
      expect(best).toBeGreaterThanOrEqual(least);
    }
  });
  it('publishes the same ends for a stranger', () => {
    const table = publishedOdds();
    for (const { tier, base, attempts, chances } of table.catch) {
      expect([base, attempts]).toEqual([BASE_CHANCE[tier], attemptsFor(tier)]);
      // Before trust, standing and company
      for (const charm of CHARMS.filter((id) => id !== 'moon')) for (const [end, quality] of [['least', charm === 'pearl' ? 0.5 : 0], ['best', 1]] as const) {
        const plain = BASE_CHANCE[tier] * BAIT[charm].factor * (1 + APPROACH_BONUS * quality);
        expect(Math.abs(chances[charm][end] - Math.min(CHANCE_CAP, plain))).toBeLessThan(0.051);
      }
    }
    expect(table).toMatchObject({ trust: 25, standing: { perKind: 1, upTo: 25 }, company: 10, cap: 95, trailChance: 25, favouredFactor: 2, trailTrust: TRAIL_TRUST, newcomer: { least: 60, best: 90, until: 3 } });
  });
  it('publishes a Moon Charm as certain, from end to end', () => {
    for (const { chances } of publishedOdds().catch) expect(chances.moon).toEqual({ least: 100, best: 100 });
  });
  it('leaves an average guest within reach of its attempts', () => {
    const kept = (tier: Tier, quality: number) => {
      let gone = 1;
      for (let trust = 0; trust < attemptsFor(tier); trust++) gone *= 1 - offerChance({ tier, trust, kinds: 12, company: false }, 'reed', quality) / 100;
      return 1 - gone;
    };
    for (const tier of [1, 2, 3, 4] as Tier[]) expect(kept(tier, 0.5)).toBeGreaterThan(0.8);
    for (const tier of TIERS) expect(kept(tier, 1)).toBeGreaterThan(kept(tier, 0));
  });
});
