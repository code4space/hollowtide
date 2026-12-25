import type { SpeciesView, Tier } from '@hollowtide/contracts';
import { defenceProfile } from './elements.js';
import { ROSTER, type RosterEntry } from './roster.js';

export type Species = RosterEntry;

const byId = new Map(ROSTER.map((species) => [species.id, species]));
const byName = new Map(ROSTER.map((species) => [species.name.toLowerCase(), species]));

// Warden beasts are never offered to players
export const SPECIES: Species[] = ROSTER.filter((species) => !species.warden);
export const WARDEN_BEASTS: Species[] = ROSTER.filter((species) => species.warden);
// Hidden forms are only reached by evolving
export const WILD_SPECIES: Species[] = SPECIES.filter((species) => species.wild);
export const SPECIES_BY_TIER = Map.groupBy(WILD_SPECIES, (species): Tier => species.tier);

export function getSpecies(id: number): Species {
  const species = byId.get(id);
  if (!species) throw new Error(`Unknown species ${id}`);
  return species;
}
export function speciesNamed(name: string): Species {
  const species = byName.get(name.toLowerCase());
  if (!species) throw new Error(`Unknown species ${name}`);
  return species;
}
export const youngest = (species: Species): Species => (species.evolvesFrom === null ? species : youngest(getSpecies(species.evolvesFrom)));
export const findSpecies = (id: number) => byId.get(id);
export const spriteOf = ({ name }: Species) => name.toLowerCase();

export function speciesView(species: Species): SpeciesView {
  const { id, name, elements, role, tier, base } = species;
  return { id, name, sprite: spriteOf(species), elements, role, tier, base, ...defenceProfile(elements) };
}
