export const TITLES = {
  'kind-to-bells': 'Kind to Bells',
  'lamp-carrier': 'Lamp Carrier',
  'held-the-rope': 'Held the Rope',
  'mostly-undefeated': 'Mostly Undefeated',
  'professional-knocker': 'Professional Knocker',
  'dramatic-exit': 'Dramatic Exit',
  'nobody-left-behind': 'Nobody Left Behind',
  'should-know-better': 'Should Know Better',
  'soup-and-blankets': 'Soup and Blankets',
  'ferry-regular': 'Ferry Regular',
  'nosy-by-nature': 'Nosy by Nature',
  'junos-headache': 'Juno\'s Headache',
  'knows-every-name': 'Knows Every Name',
  'remembers-them-small': 'Remembers Them Small',
  'allergic-to-stairs': 'Allergic to Stairs',
  'good-company': 'Good Company',
  'spoken-for': 'Spoken For',
  'delivers-letters': 'Delivers Letters',
  'walks-it-off': 'Walks It Off',
  'all-one-colour': 'All One Colour',
  'picks-no-favourites': 'Picks No Favourites',
  'knows-their-type': 'Knows Their Type',
  'all-hands': 'The Eleventh Hand',
  'holds-their-breath': 'Holds Their Breath',
  'the-harrows-captain': "The Harrow's Captain",
} as const;
export type TitleId = keyof typeof TITLES;

const names = new Map<string, string>(Object.entries(TITLES));
export const titleName = (id: string | null): string | null => (id === null ? null : names.get(id) ?? null);
