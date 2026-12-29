import type { AffinityRank, ApproachView, Charm, MasteryRank, NatureId, PlaceId, Press, RingView, Tier, Touch } from '@hollowtide/contracts';
import {
  BAIT, BREATH_LASTS, decoysFor, glowFor, HOLD_LASTS, HOLD_OVER_GLOW, HOLDS, KIN, LEAST_TRAVEL, LET_GO_EARLY, LONG_FROM, MANNERS, STARTLED, TOUCH_WORTH, TUNE, VERSES, type Manner,
} from '../../content/capture.js';
import { WIDER_RINGS } from '../../content/mastery.js';
import { placeNamed } from '../../content/places.js';
import type { Random } from './odds.js';

const FIRST_RING = 700;
const AFTER_LAST = 600;
// How far ahead of the glow a touch is still meant for a ring
const EARLY = 2;

type Kind = 'plain' | 'long' | 'decoy';
// Never the first one, so everybody sees a real ring before a false or a long one
function shuffleIn(random: Random, rings: Kind[], kind: Kind, count: number) {
  for (let left = count; left > 0;) {
    const at = 1 + Math.floor(random() * (rings.length - 1));
    if (rings[at] !== 'plain') continue;
    rings[at] = kind;
    left -= 1;
  }
}
function verseOf(random: Random, rings: number, decoys: number, holds: number): Kind[] {
  const verse = Array.from({ length: rings + decoys }, (): Kind => 'plain');
  shuffleIn(random, verse, 'decoy', decoys);
  shuffleIn(random, verse, 'long', holds);
  return verse;
}
// Any left over go to the last verse
const shareOut = (count: number, verses: number, verse: number) => Math.floor(count / verses) + (verse === verses - 1 ? count % verses : 0);

// How much wider the glow is for a family the player knows
export const glowOfKin = (kin: AffinityRank | null, mastery: MasteryRank) => 1 + (kin ?? 0) * KIN.glowPerRank + (mastery >= 1 ? WIDER_RINGS : 0);

// The nature of the guest, moved by the hollow
function mannerAt(place: PlaceId, nature: NatureId): Manner {
  const manner = MANNERS[nature];
  const { travel, gap, width } = placeNamed(place).rings;
  return { ...manner, travel: Math.max(LEAST_TRAVEL, manner.travel * travel), gap: manner.gap * gap, width: manner.width * width };
}
// A touch belongs to one ring, however wide the glow gets
const widestGlow = ({ gap, sway }: Manner) => gap * Math.min((1 - sway) / 2, HOLD_LASTS.least / HOLD_OVER_GLOW) - 2;
const holdsAt = (place: PlaceId, tier: Tier, verse: number) =>
  HOLDS[tier][verse]! + (tier >= LONG_FROM && verse === VERSES[tier].length - 1 ? placeNamed(place).rings.holds : 0);

export interface Setting { place: PlaceId; kinGlow: number }
export function drawApproach(random: Random, charm: Charm, tier: Tier, nature: NatureId, { place, kinGlow }: Setting = { place: 'glade', kinGlow: 1 }): ApproachView {
  if (BAIT[charm].sure) return { charm, rings: [], length: 0, breath: null };
  const manner = mannerAt(place, nature);
  const glow = glowFor(tier);
  const width = Math.min(BAIT[charm].width * manner.width * kinGlow, widestGlow(manner) / glow.good);
  const [perfect, good] = [Math.round(glow.perfect * width), Math.round(glow.good * width)];
  const rings: RingView[] = [];
  let breath: ApproachView['breath'] = null;
  // Where the ring before has let go
  let clear = FIRST_RING + manner.travel;
  VERSES[tier].forEach((count, verse, { length }) => {
    verseOf(random, count, shareOut(decoysFor(manner, tier), length, verse), holdsAt(place, tier, verse)).forEach((kind, i) => {
      const meets = clear + (i ? manner.gap * (1 + (random() * 2 - 1) * manner.sway) : verse ? good + BREATH_LASTS + manner.travel : 0);
      if (verse && !i) breath = { from: Math.round(clear + good), until: Math.round(meets - manner.travel) };
      const hold = kind === 'long' ? Math.round(manner.gap * (HOLD_LASTS.least + random() * (HOLD_LASTS.most - HOLD_LASTS.least))) : null;
      rings.push({ opens: Math.round(meets - manner.travel), meets: Math.round(meets), perfect, good, pace: manner.pace, decoy: kind === 'decoy', hold });
      clear = meets + (hold ?? 0);
    });
  });
  return { charm, rings, length: Math.round(clear) + good + AFTER_LAST, breath };
}

// Approaches from before the long rings have none of this
export const completed = (approach: ApproachView | null): ApproachView | null =>
  approach && { ...approach, breath: approach.breath ?? null, rings: approach.rings.map((ring) => ({ ...ring, hold: ring.hold ?? null })) };

const spanOf = (press: Press) => (typeof press === 'number' ? [press, press] as const : press);
// Only the beginning can miss a long ring, a bad end costs no more than the Perfect
function verdictOn({ meets, perfect, good, hold }: RingView, began: number, ended: number): Touch {
  const off = Math.abs(began - meets);
  if (off > good) return 'missed';
  const late = hold ? ended - meets - hold : 0;
  return off <= perfect && late >= -perfect * LET_GO_EARLY && late <= good ? 'perfect' : 'good';
}

// One touch for each ring, in order, so hammering away does not help. The browser judges the same way
export function judgeTouches({ rings }: Pick<ApproachView, 'rings'>, touches: Press[]): Touch[] {
  const verdicts = rings.map(({ decoy }): Touch => (decoy ? 'ignored' : 'missed'));
  let at = 0;
  // Went by with no touch so far
  let passed: Pick<RingView, 'meets'> | null = null;
  // One hand cannot begin again before it has let go
  let busy = -1;
  for (const [began, ended] of touches.map(spanOf).sort(([a], [b]) => a - b)) {
    if (began < busy) continue;
    busy = ended;
    while (at < rings.length && began > rings[at]!.meets + rings[at]!.good) { passed = rings[at]!; at += 1; }
    const ring = rings[at];
    if (!ring) break;
    const off = Math.abs(began - ring.meets);
    const late = passed && began - passed.meets < off;
    passed = null;
    // Late for one ring is not early for the next
    if (late || off > ring.good * EARLY) continue;
    verdicts[at] = ring.decoy ? 'startled' : verdictOn(ring, began, ended);
    at += 1;
  }
  return verdicts;
}
// What the lead Familiar manages with a kind it knows
export const steadyTouches = ({ rings }: Pick<ApproachView, 'rings'>): Touch[] => rings.map(({ decoy }) => (decoy ? 'ignored' : 'good'));

// In tune: a run of Perfects makes up for the first miss, whichever came first. A decoy left alone breaks nothing
export function mendedOf(touches: readonly Touch[], charm: Charm): number | null {
  // Every miss is forgiven already
  if (BAIT[charm].forgives) return null;
  let [run, longest] = [0, 0];
  for (const touch of touches) {
    if (touch !== 'ignored') run = touch === 'perfect' ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const missed = touches.indexOf('missed');
  return longest >= TUNE && missed >= 0 ? missed : null;
}

export function qualityOf(touches: Touch[], charm: Charm): number {
  const mended = mendedOf(touches, charm);
  const counted = touches.map((touch, i) => (i === mended ? 'good' : touch)).filter((touch) => touch !== 'startled' && touch !== 'ignored');
  if (!counted.length) return 1;
  const worth = { ...TOUCH_WORTH, ...(BAIT[charm].forgives && { missed: TOUCH_WORTH.good }) };
  const average = counted.reduce((sum, touch) => sum + worth[touch as keyof typeof TOUCH_WORTH], 0) / counted.length;
  const least = BAIT[charm].forgives ? TOUCH_WORTH.good : 0;
  return Math.max(least, average - STARTLED * touches.filter((touch) => touch === 'startled').length);
}
