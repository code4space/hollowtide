import { describe, expect, it } from 'vitest';
import type { Element, PlaceId, Tier } from '@hollowtide/contracts';
import { FAVOURED_FACTOR, KINDS_NEEDED, RARE_GUARANTEE, RARE_TIER, TIERS } from '../../src/content/capture.js';
import { loreOf } from '../../src/content/lore.js';
import {
  foundLine, FRESH_FACTOR, GROWN_LEVEL, grownLevelOf, grownOf, homesOf, LAST_FORM_SHARE, LENS_FACTOR, onlyIn, passersOf, PASSING_FACTOR, passingAt, placeNamed, PLACE_IDS, PLACES, placesOf, poolByTier, poolOf,
} from '../../src/content/places.js';
import { SPECIES, speciesNamed, youngest, type Species } from '../../src/content/species.js';
import { HOLLOW_TALES } from '../../src/content/tales/hollows.js';
import { roll } from '../../src/engine/rng.js';
import { findsAt } from '../../src/modules/gacha/hollows.js';
import { publishedOdds, pullOn, rollEncounter, tierShares, type Found, type Search } from '../../src/modules/gacha/odds.js';

const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };
const NOBODY: ReadonlySet<number> = new Set();
const EVERYBODY: ReadonlySet<number> = new Set(SPECIES.map(({ id }) => id));
const search = (over: Partial<Search>): Search => ({ place: 'glade', drawsSinceRare: 0, kinds: 60, befriended: EVERYBODY, favoured: [], passing: null, lens: null, trails: [], ...over });
const drawn = (over: Partial<Search>, runs = 60_000, seed = 11): Found[] => { const random = seeded(seed), about = search(over); return Array.from({ length: runs }, () => rollEncounter(random, about)); };
const share = (found: Found[], fits: (each: Found) => boolean) => found.filter(fits).length / found.length;
const names = (list: Species[]) => list.map(({ name }) => name);

describe('the pools', () => {
  it.each(PLACE_IDS)('of the %s have somebody of every tier, all of them young', (place) => {
    expect([...poolByTier(place).keys()].sort()).toEqual(TIERS);
    for (const species of poolOf(place)) expect([species.name, species.source, species.evolvesFrom]).toEqual([species.name, 'wild', null]);
    expect(Object.values(placeNamed(place).weights).reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(100);
  });
  it('hold every young kind somewhere, and most of them in one hollow only', () => {
    const young = SPECIES.filter(({ source, evolvesFrom }) => source === 'wild' && evolvesFrom === null);
    expect(new Set(PLACE_IDS.flatMap(poolOf))).toEqual(new Set(young));
    expect(PLACE_IDS.map((place) => poolOf(place).length)).toEqual([32, 16, 16]);
    expect(PLACE_IDS.map((place) => poolOf(place).filter(onlyIn).length)).toEqual([20, 10, 10]);
  });
  it('know where the family of a later form lives, and that nobody brings a mission kind', () => {
    expect(placesOf(speciesNamed('Maelshield'))).toEqual(['glade', 'stair']);
    expect(placesOf(speciesNamed('Nyumbra'))).toEqual(['stair']);
    for (const species of SPECIES.filter(({ source }) => source === 'mission')) expect(placesOf(species)).toEqual([]);
  });
  it('tell the first mate where this very form can be hoped for', () => {
    expect(homesOf(speciesNamed('Prismite'))).toEqual(['glade', 'orrery']);
    expect(homesOf(speciesNamed('Maelshield'))).toEqual([]);
  });
  it('say on every page where to look, and who is only ever raised', () => {
    expect(foundLine(speciesNamed('Borealynx'))).toBe('Lives at the Sunken Stair, and nowhere else.');
    expect(foundLine(speciesNamed('Kitelet'))).toBe('Lives at the Reed Hollow and the Broken Orrery.');
    for (const name of ['Nyumbra', 'Buccanotter', 'Lullamoth']) expect(foundLine(speciesNamed(name))).toContain('only ever raised');
    for (const name of ['Cupidkodok', 'Inkeeper']) expect(foundLine(speciesNamed(name))).toContain('a story of its own');
  });
});

describe('the book', () => {
  it.each(publishedOdds().places)('of $name matches 400000 searches', ({ id: place, encounter, grown }) => {
    const found = drawn({ place }, 400_000);
    const plain = found.filter(({ grownLevel }) => grownLevel === null);
    for (const { tier, chance, speciesCount } of encounter) {
      expect(Math.abs(100 * share(plain, ({ species }) => species.tier === tier) - chance), `tier ${tier}`).toBeLessThan(0.25);
      expect(speciesCount).toBe(poolByTier(place).get(tier)!.length);
    }
    const later = found.filter(({ grownLevel }) => grownLevel !== null);
    expect(Math.abs((100 * later.length) / found.length - grown.chance)).toBeLessThan(0.08);
    expect(Math.abs(100 * share(later, ({ species }) => species.grown) - grown.last)).toBeLessThan(3);
    // Even inside a tier once everybody is known
    for (const [tier, pool] of poolByTier(place)) for (const species of pool) {
      const expected = placeNamed(place).weights[tier] / 100 / pool.length;
      expect(Math.abs(share(plain, (each) => each.species === species) / expected - 1), species.name).toBeLessThan(0.15);
    }
  });
  it('shows the rare chances of the design', () => expect(PLACES.map(({ weights }) => Math.round(10 * (weights[6] + weights[7] + weights[8])) / 10)).toEqual([4, 7, 8]));
});

describe('whoever is more likely', () => {
  const spark: Partial<Search> = { place: 'orrery', lens: 'spark' };
  const newFace: Partial<Search> = { befriended: new Set([...EVERYBODY].filter((id) => id !== speciesNamed('Quarrat').id)) };
  const cases: [string, Partial<Search>][] = [
    ['the tide of the day', { favoured: ['ember', 'frost'] }], ['a new face', newFace], ['a passing family', { passing: speciesNamed('Tonicat') }], ['the lens', spark],
    ['all of it at once', { ...spark, favoured: ['spark', 'gale'], passing: speciesNamed('Jouley'), befriended: NOBODY, lure: 'shell' }],
  ];
  it.each(cases)('through %s is so within a tier, and no tier moves', (_, over) => {
    const found = drawn(over, 100_000).filter(({ grownLevel }) => grownLevel === null);
    const { place, lure } = search(over);
    const untouched = tierShares({ place, lure, drawsSinceRare: 0, kinds: 60, trails: [] });
    for (const [tier, pool] of poolByTier(place)) {
      const met = found.filter(({ species }) => species.tier === tier);
      // Later forms are in the share that is shown, and hardly move it
      expect(Math.abs(met.length / found.length - untouched[tier]), `tier ${tier}`).toBeLessThan(0.011);
      const total = pool.reduce((sum, species) => sum + pullOn(species, search(over)), 0);
      if (met.length > 5000) for (const species of pool) expect(Math.abs(share(met, (each) => each.species === species) - pullOn(species, search(over)) / total), species.name).toBeLessThan(0.02);
    }
  });
  it('is so by exactly what the book says', () => {
    const pull = (name: string, over: Partial<Search>) => pullOn(speciesNamed(name), search(over));
    expect(pull('Jouley', {})).toBe(1);
    expect(pull('Jouley', { favoured: ['spark'] })).toBe(FAVOURED_FACTOR);
    expect(pull('Jouley', { befriended: NOBODY })).toBe(FRESH_FACTOR);
    expect(pull('Jouley', { passing: speciesNamed('Jouley') })).toBe(PASSING_FACTOR);
    expect([pull('Jouley', { lens: 'spark' }), pull('Jouley', { lens: 'gale' })]).toEqual([LENS_FACTOR, 1]);
    // Two elements of the day in one kind count once
    expect(pull('Fizzard', { favoured: ['spark', 'ember'] })).toBe(FAVOURED_FACTOR);
  });
});

describe('the passage of the week', () => {
  it.each(PLACE_IDS)('at the %s brings everybody once before anybody again, and never tier 8', (place) => {
    const passers = passersOf(place);
    for (const start of [0, 2973]) expect(new Set(Array.from({ length: passers.length }, (_, week) => passingAt(place, start + week)))).toEqual(new Set(passers));
    for (const { tier } of passers) expect(tier).toBeLessThan(8);
    for (let week = 2900; week < 3000; week++) expect(passingAt(place, week)).not.toBe(passingAt(place, week + 1));
  });
  it('is only told of somebody who has a neighbour to outrun', () => {
    for (const place of PLACE_IDS) for (const { tier } of passersOf(place)) expect(poolByTier(place).get(tier)!.length).toBeGreaterThan(1);
  });
});

describe('somebody grown', () => {
  // At each of the three
  const MANY = 340_000;
  it.each(PLACE_IDS)('at the %s is never a branch, never Nyumbra and never of a mission, in a million searches at all three', (place) => {
    const random = seeded(77), about = search({ place, befriended: NOBODY, favoured: ['gale', 'gloom'] });
    const met = new Map<Species, number>();
    for (let i = 0; i < MANY; i++) {
      const { species, grownLevel } = rollEncounter(random, about);
      if (species.source !== 'wild' || (grownLevel === null) !== (species.evolvesFrom === null)) throw new Error(`${species.name} came at level ${grownLevel}`);
      if (grownLevel !== null) met.set(species, (met.get(species) ?? 0) + 1);
    }
    expect(new Set(met.keys())).toEqual(new Set(grownOf(place)));
    const total = [...met.values()].reduce((sum, count) => sum + count, 0);
    expect(Math.abs((100 * total) / MANY - placeNamed(place).grown)).toBeLessThan(0.08);
  }, 60_000);
  it('comes at the level its evolution asks for, and never above 30', () => {
    expect(grownLevelOf(speciesNamed('Brinehelm'))).toBe(16);
    for (const place of PLACE_IDS) for (const species of grownOf(place)) {
      expect(grownLevelOf(species), species.name).toBeGreaterThan(5);
      expect(grownLevelOf(species), species.name).toBeLessThanOrEqual(GROWN_LEVEL);
    }
    for (const place of PLACE_IDS) for (const species of poolOf(place)) expect(grownLevelOf(species)).toBeNull();
  });
  it.each(PLACE_IDS)('at the %s keeps to the tiers that are open', (place) => {
    for (const kinds of [0, KINDS_NEEDED[6], KINDS_NEEDED[7]]) {
      const later = drawn({ place, kinds }, 100_000).filter(({ grownLevel }) => grownLevel !== null);
      expect(later.length).toBeGreaterThan(500);
      for (const { species } of later) expect(KINDS_NEEDED[species.tier]).toBeLessThanOrEqual(kinds);
      expect(Math.abs(100 * share(later, ({ species }) => species.grown) - LAST_FORM_SHARE)).toBeLessThan(6);
    }
  });
  it('that is rare starts the promise again, and nobody grown ever breaks it', () => {
    for (const { species, drawsSinceRare } of drawn({ place: 'orrery', drawsSinceRare: 9 }, 100_000).filter(({ grownLevel }) => grownLevel !== null)) expect(drawsSinceRare).toBe(species.tier >= RARE_TIER ? 0 : 10);
    for (const place of PLACE_IDS) expect(drawn({ place, drawsSinceRare: RARE_GUARANTEE - 1 }, 5000).every(({ species, grownLevel }) => species.tier >= RARE_TIER && grownLevel === null)).toBe(true);
  });
});

describe('two shadows', () => {
  it('are of the same tier and never of the same kind, and whoever is alone in its tier comes alone', () => {
    const alone = new Set<Tier>();
    for (const { species, other, grownLevel } of drawn({ place: 'stair' })) {
      const hasNeighbour = poolByTier('stair').get(species.tier)!.length > 1;
      if (grownLevel !== null || !hasNeighbour) expect(other).toBeNull();
      else expect(other!.tier).toBe(species.tier);
      expect(other).not.toBe(species);
      if (!other && grownLevel === null) alone.add(species.tier);
    }
    expect([...alone].sort()).toEqual([4, 5, 6, 8]);
  });
  it('rise nowhere else, and one of them may have left the trail', () => {
    for (const place of ['glade', 'orrery'] as PlaceId[]) expect(drawn({ place }, 5000).every(({ other }) => other === null)).toBe(true);
    const back = drawn({ place: 'stair', trails: [speciesNamed('Lurelet')] }).filter(({ trail }) => trail);
    for (const { species, other } of back) expect([species.name, other?.tier]).toEqual(['Lurelet', 3]);
  });
  it('have a hint that never says a name', () => {
    for (const species of poolOf('stair')) expect(loreOf(species).rumour.toLowerCase()).not.toContain(species.name.toLowerCase());
  });
});

describe('a look around', () => {
  it('finds a treat and some dust, a note now and then, and rarely a charm', () => {
    const days = Array.from({ length: 4000 }, (_, i) => findsAt({ id: 'somebody' }, `day:${i}`, PLACE_IDS[i % 3]!));
    for (const { dust } of days) { expect(dust).toBeGreaterThanOrEqual(8); expect(dust).toBeLessThanOrEqual(15); }
    const often = (has: (find: typeof days[number]) => boolean) => days.filter(has).length / days.length;
    expect(often(({ notes }) => notes === 1)).toBeCloseTo(0.2, 1);
    expect(often(({ shell, pearl }) => Boolean(shell ?? pearl))).toBeLessThan(0.1);
    expect(days.every((find) => Object.keys(find).length >= 2)).toBe(true);
    expect(findsAt({ id: 'somebody' }, 'day:1', 'stair')).toEqual(findsAt({ id: 'somebody' }, 'day:1', 'stair'));
  });
  it('has something to say at every hollow', () => { for (const place of PLACE_IDS) expect(HOLLOW_TALES[place].finds.length).toBeGreaterThan(0); });
});

it('gives the lens only what lives there', () => {
  const { elements } = placeNamed('orrery');
  expect(elements).toEqual(['gale', 'spark', 'lumen'] satisfies Element[]);
  for (const element of elements) expect(names(poolOf('orrery').filter((species) => species.elements.includes(element))).length).toBeGreaterThan(2);
  for (const species of poolOf('orrery')) expect(youngest(species)).toBe(species);
});
