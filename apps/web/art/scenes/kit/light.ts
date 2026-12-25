import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { bayer, mix, type Ramp } from './color.ts'
import { noise } from './chance.ts'
import type { Layer } from './layer.ts'

interface Glow { strength?: number; rings?: number; flat?: number; soft?: boolean }

// Lamp light in clean rings, dithered only over sky or water
export function glow(layer: Layer, cx: number, cy: number, radius: number, color: RGB, { strength = 0.6, rings = 5, flat = 1, soft = false }: Glow = {}) {
  layer.fill(cx - radius, cy - radius * flat, cx + radius, cy + radius * flat, (x, y) => {
    if (!layer.has(x, y)) return undefined
    const reach = 1 - Math.hypot(x - cx, (y - cy) / flat) / radius
    if (reach <= 0) return undefined
    const step = Math.floor(reach * rings + (soft ? bayer(x, y) : 0.5)) / rings
    const under = layer.color(x, y)
    const power = (step * step * 0.88 + step * 0.12) * strength
    return under.map((c, i) => Math.min(255, Math.round((255 - ((255 - c) * (255 - color[i]! * power)) / 255) / 4) * 4)) as RGB
  })
}

// Distance. Water takes it dithered.
export const haze = (color: RGB, amount: number | ((x: number, y: number) => number), soft = false) => (layer: Layer) =>
  layer.each((under, x, y) => mix(under, color, (typeof amount === 'number' ? amount : amount(x, y)) + (soft ? (bayer(x, y) - 0.5) * 0.08 : 0)))

interface Mirror { deep: Ramp; seed: number; amount?: number; wobble?: number; inside?: (x: number, y: number) => boolean }

// Still water: the scene above, upside down, broken by thin ripples
export function mirror(layer: Layer, line: number, bottom: number, { deep, seed, amount = 0.4, wobble = 1, inside }: Mirror) {
  const above = new Uint8Array(layer.data)
  const read = (x: number, y: number): RGB => {
    const i = (clamp(y, 0, line - 1) * layer.width + clamp(x, 0, layer.width - 1)) * 4
    return [above[i]!, above[i + 1]!, above[i + 2]!]
  }
  layer.fill(0, line, layer.width - 1, bottom, (x, y) => {
    if (inside && !inside(x, y)) return undefined
    const near = (y - line) / (bottom - line + 1)
    const swell = noise(x / (14 + 40 * near), y / (1 + near), seed) - 0.5
    const shift = Math.round(swell * wobble * (1 + near * 6))
    const seen = read(x + shift, Math.round(line - 1 - (y - line) * 1.02 + shift * 0.5))
    const tone = deep[clamp(Math.floor(near * deep.length + (bayer(x, y) - 0.5) * 0.9), 0, deep.length - 1)]!
    return mix(seen, tone, amount + near * 0.18)
  })
}

// Bright dashes, short far away and long up close
export function glints(layer: Layer, line: number, bottom: number, color: RGB, { seed, share = 0.1, amount = 0.5, inside }: { seed: number; share?: number; amount?: number; inside?: (x: number, y: number) => boolean }) {
  layer.fill(0, line, layer.width - 1, bottom, (x, y) => {
    if (inside && !inside(x, y)) return undefined
    const near = (y - line) / (bottom - line + 1)
    if (noise(x / (4 + 16 * near), y * 1.7, seed) < 1 - share || noise(x / 60, y / 9, seed + 3) < 0.45) return undefined
    return mix(layer.color(x, y), color, amount)
  })
}
