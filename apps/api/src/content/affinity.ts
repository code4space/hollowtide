import type { AffinityRank, BondGift, CareAct, Tastes, Taste } from '@hollowtide/contracts';
import type { Companion, IslandId } from './companions.js';

interface Rank { name: string; at: number; gifts: (companion: Companion) => BondGift[] }
export const RANKS: Rank[] = [
  { name: 'Wary', at: 0, gifts: () => [] },
  {
    name: 'Curious', at: 20, gifts: () => [
      { kind: 'taste', name: 'Its favourite food', text: 'It stops hiding what it likes to eat.' },
      { kind: 'talk', name: 'More to say', text: 'It lets you know a little more when you talk.' },
    ],
  },
  { name: 'Friendly', at: 60, gifts: ({ emote, idle }) => [{ kind: 'emote', ...emote }, { kind: 'idle', ...idle }] },
  {
    name: 'Close', at: 130, gifts: ({ accessory, scenes: [first] }) => [
      { kind: 'accessory', ...accessory }, { kind: 'scene', name: first.title, text: 'A moment between the two of you.' },
    ],
  },
  {
    name: 'Devoted', at: 240, gifts: ({ greeting, voice, errand }) => [
      { kind: 'greeting', ...greeting }, { kind: 'voice', ...voice }, { kind: 'errand', name: errand.title, text: 'It has something to ask of you.' },
    ],
  },
  {
    name: 'Soulbound', at: 400, gifts: ({ skin, scenes: [, last] }) => [
      { kind: 'skin', ...skin }, { kind: 'scene', name: last.title, text: 'The last scene, and the best one.' },
      { kind: 'lore', name: 'The last page', text: 'Its page in the Almanac opens to the very end.' },
      { kind: 'frame', name: 'Gold frame', text: 'Shown around its card in your collection.' },
    ],
  },
];
export const [CURIOUS, FRIENDLY, CLOSE, DEVOTED, SOULBOUND]: [1, 2, 3, 4, 5] = [1, 2, 3, 4, 5];
export const TOP_AFFINITY = RANKS.at(-1)!.at;
export const rankOf = (affinity: number) => RANKS.findLastIndex(({ at }) => affinity >= at) as AffinityRank;

export const WISHES_A_DAY = 3;
export const AFFINITY = {
  // The first time each day, more when it loves the act or the present
  care: 2, loved: 4, suitsMood: 1, favoured: 1, warming: 1, wish: 6,
  scene: 5, errand: 40, home: 10,
  // Wins count for less after the first few of a day
  win: 3, laterWin: 1, fullWins: 5, winsCounted: 12,
};

// What an affectionate lead makes of a win
export const WALKS_CLOSE = 1.5;

export interface CareLog {
  day?: string;
  // Acts that already counted today, and wishes granted
  today?: CareAct[]; granted?: CareAct[]; wins?: number;
  // How often, and on how many days
  acts?: Partial<Record<CareAct, number>>; days?: Partial<Record<CareAct, number>>; fed?: Partial<Record<Taste, number>>;
  learned?: (keyof Tastes)[]; visits?: Partial<Record<IslandId, number>>; scenes?: string[];
  // Where its errand began to count
  errand?: { from: number; done?: boolean };
  fight?: { at: number; won: boolean };
  // Ranks that have left their echo
  echoed?: AffinityRank;
}

export const WISH_HINTS: Record<CareAct, string> = {
  pet: 'It keeps ending up beside your hand.',
  feed: 'It is looking at your bag, and then at you, and then at your bag.',
  play: 'It has brought you something and put it down just out of reach.',
  talk: 'It has sat down facing you, as if you were about to say something.',
  rest: 'It has walked round the same spot three times. There is room for two.',
  gift: 'It has made a small empty space, tidied it, and is looking at you.',
  practise: 'It keeps showing you the first half of a move.',
};
