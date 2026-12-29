import { describe, expect, it } from 'vitest';
import { crewOf } from './first-crew.js';
import type { ArenaMode, Role, Tier } from '@hollowtide/contracts';
import { ALMANAC_MILESTONES } from '../../src/content/almanac.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { TIERS } from '../../src/content/capture.js';
import { EVOLUTIONS } from '../../src/content/evolutions.js';
import { GOALS } from '../../src/content/goals.js';
import { ISLANDS } from '../../src/content/islands.js';
import { PLACE_IDS } from '../../src/content/places.js';
import { getSpecies, RIVAL_SPECIES, SPECIES, SPECIES_BY_TIER, WILD_SPECIES } from '../../src/content/species.js';
import { buildEnemies, buildFight, poolFor } from '../../src/engine/enemies.js';
import type { Facts } from '../../src/content/goals.js';
import { rollEncounter } from '../../src/modules/gacha/odds.js';
import { starterOptions } from '../../src/modules/player/service.js';
import { floorPlan } from '../../src/modules/tower/floors.js';

const MISSION = SPECIES.filter(({ source }) => source === 'mission').map(({ name }) => name).sort();
const FLOORS = Array.from({ length: 200 }, (_, i) => i + 1);
const sourcesOf = (ids: Iterable<number>) => [...new Set([...ids].map((id) => getSpecies(id).source))].sort();
const seeded = (seed: number) => { let next = seed; return () => { next = (Math.imul(next, 1_103_515_245) + 12_345) >>> 0; return next / 2 ** 32; }; };

describe('a form from a mission', () => {
  it('is one of three or a dream of a Sleeper, and is a Familiar like any other', () => {
    expect(MISSION).toEqual(['Buoyant', 'Cupidkodok', 'TBoy', ...SLEEPERS.map(({ familiar }) => familiar)].sort());
    for (const list of [WILD_SPECIES, RIVAL_SPECIES, [...SPECIES_BY_TIER.values()].flat()]) expect(list.some(({ source }) => source === 'mission')).toBe(false);
  });
  it('is never drawn, not even when a rare one is due', () => {
    const met = new Set<number>();
    const random = seeded(5);
    const anybody = { befriended: new Set<number>(), favoured: [], passing: null, lens: null, trails: [] };
    for (const place of PLACE_IDS) for (let i = 0; i < 30_000; i++) met.add(rollEncounter(random, { ...anybody, place, drawsSinceRare: i % 30, kinds: 40 }).species.id);
    expect(sourcesOf(met)).toEqual(['wild']);
  });
  it('is never a first partner', () => {
    const offered = new Set<number>();
    for (let i = 0; i < 40_000; i++) for (const { id } of starterOptions(Math.imul(i, 2_654_435_761).toString(16).replace('-', '').padStart(8, '0'))) offered.add(id);
    expect(sourcesOf(offered)).toEqual(['wild']);
    const roles = [...offered].map((id) => getSpecies(id)).filter(({ tier, evolvesTo }) => tier !== 2 || !evolvesTo.length);
    expect(roles).toEqual([]);
  });
  it('never waits in the arena', () => {
    const met = new Set<number>();
    for (const mode of ['normal', 'highStakes'] as ArenaMode[]) for (const tier of TIERS) for (let seed = 1; seed <= 400; seed++) {
      for (const { speciesId } of buildEnemies({ rng: seed * 7919 + tier }, mode, Array.from({ length: 3 }, () => ({ level: 30, tier: tier as Tier })))) met.add(speciesId);
    }
    expect(sourcesOf(met)).toEqual(['branch', 'wild']);
  });
  it('never waits on an island', () => {
    const fights = ISLANDS.flatMap(({ nodes }) => nodes.flatMap(({ fight }) => fight ?? []));
    const pools = fights.flatMap(({ foes }) => foes.flatMap((slot) => ('species' in slot ? [] : poolFor(slot).map(({ id }) => id))));
    expect(sourcesOf(pools)).toEqual(['wild']);
    const met = fights.flatMap((fight) => [1, 2, 3].flatMap((seed) => buildFight({ rng: seed * 104_729 }, fight, crewOf(3)).map(({ speciesId }) => speciesId)));
    expect(sourcesOf(met)).not.toContain('mission');
  });
  it('never waits in the Spire', () => {
    const seasons = Array.from({ length: 12 }, (_, i) => `2027-W${i + 10}`);
    const met = new Set(seasons.flatMap((season) => FLOORS.flatMap((floor) => floorPlan(season, floor).species.map(({ id }) => id))));
    expect(sourcesOf(met)).not.toContain('mission');
  });
});

describe('what can be collected', () => {
  // Drawn, or grown from what was drawn
  const drawable = RIVAL_SPECIES.length;
  const facts = (kin: typeof SPECIES) => ({ kin, winners: kin, knowledge: () => 4 }) as unknown as Facts;
  it('is enough for every goal that counts kinds, without a single mission', () => {
    const counting = GOALS.filter(({ text }) => /kinds of driftkin/.test(text));
    expect(counting.map(({ target }) => target).sort((a, b) => a - b)).toEqual([2, 3, 5, 6, 12, 15, 18, 30, 30, 40, 40, 60]);
    for (const { id, target } of counting) expect(target, id).toBeLessThanOrEqual(drawable);
    for (const { id, target, measure } of counting) expect(typeof measure === 'function' && measure(facts(RIVAL_SPECIES)), id).toBeGreaterThanOrEqual(target);
  });
  it('needs the missions only for the last page above water of the Almanac', () => {
    const [last, ...earlier] = ALMANAC_MILESTONES.map(({ at }) => at).reverse();
    expect(last).toBe(SPECIES.length - SLEEPERS.length);
    for (const at of earlier) expect(at).toBeLessThanOrEqual(drawable);
  });
  it('leaves nobody out of reach', () => {
    const grown = new Set(EVOLUTIONS.map(({ to }) => to.id));
    for (const species of SPECIES) {
      const first = species.source === 'wild' || MISSION.includes(species.name);
      expect(first || grown.has(species.id), species.name).toBe(true);
    }
    expect(grown.has(SPECIES.find(({ name }) => name === 'Buoyant')!.id)).toBe(true);
  });
  it('has somebody of every role to start with', () => {
    const roles = (['Tanker', 'Combat', 'Support'] as Role[]).map((role) => WILD_SPECIES.filter((species) => species.tier === 2 && species.role === role && species.evolvesTo.length && species.evolvesFrom === null).length);
    for (const count of roles) expect(count).toBeGreaterThan(0);
  });
});
