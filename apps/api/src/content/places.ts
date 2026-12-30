import type { Charm, Element, HabitId, PlaceId, Tier } from '@hollowtide/contracts';
import { pathInto } from './evolutions.js';
import { speciesNamed, SPECIES, youngest, type Species } from './species.js';

// Weights add up to 100 and come before bait, trails and the promise
export interface Place {
  id: PlaceId; name: string; where: string; tagline: string; elements: Element[];
  habit: { id: HabitId; name: string; text: string };
  weights: Record<Tier, number>;
  // Percent of all searches that bring a later form
  grown: number;
  // Rings: how long they travel, how far apart, how wide, and long ones on top
  rings: { travel: number; gap: number; width: number; holds: number };
  kinds: string[];
}

export const LENS_FACTOR = 2.5;
export const FRESH_FACTOR = 1.5;
export const PASSING_FACTOR = 3;
// Of those who come grown, how many are a last form
export const LAST_FORM_SHARE = 20;
// Nobody comes with more than two stars
export const GROWN_STAR = 2;
export const GROWN_LEVEL = 30;
export const PATIENCE = 1;
// Once a day at each hollow, beside a treat. Chances from 0 to 1
export const LOOK = { dust: { least: 8, most: 15 }, notes: 0.2, charm: 0.06, charms: ['shell', 'pearl'] as Charm[] };

export const PLACES: Place[] = [
  {
    id: 'glade', name: 'The Reed Hollow', where: 'The home shore', tagline: 'Everybody passes through here once.',
    elements: ['bloom', 'stone', 'ember', 'venom'],
    habit: { id: 'patience', name: 'Patience', text: 'Everybody stays for one more attempt here' },
    weights: { 1: 26, 2: 32, 3: 20, 4: 12, 5: 6, 6: 3, 7: 0.8, 8: 0.2 }, grown: 0.8,
    rings: { travel: 1, gap: 1, width: 1, holds: 0 },
    kinds: [
      'Dewmote', 'Sporrow', 'Quarrat', 'Yaklet', 'Threadle', 'Prismite', 'Waddlet',
      'Brinepup', 'Cinderkid', 'Thimbloom', 'Kitelet', 'Cairnlet', 'Hopfuse', 'Fizzard', 'Erminkle', 'Nudibrat', 'Mopewing', 'Lampinch', 'Jouley',
      'Kettlewren', 'Snuffox', 'Trumpetal', 'Tonicat', 'Crumbino', 'Chimlet', 'Kilnadillo', 'Tumbleslate', 'Bogre', 'Glasshush', 'Capybarrow', 'Amethowl', 'Mangrave',
    ],
  },
  {
    id: 'stair', name: 'The Sunken Stair', where: 'Under Lanternmire', tagline: 'It goes down further than the water does.',
    elements: ['tide', 'frost', 'gloom'],
    habit: { id: 'shadows', name: 'Two Shadows', text: 'Two guests of the same tier rise together, and you call one of them' },
    weights: { 1: 16, 2: 26, 3: 26, 4: 16, 5: 9, 6: 4.6, 7: 2, 8: 0.4 }, grown: 1,
    rings: { travel: 1.12, gap: 1.08, width: 1, holds: 1 },
    kinds: [
      'Dewmote', 'Yaklet', 'Waddlet', 'Brinepup', 'Erminkle', 'Mopewing', 'Floeling', 'Lurelet', 'Chinchillow', 'Nyaminyut', 'Aspicle', 'Hollowulf', 'Egretful',
      'Strandelope', 'Hibernaut', 'Borealynx',
    ],
  },
  {
    id: 'orrery', name: 'The Broken Orrery', where: 'A cliff of the Vane', tagline: 'The sky fell in here, and stayed.',
    elements: ['gale', 'spark', 'lumen'],
    habit: { id: 'lens', name: 'The Lens', text: 'Point it at gale, spark or lumen, and guests of that element come more often within their tier' },
    weights: { 1: 10, 2: 26, 3: 24, 4: 20, 5: 12, 6: 5, 7: 2.3, 8: 0.7 }, grown: 1.2,
    rings: { travel: 0.88, gap: 0.92, width: 1.06, holds: 0 },
    kinds: [
      'Prismite', 'Kitelet', 'Hopfuse', 'Fizzard', 'Lampinch', 'Jouley', 'Cumulamb', 'Parasquall', 'Filabee', 'Stingalong', 'Monocalf', 'Bellowhale', 'Halcyora', 'Dragonflute',
      'Coilossus', 'Astrolabrador',
    ],
  },
];
export const PLACE_IDS = PLACES.map(({ id }) => id);
export const placeNamed = (id: PlaceId): Place => PLACES.find((place) => place.id === id)!;

const pools = new Map(PLACES.map(({ id, kinds }) => [id, kinds.map(speciesNamed)]));
// Young forms and kinds without a line, never a later form
export const poolOf = (id: PlaceId): Species[] => pools.get(id)!;
const tables = new Map(PLACE_IDS.map((id) => [id, Map.groupBy(poolOf(id), ({ tier }): Tier => tier)]));
export const poolByTier = (id: PlaceId): Map<Tier, Species[]> => tables.get(id)!;
// Hollows where its family lives
export const placesOf = (species: Species): PlaceId[] => PLACE_IDS.filter((id) => poolOf(id).includes(youngest(species)));
// Hollows where this very form is drawn
export const homesOf = (species: Species): PlaceId[] => PLACE_IDS.filter((id) => poolOf(id).includes(species));
// For its page in the Almanac
export function foundLine(species: Species): string {
  const homes = placesOf(species).map((id) => placeNamed(id).name.replace(/^The/, 'the'));
  const home = homes.join(' and ');
  if (!homes.length) return 'No hollow has ever brought one. It joins by a story of its own.';
  if (species.source === 'branch') return `It never comes by itself. It is only ever raised, from somebody who lives at ${home}.`;
  if (species.evolvesFrom !== null) return `Now and then one comes grown to ${home}. That is rare. Most of them were raised.`;
  return homes.length > 1 ? `Lives at ${home}.` : `Lives at ${home}, and nowhere else.`;
}
export const onlyIn = (species: Species) => placesOf(species).length === 1;
// Later forms that a hollow can bring. Branches are only ever raised
const laterForms = ({ id }: Species): Species[] => SPECIES.filter(({ evolvesFrom, source }) => evolvesFrom === id && source === 'wild').flatMap((next) => [next, ...laterForms(next)]);
const later = new Map(PLACE_IDS.map((id) => [id, poolOf(id).flatMap(laterForms)]));
export const grownOf = (id: PlaceId): Species[] => later.get(id)!;
// Null for everybody who comes young
export function grownLevelOf({ id, evolvesFrom }: Species): number | null {
  if (evolvesFrom === null) return null;
  const asked = pathInto(id)?.needs.find(({ kind }) => kind === 'level')?.target ?? GROWN_LEVEL;
  return Math.min(GROWN_LEVEL, asked);
}

const PASSES_UP_TO: Tier = 7;
// Shares no factor with any list below
const WEEKLY_STEP = 7;
// Whoever is alone in a tier cannot come more often
export const passersOf = (id: PlaceId): Species[] => poolOf(id).filter(({ tier }) => tier <= PASSES_UP_TO && poolByTier(id).get(tier)!.length > 1);
export function passingAt(id: PlaceId, week: number): Species {
  const passers = passersOf(id);
  return passers[(week * WEEKLY_STEP) % passers.length]!;
}
