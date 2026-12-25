import { hex, type RGB } from '../../kit/color.ts'
import { facets, noise } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { Layer } from '../kit/layer.ts'

const TILE = 48
const LIMIT = { low: 24, high: 64 }

interface Prop { name: string; draw: (layer: Layer, x: number, base: number) => void; outline?: boolean; shade?: number }
export interface MapArt {
  palette: Record<'sea' | 'foam' | 'sand' | 'ground' | 'path' | 'ink', string>
  sea: () => Layer
  ground: () => Layer
  props: Prop[]
}

// Repeats a mark across the seam
export function tiled(draw: (layer: Layer, left: number, top: number) => void, under: Layer) {
  const wide = new Layer(TILE * 3, TILE * 3)
  for (const left of [0, TILE, TILE * 2]) for (const top of [0, TILE, TILE * 2]) draw(wide, left, top)
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (wide.has(x + TILE, y + TILE)) under.set(x, y, wide.color(x + TILE, y + TILE))
  return under
}

// Soft seamless patches in a few close tones
export function patches(ramp: Ramp, seed: number, { grain = 12, flat = 1 } = {}) {
  const layer = new Layer(TILE, TILE)
  const period = TILE / grain
  layer.fill(0, 0, TILE - 1, TILE - 1, (x, y) => {
    const value = noise(x / grain, y / grain, seed, period) * 0.7 + noise((x * 2) / grain, (y * 2) / grain, seed + 5, period * 2) * 0.3
    return pick(ramp, 0.5 + (value - 0.5) * 1.3 * flat)
  })
  return layer
}

// Light net on shallow water, or cracks in hot crust
export function net(layer: Layer, seed: number, color: RGB, { cell = 16, width = 0.08, amount = 0.4, gap = 0 } = {}) {
  const cells = facets(cell, cell, seed, TILE / cell)
  layer.each((under, x, y) => (cells(x, y).edge < width && noise(x / 6, y / 6, seed, 8) >= gap ? mix(under, color, amount) : undefined))
  return layer
}

export const scatter = (seed: number, count: number) => Array.from({ length: count }, (_, i) => {
  const turn = (i * 0.618 + noise(seed, i, 3) * 0.08) % 1
  return [Math.round(turn * TILE), Math.round((((i + 0.5) / count + noise(i, seed, 9) * 0.1) % 1) * TILE), i] as const
})

export function renderProp({ name, draw, outline = true, shade = 0.3 }: Prop, ink: string): Layer {
  const rough = new Layer(160, 160)
  draw(rough, 80, 120)
  if (outline) rough.outline(hex(ink))
  const box = { left: 160, top: 160, right: 0, bottom: 0 }
  rough.each((_color, x, y) => {
    box.left = Math.min(box.left, x)
    box.right = Math.max(box.right, x)
    box.top = Math.min(box.top, y)
    box.bottom = Math.max(box.bottom, y)
    return undefined
  })
  // Even sizes, feet on the last row but two
  const fit = (size: number) => Math.max(LIMIT.low, Math.ceil((size + 2) / 2) * 2)
  const [width, height] = [fit(box.right - box.left + 1), fit(box.bottom - box.top + 2)]
  if (width > LIMIT.high || height > LIMIT.high) throw new Error(`${name} is too large: ${width} by ${height}`)
  const prop = new Layer(width, height)
  const [left, top] = [Math.floor((width - (box.right - box.left + 1)) / 2), height - 1 - (box.bottom - box.top + 1)]
  for (let y = box.top; y <= box.bottom; y++) for (let x = box.left; x <= box.right; x++) if (rough.has(x, y)) prop.set(left + x - box.left, top + y - box.top, rough.color(x, y))
  if (shade) {
    const [cx, cy, rx, ry] = [width / 2 + 1, height - 3, (box.right - box.left) * 0.42, 2.6]
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++)
      if (!prop.has(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) prop.set(x, y, hex(ink), Math.round(shade * 255))
  }
  return prop
}

