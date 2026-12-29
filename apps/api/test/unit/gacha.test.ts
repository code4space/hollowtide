import { describe, expect, it } from 'vitest';
import { CHARMS, RARE_GUARANTEE, RARE_TIER } from '../../src/content/capture.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { effectiveness, ELEMENTS, STRONG_AGAINST } from '../../src/content/elements.js';
import { grownOf, PLACE_IDS, poolByTier, poolOf } from '../../src/content/places.js';
import { getSpecies, isGreatBeast, SPECIES, WILD_SPECIES, youngest } from '../../src/content/species.js';
import { roll } from '../../src/engine/rng.js';
import { accepts, publishedOdds, rollEncounter, type Search } from '../../src/modules/gacha/odds.js';

const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };
const ANYBODY: Search = { place: 'glade', drawsSinceRare: 0, kinds: 40, befriended: new Set(), favoured: [], passing: null, lens: null, trails: [] };

describe('published odds', () => {
  it('name every hollow, with everybody it can bring', () => {
    const { places } = publishedOdds();
    expect(places.map(({ id }) => id)).toEqual(PLACE_IDS);
    for (const { id, encounter } of places) {
      expect(encounter.reduce((sum, { chance }) => sum + chance, 0)).toBeCloseTo(100);
      for (const { tier, speciesCount } of encounter) expect(speciesCount).toBe(poolByTier(id).get(tier)!.length);
    }
    expect(places[0]!.encounter.map(({ chance }) => chance)).toEqual([26, 32, 20, 12, 6, 3, 0.8, 0.2]);
  });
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
      const result = rollEncounter(random, { ...ANYBODY, drawsSinceRare: since });
      since = result.drawsSinceRare;
      drought = result.species.tier >= RARE_TIER ? 0 : drought + 1;
      expect(since).toBe(drought);
      longest = Math.max(longest, drought);
    }
    expect(longest).toBeLessThan(RARE_GUARANTEE);
  });
});
describe('content pack', () => {
  it('has 111 driftkin and one dream of each Sleeper with their own ids and names, at least seven per element', () => {
    expect(SPECIES).toHaveLength(111 + SLEEPERS.length);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    const DREAMS = new Set(SLEEPERS.map(({ familiar }) => familiar));
    const counts = Object.fromEntries(ELEMENTS.map((element) => [element, SPECIES.filter((s) => !DREAMS.has(s.name) && youngest(s).elements[0] === element).length]));
    expect(counts).toEqual({ tide: 13, ember: 11, bloom: 11, gale: 13, stone: 8, spark: 13, frost: 13, venom: 11, gloom: 8, lumen: 10 });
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
  it('brings every wild form to some hollow, and never a hidden one', () => {
    const random = seeded(11);
    const drawn = new Set(PLACE_IDS.flatMap((place) => Array.from({ length: 150_000 }, () => rollEncounter(random, { ...ANYBODY, place }).species)));
    expect(new Set(PLACE_IDS.flatMap((place) => [...poolOf(place), ...grownOf(place)]))).toEqual(new Set(WILD_SPECIES));
    expect([...drawn].filter(({ source }) => source !== 'wild')).toEqual([]);
    expect(SPECIES.filter(({ source }) => source === 'mission').map(({ name }) => name).sort()).toEqual(['Cupidkodok', 'TBoy', 'Buoyant', ...SLEEPERS.map(({ familiar }) => familiar)].sort());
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
