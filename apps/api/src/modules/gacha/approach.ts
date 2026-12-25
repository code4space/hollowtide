import type { ApproachView, Charm, NatureId, RingView, Tier, Touch } from '@hollowtide/contracts';
import { BAIT, decoysFor, glowFor, MANNERS, ringsFor, STARTLED, TOUCH_WORTH } from '../../content/capture.js';
import type { Random } from './odds.js';

const FIRST_RING = 700;
const AFTER_LAST = 600;
// How far ahead of the glow a touch is still meant for a ring
const EARLY = 2;

export function drawApproach(random: Random, charm: Charm, tier: Tier, nature: NatureId): ApproachView {
  if (BAIT[charm].sure) return { charm, rings: [], length: 0 };
  const manner = MANNERS[nature];
  const decoys = decoysFor(manner, tier);
  const count = ringsFor(tier) + decoys;
  // Never the first one, so everybody sees a real ring before a false one
  const false_ = new Set<number>();
  while (false_.size < decoys) false_.add(1 + Math.floor(random() * (count - 1)));
  const glow = glowFor(tier);
  const width = BAIT[charm].width * manner.width;
  let meets = FIRST_RING + manner.travel;
  const rings = Array.from({ length: count }, (_, i): RingView => {
    if (i) meets += manner.gap * (1 + (random() * 2 - 1) * manner.sway);
    return { opens: Math.round(meets - manner.travel), meets: Math.round(meets), perfect: Math.round(glow.perfect * width), good: Math.round(glow.good * width), pace: manner.pace, decoy: false_.has(i) };
  });
  return { charm, rings, length: rings.at(-1)!.meets + rings.at(-1)!.good + AFTER_LAST };
}

// One touch for each ring, in order, so hammering away does not help. The browser judges the same way
export function judgeTouches({ rings }: Pick<ApproachView, 'rings'>, touches: number[]): Touch[] {
  const verdicts = rings.map(({ decoy }): Touch => (decoy ? 'ignored' : 'missed'));
  let at = 0;
  // Went by with no touch so far
  let passed: Pick<RingView, 'meets'> | null = null;
  for (const touch of [...touches].sort((a, b) => a - b)) {
    while (at < rings.length && touch > rings[at]!.meets + rings[at]!.good) { passed = rings[at]!; at += 1; }
    const ring = rings[at];
    if (!ring) break;
    const off = Math.abs(touch - ring.meets);
    const late = passed && touch - passed.meets < off;
    passed = null;
    // Late for one ring is not early for the next
    if (late || off > ring.good * EARLY) continue;
    if (ring.decoy) verdicts[at] = 'startled';
    else if (off <= ring.good) verdicts[at] = off <= ring.perfect ? 'perfect' : 'good';
    at += 1;
  }
  return verdicts;
}
// What the lead Familiar manages with a kind it knows
export const steadyTouches = ({ rings }: Pick<ApproachView, 'rings'>): Touch[] => rings.map(({ decoy }) => (decoy ? 'ignored' : 'good'));

export function qualityOf(touches: Touch[], charm: Charm): number {
  const counted = touches.filter((touch) => touch !== 'startled' && touch !== 'ignored');
  if (!counted.length) return 1;
  const worth = { ...TOUCH_WORTH, ...(BAIT[charm].forgives && { missed: TOUCH_WORTH.good }) };
  const average = counted.reduce((sum, touch) => sum + worth[touch as keyof typeof TOUCH_WORTH], 0) / counted.length;
  const least = BAIT[charm].forgives ? TOUCH_WORTH.good : 0;
  return Math.max(least, average - STARTLED * touches.filter((touch) => touch === 'startled').length);
}
