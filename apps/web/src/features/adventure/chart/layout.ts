import { sizeOf } from '../art'
import type { Point } from '../map/geometry'
import { lengthOf, stepsAlong } from '../path'
import type { DrawnSize } from '../useDrawnSize'

// Foot of an island inside its picture, see art/chart/isles.ts
export const ISLE_FOOT = { x: 56, y: 62 }
const ISLE = { left: 50, right: 50, top: 54, bottom: 48 }
const FRAME = 14
const WAVE = 50
// Free water around a foot: landmark above, name below
const ROOM = { side: 58, top: 56, bottom: 48 }
const MOORING = { x: -36, y: 24 }

// Shares of the free water, first island to last
const WIDE: readonly (readonly [number, number])[] = [[0, 1], [0.27, 0.1], [0.5, 0.94], [1, 1], [0.8, 0]]
const TALL: readonly (readonly [number, number])[] = [[0, 1], [1, 0.75], [0, 0.5], [1, 0.25], [0.08, 0]]

interface Box { left: number; top: number; right: number; bottom: number }
const FREE = ['rose', 'serpent', 'whale'] as const
type FreeThing = (typeof FREE)[number]
export interface ChartPlan { tall: boolean; islands: Point[]; moorings: Point[]; things: Partial<Record<FreeThing, Point>> }

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const around = ({ x, y }: Point): Box => ({ left: x - ISLE.left, right: x + ISLE.right, top: y - ISLE.top, bottom: y + ISLE.bottom })

// Rose and beasts settle where the water is empty, or stay away
function settle(islands: Point[], water: Box) {
  const taken = islands.map(around)
  const things: ChartPlan['things'] = {}
  for (const name of FREE) {
    const [width, height] = sizeOf(name)
    let best: { spot: Box; score: number } | null = null
    for (let top = water.top; top + height <= water.bottom; top += 4) for (let left = water.left; left + width <= water.right; left += 4) {
      const spot = { left, top, right: left + width, bottom: top + height }
      if (taken.some((other) => overlaps(spot, other))) continue
      const score = Math.min(...taken.map((other) => Math.hypot(left + width / 2 - (other.left + other.right) / 2, top + height / 2 - (other.top + other.bottom) / 2)))
      if (!best || score > best.score) best = { spot, score }
    }
    if (!best) continue
    taken.push(best.spot)
    things[name] = { x: best.spot.left, y: best.spot.top }
  }
  return things
}

export function planChart(count: number, { width, height }: DrawnSize): ChartPlan {
  const tall = width < height * 1.15
  const [left, right, bottom] = [FRAME + ROOM.side, width - FRAME - ROOM.side, height - FRAME - ROOM.bottom]
  // Low sheets let landmarks stand in the wave
  const top = tall ? FRAME + WAVE + ROOM.top : Math.min(FRAME + WAVE + ROOM.top, Math.max(FRAME + ISLE_FOOT.y, bottom - 92))
  const shares = tall ? TALL : WIDE
  const islands = Array.from({ length: count }, (_, i): Point => {
    const [x, y] = shares[i] ?? [i % 2, 1 - i / Math.max(1, count - 1)]
    return { x: Math.round(left + (right - left) * x), y: Math.round(top + (bottom - top) * y) }
  })
  const water = { left: FRAME + 4, right: width - FRAME - 4, top: FRAME + WAVE + 6, bottom: height - FRAME - 6 }
  return { tall, islands, moorings: islands.map(({ x, y }) => ({ x: x + MOORING.x, y: y + MOORING.y })), things: settle(islands, water) }
}

const LEG_STEPS = 40
// Below one island, round to the next
export function legBetween(from: Point, to: Point): Point[] {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  const swing = Math.min(40, Math.hypot(dx, dy) * 0.28)
  const bend = { x: (from.x + to.x) / 2 + (dy < 0 ? swing : -swing) * 0.7, y: (from.y + to.y) / 2 + swing * 0.8 }
  return Array.from({ length: LEG_STEPS + 1 }, (_, i) => {
    const t = i / LEG_STEPS
    const mix = (a: number, b: number, c: number) => a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t
    return { x: mix(from.x, bend.x, to.x), y: mix(from.y, bend.y, to.y) }
  })
}

// Every leg on the way, in either direction
export function voyage(moorings: readonly Point[], from: number, to: number): Point[] {
  const step = from < to ? 1 : -1
  const path: Point[] = [moorings[from]!]
  for (let i = from; i !== to; i += step) {
    const leg = step > 0 ? legBetween(moorings[i]!, moorings[i + 1]!) : legBetween(moorings[i - 1]!, moorings[i]!).reverse()
    path.push(...leg.slice(1))
  }
  return path
}

const DOT_GAP = 7
const onName = (dot: Point, foot: Point) => Math.abs(dot.x - foot.x) < 46 && dot.y > foot.y + 22 && dot.y < foot.y + 48
// The course breaks off at names, as on real charts
export const courseDots = (leg: Point[], islands: readonly Point[] = []) =>
  stepsAlong(leg, DOT_GAP, lengthOf(leg) > 60 ? { from: 18, to: 14 } : { from: 6, to: 4 }).filter((dot) => !islands.some((foot) => onName(dot, foot)))
