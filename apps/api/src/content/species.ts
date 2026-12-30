import type { SpeciesView, Tier } from '@hollowtide/contracts';
import { defenceProfile } from './elements.js';
import { ROSTER, type RosterEntry } from './roster.js';

export type Species = RosterEntry;

const byId = new Map(ROSTER.map((species) => [species.id, species]));
const byName = new Map(ROSTER.map((species) => [species.name.toLowerCase(), species]));

const from = (...sources: Species['source'][]) => ROSTER.filter(({ source }) => sources.includes(source));

export const WARDEN_BEASTS: Species[] = from('warden');
export const SLEEPER_BEASTS: Species[] = from('sleeper');
export const isGreatBeast = ({ source }: Species) => source === 'warden' || source === 'sleeper';
// Everyone who can become a Familiar
export const SPECIES: Species[] = from('wild', 'branch', 'mission');
// Met on islands, offered as partners. Who is drawn is told by the hollows
export const WILD_SPECIES: Species[] = from('wild');
// Fought in the arena and the Spire once a team is strong
export const RIVAL_SPECIES: Species[] = from('wild', 'branch');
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
// Every form of its line, branches too
export const familyOf = (species: Species): Species[] => { const first = youngest(species); return SPECIES.filter((member) => youngest(member) === first); };
export const findSpecies = (id: number) => byId.get(id);
export const spriteOf = ({ name }: Species) => name.toLowerCase().replaceAll(' ', '');

export function speciesView(species: Species): SpeciesView {
  const { id, name, elements, role, tier, base, source, stage } = species;
  return { id, name, sprite: spriteOf(species), elements, role, tier, base, source, stage, ...defenceProfile(elements) };
}
