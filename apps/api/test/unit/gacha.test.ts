import { describe, expect, it } from 'vitest';
import type { Charm, Tier } from '@hollowtide/contracts';
import { ENCOUNTER_WEIGHTS, RARE_GUARANTEE, RARE_TIER } from '../../src/content/economy.js';
import { effectiveness, ELEMENTS, STRONG_AGAINST } from '../../src/content/elements.js';
import { getSpecies, SPECIES, SPECIES_BY_TIER, WILD_SPECIES, youngest } from '../../src/content/species.js';
import { roll } from '../../src/engine/rng.js';
import { catchChance, catches, publishedOdds, rollEncounter, TIERS } from '../../src/modules/gacha/odds.js';

const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };

describe('published odds', () => {
  it('match one million seeded encounters', () => {
    const random = seeded(2026), counts = new Map<Tier, number>(), runs = 1_000_000;
    for (let i = 0; i < runs; i++) { const { species } = rollEncounter(random, 0); counts.set(species.tier, (counts.get(species.tier) ?? 0) + 1); }
    for (const { tier, chance } of publishedOdds().encounter) expect(Math.abs((100 * counts.get(tier)!) / runs - chance)).toBeLessThan(0.2);
  });
  it('are even inside a tier, however many share it', () => {
    const random = seeded(31), counts = new Map<number, number>(), runs = 1_000_000;
    for (let i = 0; i < runs; i++) { const { species } = rollEncounter(random, 0); counts.set(species.id, (counts.get(species.id) ?? 0) + 1); }
    for (const [tier, pool] of SPECIES_BY_TIER) for (const { id, name } of pool) {
      const share = (runs * ENCOUNTER_WEIGHTS[tier]) / 100 / pool.length;
      expect(Math.abs(counts.get(id)! / share - 1), name).toBeLessThan(0.1);
    }
  });
  it('keep the chance of each tier, whatever its size', () => {
    expect(publishedOdds().encounter.map(({ chance }) => chance)).toEqual([14, 30, 14, 24, 10, 5.5, 2, 0.5]);
    expect(publishedOdds().encounter.map(({ speciesCount }) => speciesCount)).toEqual(TIERS.map((tier) => WILD_SPECIES.filter((species) => species.tier === tier).length));
    expect(WILD_SPECIES.length).toBe(76);
  });
  it('add up to 100 percent', () => expect(Object.values(ENCOUNTER_WEIGHTS).reduce((a, b) => a + b)).toBe(100));
  it('match simulated throws for every tier and charm', () => {
    const random = seeded(7), runs = 40_000;
    for (const tier of TIERS) for (const charm of ['reed', 'shell', 'pearl', 'moon'] as Charm[]) {
      const chance = catchChance(tier, charm, 0);
      let caught = 0;
      for (let i = 0; i < runs; i++) if (catches(random, chance)) caught++;
      expect(Math.abs((100 * caught) / runs - chance)).toBeLessThan(1.2);
    }
  });
});
describe('pity', () => {
  it('never lets a drought pass the guarantee', () => {
    const random = seeded(99);
    let since = 0, drought = 0, longest = 0;
    for (let i = 0; i < 200_000; i++) {
      const result = rollEncounter(random, since);
      since = result.drawsSinceRare;
      drought = result.species.tier >= RARE_TIER ? 0 : drought + 1;
      longest = Math.max(longest, drought);
    }
    expect(longest).toBe(RARE_GUARANTEE - 1);
  });
  it('raises the next catch chance after each failure, up to 100', () => {
    expect(catchChance(8, 'reed', 0)).toBe(8);
    expect(catchChance(8, 'reed', 3)).toBe(23);
    expect(catchChance(8, 'reed', 50)).toBe(100);
  });
});
describe('content pack', () => {
  it('has ninety driftkin with their own ids and names, at least seven per element', () => {
    expect(SPECIES).toHaveLength(90);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(90);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(90);
    const counts = Object.fromEntries(ELEMENTS.map((element) => [element, SPECIES.filter((s) => youngest(s).elements[0] === element).length]));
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
    const random = seeded(11), drawn = new Set(Array.from({ length: 40_000 }, () => rollEncounter(random, 0).species));
    expect(SPECIES.filter(({ source }) => source === 'branch')).toHaveLength(11);
    expect(SPECIES.filter(({ source }) => source === 'mission').map(({ name }) => name)).toEqual(['Cupidkodok', 'TBoy', 'Buoyant']);
    expect(new Set(WILD_SPECIES)).toEqual(drawn);
  });
  it('never offers a Warden beast', () => expect(SPECIES.some((s) => s.source === 'warden')).toBe(false));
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
