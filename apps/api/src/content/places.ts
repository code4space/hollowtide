import type { Element, HabitId, PlaceId, StoryLine, Tier } from '@hollowtide/contracts';
import { ELEMENTS } from './elements.js';
import { tell } from './cast.js';
import { getSpecies, speciesNamed, SPECIES, type Species } from './species.js';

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
  arrival: StoryLine[];
}

export const LENS_FACTOR = 2.5;
export const FRESH_FACTOR = 1.5;
export const PASSING_FACTOR = 3;
// Of those who come grown, how many are a last form
export const LAST_FORM_SHARE = 20;
// Nobody comes with more than two stars
export const GROWN_LEVEL = 30;
export const PATIENCE = 1;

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
    arrival: [tell('Reeds, a hollow tree, and a spiral that somebody cut into it a very long time ago. Something in there is listening back.')],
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
    arrival: [tell('A stair of black stone winds down into clear black water. The lamps on it are still lit, all the way to where you cannot see any more.')],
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
    arrival: [tell('Brass rings turn slowly above you, though nothing turns them. Through the crack in the dome falls a star, about once a minute.')],
  },
];
export const PLACE_IDS = PLACES.map(({ id }) => id);
export const placeNamed = (id: PlaceId): Place => PLACES.find((place) => place.id === id)!;

const pools = new Map(PLACES.map(({ id, kinds }) => [id, kinds.map(speciesNamed)]));
// Young forms and kinds without a line, never a later form
export const poolOf = (id: PlaceId): Species[] => pools.get(id)!;
export const poolByTier = (id: PlaceId) => Map.groupBy(poolOf(id), ({ tier }): Tier => tier);
// Hollows where its family lives
export const placesOf = (species: Species): PlaceId[] => {
  let first = species;
  while (first.evolvesFrom !== null) first = getSpecies(first.evolvesFrom);
  return PLACE_IDS.filter((id) => poolOf(id).includes(first));
};
export const onlyIn = (species: Species) => placesOf(species).length === 1;
// Later forms that a hollow can bring. Branches are only ever raised
const laterForms = ({ id }: Species): Species[] => SPECIES.filter(({ evolvesFrom, source }) => evolvesFrom === id && source === 'wild').flatMap((next) => [next, ...laterForms(next)]);
export const grownOf = (id: PlaceId): Species[] => poolOf(id).flatMap(laterForms);
export const isElement = (value: string): value is Element => ELEMENTS.some((element) => element === value);
