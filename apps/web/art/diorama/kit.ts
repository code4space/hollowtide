import type { RGB } from '../kit/color.ts'
import { clamp } from '../kit/math.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, type Ramp } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'

export const WIDTH = 320
export const HEIGHT = 240
// Where the driftkin stands
export const FOOT: Point = [160, 196]

export const PLANES = ['back', 'mid', 'ground', 'front', 'light'] as const
export type Plane = (typeof PLANES)[number]
export type Painting = Partial<Record<Plane, (layer: Layer) => void>>

type Inside = (x: number, y: number) => boolean

// One depth painted apart, so haze and rims stay in it
export function plane(base: Layer, draw: (layer: Layer) => void, ...finish: ((layer: Layer) => void)[]) {
  const layer = new Layer(base.width, base.height)
  draw(layer)
  for (const change of finish) change(layer)
  base.stamp(layer)
}

const stepped = (value: number, steps: number) => Math.round(value * steps) / steps

interface Pool { x?: number; y?: number; rx: number; ry: number; amount?: number; steps?: number; seed?: number; ragged?: number }
// Light that lies on the floor in clean steps
export function shine(layer: Layer, color: RGB, { x = FOOT[0], y = FOOT[1], rx, ry, amount = 0.5, steps = 4, seed = 1, ragged = 0.3 }: Pool) {
  layer.fill(x - rx * 1.4, y - ry * 1.4, x + rx * 1.4, y + ry * 1.4, (px, py) => {
    if (!layer.has(px, py)) return undefined
    const reach = 1 - Math.hypot((px - x) / rx, (py - y) / ry) + (noise(px / 13, py / 5, seed) - 0.5) * ragged
    return reach > 0 ? mix(layer.color(px, py), color, stepped(Math.min(1, reach * 1.5), steps) * amount) : undefined
  })
}

// Dusk gathers at the sides and towards the viewer
export const gather = (color: RGB, { sides = 0.5, foot = 0.4, from = 70, steps = 7, seed = 5 } = {}) => (layer: Layer) =>
  layer.each((under, x, y) => {
    const side = Math.max(0, Math.abs(x - WIDTH / 2) - from) / (WIDTH / 2 - from)
    const low = Math.max(0, y - 205) / 35
    const amount = clamp(side ** 1.3 * sides + low * foot + (noise(x / 12, y / 6, seed) - 0.5) * 0.1)
    return amount > 0.03 ? mix(under, color, stepped(amount, steps)) : undefined
  })

interface Still { x: number; y: number; rx: number; ry: number; water: Ramp; rim: Ramp; seed: number; sheen?: RGB }
export const inStill = ({ x, y, rx, ry, seed }: Still, px: number, py: number) =>
  ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 + (noise(px / 11, py / 5, seed) - 0.5) * 0.5 < 1

// A pool seen from above: far lip lit, near lip dark, sky inside
export function still(layer: Layer, pool: Still) {
  const { x, y, rx, ry, water, rim, seed, sheen } = pool
  const wet: Inside = (px, py) => inStill(pool, px, py)
  layer.fill(x - rx * 1.5, y - ry * 1.6, x + rx * 1.5, y + ry * 1.6, (px, py) => {
    if (!wet(px, py)) {
      if (wet(px, py - 1) || wet(px, py - 2)) return rim[rim.length - 1]!
      if (wet(px - 1, py) || wet(px + 1, py)) return pick(rim, 0.7)
      return wet(px, py + 1) ? rim[1]! : undefined
    }
    if (!wet(px, py - 2)) return rim[0]!
    const deep = (py - y) / ry / 2 + 0.5
    if (sheen && noise(px / 9 + 3, py * 0.9, seed + 4) > 0.72) return sheen
    return dither(water, clamp(0.95 - deep * 0.85 + (noise(px / 15, py / 3, seed + 2) - 0.5) * 0.5), px, py)
  })
}

// Added on top of the scene, so black is nothing
export function ray(layer: Layer, from: Point, to: Point, spread: readonly [number, number], color: RGB, { power = 0.2, steps = 3, seed = 3 } = {}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const long = dx * dx + dy * dy
  layer.fill(0, Math.min(from[1], to[1]), layer.width - 1, Math.max(from[1], to[1]), (x, y) => {
    const t = ((x - from[0]) * dx + (y - from[1]) * dy) / long
    if (t < 0 || t > 1) return undefined
    const across = Math.abs((x - from[0]) * dy - (y - from[1]) * dx) / Math.sqrt(long) / (spread[0] + (spread[1] - spread[0]) * t)
    if (across > 1) return undefined
    const streaks = 0.75 + noise(across * 3 * Math.sign((x - from[0]) * dy - (y - from[1]) * dx) + 9, 1, seed) * 0.5
    const value = Math.min(1, (1 - across) * 3) * Math.min(1, (1 - t) * 1.8) * streaks
    return glowing(layer, x, y, color, value, steps, power, 0.3)
  })
}

export function halo(layer: Layer, x: number, y: number, radius: number, color: RGB, { power = 0.6, flat = 1, steps = 5 } = {}) {
  layer.fill(x - radius, y - radius * flat, x + radius, y + radius * flat, (px, py) => {
    const reach = 1 - Math.hypot(px - x, (py - y) / flat) / radius
    return reach > 0 ? glowing(layer, px, py, color, reach ** 1.7, steps, power) : undefined
  })
}

function glowing(layer: Layer, x: number, y: number, color: RGB, value: number, steps: number, power: number, soft = 0.92): RGB | undefined {
  const step = (Math.floor(value * steps + (bayer(x, y) - 0.5) * soft + 0.5) / steps) * power
  const under = layer.has(x, y) ? layer.color(x, y) : [0, 0, 0]
  const sum = color.map((c, i) => Math.min(255, Math.round((under[i]! + c * step) / 6) * 6)) as RGB
  return sum.some((c) => c > 0) ? sum : undefined
}

// The one wave that has stood on the horizon for forty years
export function heldWave(layer: Layer, left: number, line: number, size: number, water: Ramp, foam: RGB, tone = 0.5) {
  const at = ([x, y]: Point): Point => [left + (x - 158) * size, line + (y - 161) * size]
  const face = curve([[158, 161], [206, 157], [240, 146], [264, 128], [274, 109], [267, 97], [252, 99], [240, 111]], 12).map(at)
  const back = curve([[496, 161], [446, 143], [412, 116], [376, 86], [334, 65], [286, 65], [252, 84], [240, 111]], 12).map(at)
  layer.poly([...face, ...[...back].reverse()], (x, y) => {
    const [u, v] = [(x - left) / size + 158, (y - line) / size + 161]
    const hollow = Math.max(0, 1 - Math.hypot((u - 284) * 0.8, v - 122) / 38)
    return dither(water, tone + (161 - v) / 260 - hollow * 0.42 + (noise((u + v) / 16, (u - v) / 60, 4) - 0.5) * 0.3, x, y)
  })
  layer.line(back.slice(34), foam, (t) => 1.6 + t * 9 * size)
}

// Blades bending one way, dark at the root
export function blades(layer: Layer, x: number, base: number, { count, tall, wide, ramp, seed, lean = 0, thick = 1.4 }: { count: number; tall: number; wide: number; ramp: Ramp; seed: number; lean?: number; thick?: number }) {
  const all = Array.from({ length: count }, (_, i) => ({ i, high: tall * (0.45 + noise(i * 3.7, 1, seed) * 0.6) })).sort((a, b) => b.high - a.high)
  for (const { i, high } of all) {
    const root = x + ((i + 0.5) / count - 0.5) * wide
    const way = ((i + 0.5) / count - 0.5) * 0.9 + (noise(i * 2.3, 4, seed) - 0.5) * 0.7
    const tone = 0.22 + noise(i * 1.9, 7, seed) * 0.5
    for (let s = 0; s <= high; s++) {
      const t = s / high
      const w = thick * (1.2 - t)
      const px = root + (way * high * 0.42 + lean) * t * t
      for (let d = 0; d < Math.max(1, Math.round(w)); d++) layer.dot(px + d, base - s, pick(ramp, tone + t * 0.4 - 0.12 - d * 0.1))
    }
  }
}
