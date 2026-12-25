import { LADDER, WARDEN_LADDER, type Bond } from '../../content/almanac.js';
import type { Species } from '../../content/species.js';
import type { AlmanacPage, FamiliarityLevel } from '@hollowtide/contracts';

const ladderOf = ({ warden }: Species) => (warden ? WARDEN_LADDER : LADDER);

// Floor is what an evolved creature had already opened
export function familiarityOf(species: Species, bond: Bond, floor = 0): FamiliarityLevel {
  const ladder = ladderOf(species);
  let level = floor;
  while (ladder[level + 1]?.ways.some((way) => way.every(({ of, target }) => bond[of] >= target))) level += 1;
  return level as FamiliarityLevel;
}

export function familiarityView(species: Species, bond: Bond, level: FamiliarityLevel): AlmanacPage['familiarity'] {
  const ladder = ladderOf(species);
  const next = ladder[level + 1];
  return {
    level, name: ladder[level]!.name,
    next: next ? { name: next.name, needs: next.ways.flat().map(({ text, of, target }) => ({ text, target, progress: Math.min(target, bond[of]) })) } : null,
  };
}
