import type { Pace, RingView } from '@hollowtide/contracts'

// How much of its way a ring has covered, and how fast it still is at the glow
interface Way { cover: (share: number) => number; pace: number }
const WAYS: Record<Pace, Way> = {
  even: { cover: (share) => share, pace: 1 },
  rush: { cover: (share) => 0.6 * share + 0.4 * share ** 3, pace: 1.8 },
  linger: { cover: (share) => 1.6 * share - 0.6 * share ** 2, pace: 0.4 },
  // Hesitates twice, but the last stretch can be trusted
  sway: { cover: (share) => share + Math.sin(share * Math.PI * 4) * 0.1 * (1 - share ** 4), pace: 1 },
}

// 0 where it opens, 1 on the glow, more once it has passed
export function coveredAt({ opens, meets, pace }: RingView, t: number): number {
  const share = (t - opens) / Math.max(1, meets - opens)
  const way = WAYS[pace]
  return share <= 0 ? 0 : share < 1 ? way.cover(share) : 1 + (share - 1) * way.pace
}

export interface Reach { glow: number; far: number }
export const radiusAt = (ring: RingView, t: number, { glow, far }: Reach) => Math.max(1, far + (glow - far) * coveredAt(ring, t))
