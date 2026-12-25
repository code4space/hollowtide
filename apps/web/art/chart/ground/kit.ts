import { WORLD, type Point } from '../../../src/features/adventure/map/geometry.ts'
import type { RGB } from '../../kit/color.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { mix, pick, type Ramp } from '../../scenes/kit/color.ts'
import { Layer } from '../../scenes/kit/layer.ts'
import { veil } from '../kit.ts'
import type { Fields } from './field.ts'
import type { Isle } from './isles.ts'

export const { width: W, height: H } = WORLD
export const world = () => new Layer(W, H)
export const everywhere = (draw: (x: number, y: number) => void) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) draw(x, y) }

export interface Surf { tint: RGB; foam: RGB; wide?: number }
// Water gets lighter towards the shore and breaks in two lines
export function shallows(layer: Layer, out: Fields['out'], { tint, foam, wide = 15 }: Surf, inside: (x: number, y: number) => boolean = () => true) {
  everywhere((x, y) => {
    const away = out(x, y)
    if (away <= 0 || away > wide || !inside(x, y)) return
    const wavy = away + (noise(x / 6, y / 4, 15) - 0.5) * 3
    veil(layer, x, y, tint, wavy < wide * 0.34 ? 0.62 : wavy < wide * 0.66 ? 0.36 : 0.16)
    if (away < 1.7) veil(layer, x, y, foam, 0.85)
    else if (Math.abs(wavy - 5.5) < 0.62 && noise(x / 8, y / 5, 18) > 0.36) veil(layer, x, y, foam, 0.7)
    else if (Math.abs(wavy - 10.5) < 0.6 && noise(x / 9, y / 5, 28) > 0.55) veil(layer, x, y, foam, 0.36)
  })
}

export interface Soil { ramp: Ramp; cliff: Ramp; ink: RGB; high: number; rim?: RGB; bias?: number; flat?: number }
export function soil(layer: Layer, out: Fields['out'], { ramp, cliff, ink, high, rim, bias = 0.55, flat = 1 }: Soil) {
  const ground = world()
  everywhere((x, y) => {
    const away = out(x, y)
    if (away < 0) {
      const slope = out(x - 3, y - 3) - out(x + 3, y + 3)
      const patch = noise(x / 13, y / 9, 2) * 0.65 + noise(x / 5, y / 4, 3) * 0.35 - 0.5
      ground.set(x, y, away > -1.6 && rim && out(x - 1, y - 2) > 0 ? rim : pick(ramp, bias + slope * 0.02 + patch * 0.8 * flat))
      return
    }
    for (let up = 1; up <= high; up++) if (out(x, y - up) < 0) {
      ground.set(x, y, pick(cliff, 0.75 - (up / high) * 0.5 - (noise(x / 2.6, 3, 5) - 0.5) * 0.7))
      return
    }
  })
  ground.outline(ink)
  layer.stamp(ground)
}

export const trodden = (layer: Layer, { toTrail, toKnown }: Fields, { worn, edge, wide = 3.4 }: { worn: Ramp; edge: RGB; wide?: number }) => everywhere((x, y) => {
  if (!layer.has(x, y)) return
  const away = Math.min(toTrail(x, y), toKnown(x, y) - 8) + (noise(x / 4, y / 3, 44) - 0.5) * 2.4
  if (away < wide) layer.set(x, y, pick(worn, 0.5 + (noise(x / 3, y / 2, 45) - 0.5) * 0.9))
  else if (away < wide + 1 && noise(x / 2, y / 2, 46) > 0.42) layer.set(x, y, mix(layer.color(x, y), edge, 0.55))
})

export interface Growth { half: number; count: number; on: 'land' | 'water'; near?: number; from?: number; to?: number; draw: (layer: Layer, x: number, y: number, i: number) => void }
// Small things away from paths and places, back to front
export function grow(layer: Layer, seed: string, { out, toTrail, toSpot }: Fields, ink: RGB, growths: readonly Growth[]) {
  const next = random(seed)
  const taken: (Point & { half: number; draw: () => void })[] = []
  for (const { half, count, on, near = 13, from = 3, to = 40, draw } of growths) {
    for (let tries = 0, found = 0; tries < 1500 && found < count; tries++) {
      const [x, y] = [Math.round(8 + next() * (W - 16)), Math.round(18 + next() * (H - 24))]
      const [low, high] = [-half, half].map((dx) => out(x + dx, y)).concat(out(x, y)).sort((a, b) => a - b).filter((_, i) => i !== 1) as [number, number]
      if (on === 'land' ? high > -from : low < from || low > to) continue
      if (toTrail(x, y) < half + 3 || toSpot(x, y) < near + half || taken.some((other) => Math.hypot(other.x - x, (other.y - y) * 1.5) < other.half + half)) continue
      const i = found++
      taken.push({ x, y, half, draw: () => {
        const bit = world()
        draw(bit, x, y, i)
        bit.outline(ink)
        layer.stamp(bit)
      } })
    }
  }
  taken.sort((a, b) => a.y - b.y).forEach((thing) => {
    for (let dx = -thing.half; dx <= thing.half; dx++) for (const dy of [0, 1]) if (Math.abs(dx) + dy * 3 < thing.half + 1) veil(layer, thing.x + dx + 1, thing.y + dy + 1, ink, 0.3)
    thing.draw()
  })
}

export const along = (isle: Isle, gap: number, draw: (at: Point, turn: Point, i: number) => void) => isle.trails.forEach((path) => {
  for (let i = 0; i < path.length - 1; i += gap) {
    const [a, b] = [path[i]!, path[Math.min(path.length - 1, i + 2)]!]
    const size = Math.hypot(b.x - a.x, b.y - a.y) || 1
    draw(a, { x: (b.x - a.x) / size, y: (b.y - a.y) / size }, i)
  }
})
