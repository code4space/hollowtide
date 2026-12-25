import { place, type Point } from './geometry'

export interface Span { from: number; to: number }
// Landmarks rise above the foot, names hang below
const ROOM = { side: 30, ferry: 58, above: 50, below: 26 }

export function islandSpan(nodes: readonly Point[], withFerry = false): { x: Span; y: Span } {
  const feet = nodes.map(place)
  const [xs, ys] = [feet.map(({ x }) => x), feet.map(({ y }) => y)]
  return {
    x: { from: Math.min(...xs) - (withFerry ? ROOM.ferry : ROOM.side), to: Math.max(...xs) + ROOM.side },
    y: { from: Math.min(...ys) - ROOM.above, to: Math.max(...ys) + ROOM.below },
  }
}

// Rests on the whole island, follows only when it is too large
export function centreOn(focus: number, { from, to }: Span, free: number): number {
  if (to - from <= free) return (from + to) / 2
  return Math.min(to - free / 2, Math.max(from + free / 2, focus))
}
