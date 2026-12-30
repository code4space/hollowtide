import type { CornerId } from '@hollowtide/contracts'

// Shape of the Cove. The painter and the game both read it.
export const COVE = { left: 0, right: 3060, horizon: 200, bottom: 470 }
export type Point = readonly [x: number, y: number]

export const CORNERS: Record<CornerId, readonly [left: number, right: number]> = {
  grove: [0, 800], shore: [800, 1724], cave: [1724, 2322], jetty: [2322, 3060],
}
export const cornerAt = (x: number) => (Object.keys(CORNERS) as CornerId[]).find((id) => x >= CORNERS[id][0] && x < CORNERS[id][1]) ?? 'shore'

const between = (points: readonly Point[], x: number) => {
  const next = points.findIndex(([at]) => at > x)
  if (next < 0) return points.at(-1)![1]
  if (next === 0) return points[0]![1]
  const [[ax, ay], [bx, by]] = [points[next - 1]!, points[next]!]
  const t = (x - ax) / (bx - ax)
  return ay + (by - ay) * t * t * (3 - 2 * t)
}

// Where feet may go: from the back line to the front line
const BACK: readonly Point[] = [[0, 306], [130, 288], [420, 280], [800, 284], [980, 290], [1240, 286], [1480, 294], [1724, 300], [2020, 304], [2290, 308], [2322, 324], [2830, 324], [2846, 302], [3060, 302]]
const FRONT: readonly Point[] = [[0, 424], [120, 440], [800, 444], [1500, 444], [1724, 438], [1960, 430], [2250, 428], [2322, 398], [2830, 398], [2846, 424], [3060, 424]]
export const SIDES: Point = [46, 3046]
export const backAt = (x: number) => between(BACK, x)
export const frontAt = (x: number) => between(FRONT, x)

// The line where sand meets sea
const TIDELINE: readonly Point[] = [[0, 262], [760, 262], [900, 270], [1060, 264], [1240, 256], [1420, 262], [1560, 270], [1680, 262], [1724, 254]]
export const tideAt = (x: number) => between(TIDELINE, x) + Math.sin(x / 37) * 2 + Math.sin(x / 13 + 1) * 1

export const LAND_ENDS = 2332
export const MUD = { x: 1560, y: 312, rx: 118, ry: 30 }
export const POOLS = {
  rock: { x: 1096, y: 400, rx: 44, ry: 15 },
  echo: { x: 2030, y: 394, rx: 70, ry: 17 },
} as const
export const inside = ({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }, px: number, py: number) => ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 < 1

export type Surface = 'sand' | 'mud' | 'grass' | 'stone' | 'wood' | 'water'
// Grass ends in a ragged line
const lawnEnd = (y: number) => 742 + Math.sin(y / 17) * 26 + Math.sin(y / 7) * 7
export const grassShare = (x: number, y: number) => Math.min(1, Math.max(0, (lawnEnd(y) - x) / 46))
export const CAVE_FLOOR = 1786

export function surfaceAt(x: number, y: number): Surface {
  if (inside(POOLS.rock, x, y) || inside(POOLS.echo, x, y)) return 'water'
  if (x >= LAND_ENDS) return 'wood'
  if (x >= CAVE_FLOOR) return 'stone'
  if (inside(MUD, x, y)) return 'mud'
  return grassShare(x, y) > 0.5 && !onPath(x, y) ? 'grass' : 'sand'
}

// The trodden way through the grove
const PATH: readonly Point[] = [[180, 372], [330, 392], [500, 372], [640, 380], [820, 372]]
export const onPath = (x: number, y: number, wide = 15) => x > 170 && Math.abs(y - between(PATH, x)) < wide + Math.sin(x / 11) * 3
