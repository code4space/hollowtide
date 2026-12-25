import { WORLD, type Point } from '../../../src/features/adventure/map/geometry.ts'
import { noise } from '../../scenes/kit/chance.ts'
import type { Isle } from './isles.ts'

const { width: W, height: H } = WORLD
const FLAT = 1.25
export interface Reach { node: number; trail: number; rough?: number; grain?: number; extra?: readonly (readonly [number, number, number])[] }

type Field = (x: number, y: number) => number
const baked = (measure: Field): Field => {
  const values = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) values[y * W + x] = measure(x, y)
  return (x, y) => values[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))]!
}
const nearest = (points: readonly Point[]): Field => (x, y) => points.reduce((best, point) => Math.min(best, Math.hypot(point.x - x, (point.y - y) * FLAT)), Infinity)

export interface Fields { out: Field; toTrail: Field; toSpot: Field; toKnown: Field }
// Pixels to the coast, below 0 is land
export function fieldsOf({ spots, secret, trails }: Isle, { node, trail, rough = 8, grain = 16, extra = [] }: Reach): Fields {
  const toTrail = baked(nearest(trails.flatMap((path) => path.filter((_, i) => i % 2 === 0))))
  const toKnown = baked(nearest(spots))
  const toSpot = baked(nearest([...spots, ...secret]))
  const out = baked((x, y) => {
    const wild = (noise(x / grain, y / grain, 5) - 0.5) * 2 * rough + (noise(x / 5, y / 5, 6) - 0.5) * rough * 0.5
    const rest = extra.map(([ex, ey, r]) => Math.hypot(ex - x, (ey - y) * FLAT) - r)
    return Math.min(toTrail(x, y) - trail, toSpot(x, y) - node, ...rest) + wild
  })
  return { out, toTrail, toSpot, toKnown }
}

// Water that the open sea cannot reach
export function enclosed(out: Field) {
  const open = new Uint8Array(W * H)
  const queue: number[] = []
  const visit = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || open[y * W + x] || out(x, y) <= 0) return
    open[y * W + x] = 1
    queue.push(y * W + x)
  }
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) visit(x, y)
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) visit(x, y)
  while (queue.length) {
    const at = queue.pop()!
    const [x, y] = [at % W, Math.floor(at / W)]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) visit(x + dx, y + dy)
  }
  return (x: number, y: number) => out(x, y) > 0 && !open[y * W + x]
}
