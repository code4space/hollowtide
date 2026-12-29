import { describe, expect, it } from 'vitest';
import type { Tier } from '@hollowtide/contracts';
import { CHARMS, ENCOUNTER_WEIGHTS, RARE_GUARANTEE, RARE_TIER, TIERS } from '../../src/content/capture.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { effectiveness, ELEMENTS, STRONG_AGAINST } from '../../src/content/elements.js';
import { getSpecies, isGreatBeast, SPECIES, SPECIES_BY_TIER, WILD_SPECIES, youngest } from '../../src/content/species.js';
import { roll } from '../../src/engine/rng.js';
import { accepts, publishedOdds, rollEncounter, type Search } from '../../src/modules/gacha/odds.js';

const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };
const EVERYBODY: Search = { drawsSinceRare: 0, kinds: 40, favoured: [], trails: [] };

describe('published odds', () => {
  it('match half a million seeded encounters, and are even inside a tier', () => {
    const random = seeded(2026), tiers = new Map<Tier, number>(), kinds = new Map<number, number>(), runs = 500_000;
    for (let i = 0; i < runs; i++) {
      const { species } = rollEncounter(random, EVERYBODY);
      tiers.set(species.tier, (tiers.get(species.tier) ?? 0) + 1);
      kinds.set(species.id, (kinds.get(species.id) ?? 0) + 1);
    }
    for (const { tier, chance } of publishedOdds().places[0]!.encounter) expect(Math.abs((100 * tiers.get(tier)!) / runs - chance)).toBeLessThan(0.25);
    for (const [tier, pool] of SPECIES_BY_TIER) for (const { id, name } of pool) {
      const share = (runs * ENCOUNTER_WEIGHTS[tier]) / 100 / pool.length;
      expect(Math.abs(kinds.get(id)! / share - 1), name).toBeLessThan(0.15);
    }
  });
  it('keep the chance of each tier, whatever its size', () => {
    expect(publishedOdds().places[0]!.encounter.map(({ chance }) => chance)).toEqual([20, 30, 20, 16, 8, 4, 1.6, 0.4]);
    expect(publishedOdds().places[0]!.encounter.map(({ speciesCount }) => speciesCount)).toEqual(TIERS.map((tier) => WILD_SPECIES.filter((species) => species.tier === tier).length));
    expect(WILD_SPECIES.length).toBe(76);
  });
  it('add up to 100 percent', () => expect(Object.values(ENCOUNTER_WEIGHTS).reduce((a, b) => a + b)).toBeCloseTo(100));
  it('match simulated offers for every tier and charm', () => {
    const random = seeded(7), runs = 40_000;
    for (const { chances } of publishedOdds().catch) for (const charm of CHARMS) for (const chance of Object.values(chances[charm])) {
      let caught = 0;
      for (let i = 0; i < runs; i++) if (accepts(random, chance)) caught++;
      expect(Math.abs((100 * caught) / runs - chance)).toBeLessThan(1.2);
    }
  });
});
describe('pity', () => {
  it('never lets a drought pass the guarantee', () => {
    const random = seeded(99);
    let since = 0, drought = 0, longest = 0;
    for (let i = 0; i < 200_000; i++) {
      const result = rollEncounter(random, { ...EVERYBODY, drawsSinceRare: since });
      since = result.drawsSinceRare;
      drought = result.species.tier >= RARE_TIER ? 0 : drought + 1;
      expect(since).toBe(drought);
      longest = Math.max(longest, drought);
    }
    expect(longest).toBeLessThan(RARE_GUARANTEE);
  });
});
describe('content pack', () => {
  it('has ninety driftkin and one dream of each Sleeper with their own ids and names, at least seven per element', () => {
    expect(SPECIES).toHaveLength(90 + SLEEPERS.length);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    const DREAMS = new Set(SLEEPERS.map(({ familiar }) => familiar));
    const counts = Object.fromEntries(ELEMENTS.map((element) => [element, SPECIES.filter((s) => !DREAMS.has(s.name) && youngest(s).elements[0] === element).length]));
    expect(counts).toEqual({ tide: 10, ember: 9, bloom: 10, gale: 12, stone: 8, spark: 9, frost: 9, venom: 9, gloom: 7, lumen: 7 });
  });
  it('evolves only upwards, a plain step inside one role and kit', () => {
    for (const s of SPECIES) for (const next of s.evolvesTo.map(getSpecies)) {
      expect(next.evolvesFrom).toBe(s.id);
      expect(next.tier).toBeGreaterThan(s.tier);
      // Only a branch grows into something else
      if (next.source === 'branch') expect(next.kit).not.toBe(s.kit);
      else expect(next).toMatchObject({ role: s.role, kit: s.kit, source: s.source });
    }
  });
  it('draws every wild form, and never a hidden one', () => {
    const random = seeded(11), drawn = new Set(Array.from({ length: 40_000 }, () => rollEncounter(random, EVERYBODY).species));
    expect(SPECIES.filter(({ source }) => source === 'branch')).toHaveLength(11);
    expect(SPECIES.filter(({ source }) => source === 'mission').map(({ name }) => name).sort()).toEqual(['Cupidkodok', 'TBoy', 'Buoyant', ...SLEEPERS.map(({ familiar }) => familiar)].sort());
    expect(new Set(WILD_SPECIES)).toEqual(drawn);
  });
  it('never offers a great beast', () => expect(SPECIES.some((species) => isGreatBeast(species) || species.source === 'part')).toBe(false));
});
describe('elements', () => {
  it('each beat two and lose to two', () => {
    for (const element of ELEMENTS) {
      expect(STRONG_AGAINST[element]).not.toContain(element);
      expect(ELEMENTS.filter((other) => STRONG_AGAINST[other].includes(element))).toHaveLength(2);
    }
  });
  it('resist what they beat', () => {
    expect(effectiveness('tide', ['ember'])).toBeGreaterThan(1);
    expect(effectiveness('ember', ['tide'])).toBeLessThan(1);
    expect(effectiveness('gale', ['stone'])).toBe(1);
  });
});
