import type { PlaceId } from '@hollowtide/contracts';
import type { Amounts } from '../../economy/ledger.js';
import type { Facts, Goal } from '../goals.js';
import { onlyIn, poolOf } from '../places.js';
import { youngest, type Species } from '../species.js';

const PURSES: [Amounts, Amounts, Amounts] = [
  { draw: 3, reed: 3, dust: 20 }, { draw: 5, shell: 3, dust: 60, notes: 3 }, { draw: 8, pearl: 2, dust: 120, shard: 20, log: 2 },
];
interface Hollow { place: PlaceId; opensAfter?: string; friends: number; visit: [title: string, text: string]; some: [title: string, text: string]; all: [title: string, text: string] }
const HOLLOWS: Hollow[] = [
  {
    place: 'glade', friends: 12,
    visit: ['Knee Deep in Reeds', 'Search the Reed Hollow once. Bring something to eat, somebody in there will ask.'],
    some: ['Regulars', 'Befriend 12 families that live in the Reed Hollow.'],
    all: ['Everybody From Here', 'Some never leave the Reed Hollow. Befriend all 20 families of them.'],
  },
  {
    place: 'stair', opensAfter: 'story-lanternmire-warden', friends: 8,
    visit: ['The First Wet Step', 'Go down the Sunken Stair and search it once. Keep a hand on the wall.'],
    some: ['Voices on the Stair', 'Befriend 8 families that live at the Sunken Stair.'],
    all: ['Down Where the Lamps End', 'Some live nowhere but at the Sunken Stair. Befriend all 10 families of them.'],
  },
  {
    place: 'orrery', opensAfter: 'story-kiln-warden', friends: 8,
    visit: ['Mind the Planets', 'Search the Broken Orrery once. Whatever is still turning, let it turn.'],
    some: ['Names for the Stars', 'Befriend 8 families that live at the Broken Orrery.'],
    all: ['The Whole Sky, Indoors', 'Some live nowhere but at the Broken Orrery. Befriend all 10 families of them.'],
  },
];

// Any form of a line stands for its family
const known = (families: Species[], { kin }: Facts) => { const met = new Set(kin.map(youngest)); return families.filter((first) => met.has(first)).length; };
export const HOLLOW_GOALS: Goal[] = HOLLOWS.flatMap(({ place, opensAfter, friends, visit, some, all }) => {
  const living = poolOf(place);
  const loyal = living.filter(onlyIn);
  const steps: [[string, string], number, (facts: Facts) => number][] = [
    [visit, 1, ({ visited }) => Number(visited(place))],
    [some, friends, (facts) => known(living, facts)],
    [all, loyal.length, (facts) => known(loyal, facts)],
  ];
  const idAt = (at: number) => `hollow-${place}-${at}`;
  return steps.map(([[title, text], target, measure], i): Goal => ({
    id: idAt(i + 1), kind: 'achievement', topic: 'collect', title, text, target, measure, reward: PURSES[i]!, step: { at: i + 1, of: steps.length }, needs: i ? idAt(i) : opensAfter,
  }));
});
