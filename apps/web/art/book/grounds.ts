import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { HEIGHT, WIDTH, type Painting } from '../diorama/kit.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, mix } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import type { Chapter } from './inks.ts'

export const TALL = 104
// Feet stand 14 rows above the lower edge
const TOP = 196 + 14 - TALL
const WASH = hex('#fbf2dc')

// Four sheets of paper for four sizes of family
export const VIEWS = {
  line: { left: 36, wide: 248 },
  pair: { left: 2, wide: 200 },
  one: { left: 172, wide: 140 },
  small: { left: 118, wide: 84 },
} as const

export async function whole(place: Chapter): Promise<Layer> {
  const { painting } = (await import(`../diorama/places/${place}.ts`)) as { painting: Painting }
  const all = new Layer(WIDTH, HEIGHT)
  for (const plane of ['back', 'mid', 'ground'] as const) {
    const layer = new Layer(WIDTH, HEIGHT)
    painting[plane]?.(layer)
    all.stamp(layer)
  }
  return all
}

// The same place in watercolour, running out into the paper
export function ground(scenery: Layer, { left, wide }: { left: number; wide: number }, seed: number): Canvas {
  const sheet = new Layer(wide, TALL)
  const deepAt = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, wide - 1 - x) / 26, y < TALL / 2 ? y / 34 : (TALL - 1 - y) / 13]
    return Math.min(1, dx, dy, dx * 0.6 + dy * 0.6) + (noise(x / 11, y / 7, seed) - 0.5) * 0.5 + (noise(x / 3, y / 3, seed + 3) - 0.5) * 0.16 - 0.22
  }
  for (let y = 0; y < TALL; y++) for (let x = 0; x < wide; x++) {
    const deep = deepAt(x, y)
    if (deep <= 0) continue
    // Pigment gathers where the water stopped
    const edge = deep < 0.07 ? 0.34 : 0
    const thin = Math.round((1 - Math.min(1, deep * 1.7)) * 4 + (bayer(x, y) - 0.5) * 0.9) / 4
    const pale = Math.min(0.92, Math.max(0.2, 0.36 + (1 - y / TALL) * 0.2 + thin * 0.46 - edge))
    sheet.dot(x, y, mix(scenery.color(x + left, y + TOP), WASH, pale))
  }
  return sheet
}
