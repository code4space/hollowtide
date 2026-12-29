import type { Charm, Element, NatureId, Pace, Tier } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import { ELEMENTS } from './elements.js';

export const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8];
export const CHARMS: Charm[] = ['reed', 'shell', 'pearl', 'moon'];

// For simulated crews, hollows have their own
export const ENCOUNTER_WEIGHTS: Record<Tier, number> = { 1: 20, 2: 30, 3: 20, 4: 16, 5: 8, 6: 4, 7: 1.6, 8: 0.4 };
export const RARE_TIER: Tier = 6;
export const RARE_GUARANTEE = 30;
// From this search on, each one adds some points
export const RARE_GROWS = { from: 15, by: 4 };
// Kinds befriended before the rarest dare to come
export const KINDS_NEEDED: Record<Tier, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 6, 7: 14, 8: 24 };
export const FAVOURED_FACTOR = 2;
export const TRAIL_CHANCE = 0.25;
// A guest who got away knows the player already
export const TRAIL_TRUST = 2;

export interface Lure { charm: Charm; cost: number; text: string; tiers: Tier[] }
export const LURE_FACTOR = 2;
export const LURES: Lure[] = [
  { charm: 'reed', cost: 4, text: 'Calls anybody', tiers: [] },
  { charm: 'shell', cost: 3, text: 'More of tiers 3 to 5, fewer rare ones', tiers: [3, 4, 5] },
  { charm: 'pearl', cost: 3, text: 'More of tier 5 and up', tiers: [5, 6, 7, 8] },
];

// Two elements a day, the same for everybody
export function favouredOn(day: number): [Element, Element] {
  const first = day % ELEMENTS.length;
  const apart = 1 + (Math.floor(day / ELEMENTS.length) % (ELEMENTS.length - 1));
  return [ELEMENTS[first]!, ELEMENTS[(first + apart) % ELEMENTS.length]!];
}

// Whether it stays
export const BASE_CHANCE: Record<Tier, number> = { 1: 32, 2: 30, 3: 25, 4: 20, 5: 16, 6: 12, 7: 10, 8: 8 };
export const attemptsFor = (tier: Tier) => (tier <= 4 ? 4 : 3);
export const APPROACH_BONUS = 1.5;
export const TRUST_PER_REFUSAL = 0.25;
export const STANDING = { perKind: 0.01, upTo: 0.25 };
export const COMPANY = 0.1;
// Somebody of its family in the crew, and how close the closest one is
export const KIN = { owned: 0.15, perRank: 0.05, glowPerRank: 0.04 };
export const NEWCOMER = { least: 60, best: 90, until: 3 };
export const CHANCE_CAP = 95;
export const ESCAPE_COMFORT: Amounts = { dust: 10 };

// Width is for the glow. Forgiving bait lets a miss count as Good
export const BAIT: Record<Charm, { factor: number; width: number; forgives?: true; sure?: true; text: string }> = {
  reed: { factor: 1, width: 1, text: 'Everyday bait' },
  shell: { factor: 1.25, width: 1.3, text: 'Works 25% better, and the glow is wider' },
  pearl: { factor: 1.6, width: 1.3, forgives: true, text: 'Works 60% better, the glow is wider, and a miss still counts as Good' },
  moon: { factor: 1, width: 1, sure: true, text: 'Nobody has ever said no to one' },
};

export const TOUCH_WORTH = { perfect: 1, good: 0.5, missed: 0 };
export const STARTLED = 0.25;

// Milliseconds. Gap is between two rings, travel is how long one closes in
export interface Manner { gap: number; travel: number; pace: Pace; sway: number; decoys: number; width: number }
export const MANNERS: Record<NatureId, Manner> = {
  sleepy: { gap: 1500, travel: 1900, pace: 'linger', sway: 0.1, decoys: 0, width: 1 },
  shy: { gap: 1300, travel: 1500, pace: 'linger', sway: 0.35, decoys: 0, width: 1 },
  playful: { gap: 950, travel: 1050, pace: 'rush', sway: 0.15, decoys: 0, width: 1.05 },
  mischievous: { gap: 1050, travel: 1200, pace: 'even', sway: 0.2, decoys: 1, width: 1 },
  curious: { gap: 1150, travel: 1350, pace: 'sway', sway: 0.25, decoys: 0, width: 1 },
  protective: { gap: 1350, travel: 1150, pace: 'rush', sway: 0.05, decoys: 0, width: 0.95 },
  affectionate: { gap: 1100, travel: 1350, pace: 'even', sway: 0.1, decoys: 0, width: 1.15 },
};
// Rings of each verse. The rare come closer in two
export const VERSES: Record<Tier, readonly number[]> = { 1: [3], 2: [3], 3: [4], 4: [4], 5: [4], 6: [3, 3], 7: [3, 4], 8: [4, 4] };
export const ringsFor = (tier: Tier) => VERSES[tier].reduce((sum, rings) => sum + rings, 0);
// Long rings, the last of them in the last verse
export const HOLDS: Record<Tier, readonly number[]> = { 1: [0], 2: [0], 3: [0], 4: [0], 5: [1], 6: [1, 1], 7: [1, 1], 8: [1, 2] };
// Share of the gap a long ring lasts
export const HOLD_LASTS = { least: 0.6, most: 0.85 };
// From the last glow of a verse to the first ring of the next
export const BREATH_LASTS = 2200;
// Nobody has less time to see a ring coming
export const LEAST_TRAVEL = 1000;
// From this tier on a hollow may add long rings
export const LONG_FROM: Tier = 3;
// A long ring lasts longer than the glow at its beginning
export const HOLD_OVER_GLOW = 1.5;
// Letting go a little early is still Perfect, and late is hardly ever wrong
export const LET_GO_EARLY = 1.5;
// Perfects in a row that make up for one miss
export const TUNE = 3;
export const glowFor = (tier: Tier) => ({ perfect: 105 - tier * 5, good: 270 - tier * 12 });
// Rarer mischief has more to hide
export const decoysFor = (manner: Manner, tier: Tier) => (manner.decoys && tier >= 5 ? manner.decoys + 1 : manner.decoys);
