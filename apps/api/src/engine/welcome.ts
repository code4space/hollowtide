import type { Element } from '@hollowtide/contracts';
import { effectiveness, hurts } from '../content/elements.js';
import { strikesOf } from '../content/skills.js';
import { WILD_SPECIES, type Species } from '../content/species.js';
import { createBattle } from './battle.js';
import { averageDamage } from './damage.js';
import { elementOf } from './rules.js';
import type { UnitSetup } from './types.js';

// Plain attacks that fell somebody in the first fights
const HITS = 6;
const MOST = 2;
const HIGHEST_TIER = 3;
const STILL_NEW = 3;
// They neither shield nor heal without end
const strikers = WILD_SPECIES.filter(({ role, tier, evolvesFrom }) => role === 'Combat' && tier <= HIGHEST_TIER && evolvesFrom === null);
type Fits = (friend: UnitSetup, foe: Species) => boolean;
const hasWeakSpot: Fits = (friend, foe) => strikesOf(friend).some((element) => hurts(element, foe.elements));
const holds: Fits = ({ elements }, foe) => effectiveness(elements[0]!, foe.elements) >= 1;
const isNoThreat: Fits = ({ elements }, foe) => !foe.elements.some((element) => hurts(element, elements));

export const isNew = (team: UnitSetup[], level: number) => team.length > 0 && Math.max(...team.map((unit) => unit.level)) <= level + STILL_NEW;

// One good move to find against each of them
export function guestsFor(friend: UnitSetup): Species[] {
  const fitting = (...rules: Fits[]) => strikers.filter((foe) => foe.id !== friend.speciesId && rules.every((fits) => fits(friend, foe)));
  return [fitting(hasWeakSpot, holds, isNoThreat), fitting(hasWeakSpot)].find(({ length }) => length > 0) ?? strikers;
}

const MANY = 4;
// What they might be made of, nothing if that could be anything
export function guestElements(team: UnitSetup[]): Element[] {
  const elements = [...new Set(team.flatMap(guestsFor).flatMap((species) => species.elements))];
  return elements.length > MANY ? [] : elements;
}

// Slow starters meet somebody who gives way sooner
export function withinReach(team: UnitSetup[], foes: UnitSetup[]): UnitSetup[] {
  const { state } = createBattle({ seed: 1, teams: [team, foes], ai: [null, null] });
  const [mine, theirs] = [0, 1].map((of) => state.units.filter(({ side }) => side === of)) as [typeof state.units, typeof state.units];
  return foes.map((setup, i) => {
    const hit = mine.reduce((sum, unit) => sum + averageDamage(state, unit, theirs[i]!, { element: elementOf(unit), power: 1 }), 0) / mine.length;
    return { ...setup, stats: { ...setup.stats, hp: Math.round(Math.min(setup.stats.hp * MOST, hit * HITS)) } };
  });
}
