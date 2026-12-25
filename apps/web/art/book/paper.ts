import { hex, type RGB } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, mix } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { DEEP, faded, put, tile, type Paint } from '../ui/kit.ts'
import { INK, PAPER, SEPIA } from './inks.ts'

const LINE = hex('#b08f58')
const EDGE = hex('#7d5c36')
const GUTTER = hex('#5a3c2c')

export const PAGE_SLICE = { top: 6, outer: 8, bottom: 9, gutter: 26 }

// Many leaves at the outer edge, a dark valley at the gutter
export function page(side: 'left' | 'right' | 'single'): Canvas {
  const [width, height] = [PAGE_SLICE.outer + 32 + PAGE_SLICE.gutter, PAGE_SLICE.top + 32 + PAGE_SLICE.bottom]
  return tile(width, height, (px, y) => {
    const x = side === 'left' ? px : width - 1 - px
    const [low, high] = [height - 1 - y, y]
    // x runs from the outer edge to the gutter
    const leaf = Math.min(x, low, high + 5)
    if (leaf < 5) {
      if (x + low < 2 || (high < 2 && x < 2 - high)) return null
      if (leaf === 0) return EDGE
      return leaf % 2 ? mix(PAPER, hex('#eadcb8'), 0.6) : LINE
    }
    if (high === 0) return EDGE
    if (high === 1) return hex('#fffdf5')
    if (side === 'single') return null
    const deep = Math.max(0, x - (width - PAGE_SLICE.gutter - 1)) / PAGE_SLICE.gutter
    if (deep <= 0) return null
    const step = Math.floor(deep ** 2 * 7 + bayer(px, y) * 0.8)
    return step > 0 ? faded(GUTTER, Math.min(0.72, step * 0.1)) : null
  })
}

// A scrap somebody pinned to the page
export function slip(): Canvas {
  const [width, height] = [40, 34]
  const worn = (x: number) => (noise((x % 28) / 2, 3, 6) > 0.56 ? 1 : 0)
  return tile(width, height, (x, y) => {
    const inside = (px: number, py: number) => px >= 0 && px < width - 2 && py >= 0 && py < height - 3 - worn(px)
    if (inside(x, y)) {
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return SEPIA[3]!
      return x === 1 || y === 1 ? hex('#fffef8') : hex('#fffaea')
    }
    return inside(x - 2, y - 2) ? faded(hex('#4a3520'), 0.3) : null
  })
}

// Two leaves glued together by salt water
export function stuck(): Canvas {
  const [width, height] = [64, 60]
  const swell = (along: number, seed: number) => 3 + Math.round(noise((along % 32) / 5, 2, seed) * 4)
  return tile(width, height, (x, y) => {
    const depth = Math.min(x - swell(y, 1), width - 1 - x - swell(y, 4), y - swell(x, 6), height - 1 - y - swell(x, 9))
    if (depth < 0) return null
    if (depth === 0) return hex('#a98452')
    if (depth === 1) return hex('#fff6dd')
    if (depth < 4) return hex('#d9c394')
    const wave = noise((x % 32) / 7, (y % 32) / 5, 12)
    return wave > 0.62 ? hex('#e3d1a6') : wave < 0.3 ? hex('#ecdfbe') : hex('#e8d8b2')
  })
}

function spill(layer: Layer, x: number, y: number, r: number, seed: number, ink: RGB) {
  layer.fill(x - r * 1.6, y - r * 1.6, x + r * 1.6, y + r * 1.6, (px, py) => {
    const angle = Math.atan2(py - y, px - x)
    const reach = r * (0.72 + noise(Math.cos(angle) * 2 + 5, Math.sin(angle) * 2 + 5, seed) * 0.6)
    const far = Math.hypot(px - x, py - y)
    return far > reach ? undefined : far > reach - 1.4 ? INK : mix(ink, INK, noise(px / 4, py / 4, seed) > 0.55 ? 0.4 : 0)
  })
}

export function inkblot(): Canvas {
  const layer = new Layer(72, 48)
  const ink = hex('#3b3460')
  spill(layer, 30, 24, 15, 3, ink)
  spill(layer, 52, 15, 6, 8, ink)
  spill(layer, 58, 32, 4, 5, ink)
  for (const [x, y, r] of [[8, 12, 2], [12, 39, 2.4], [66, 22, 1.4], [44, 40, 1.6], [4, 28, 1]] as const) layer.ellipse(x, y, r, r, INK)
  layer.ellipse(25, 18, 3, 1.6, hex('#6d64a0'))
  layer.ellipse(50, 13, 1.4, 1, hex('#6d64a0'))
  return layer
}

// The corner is gone, and something looks out from the next leaf
export function torn(): Canvas {
  const size = 48
  const layer = new Layer(size, size)
  const rip = (x: number) => size - 1 - x * 0.9 + (noise(x / 3, 2, 4) - 0.5) * 9
  layer.fill(0, 0, size - 1, size - 1, (x, y) => {
    const deep = y - rip(x)
    if (deep < 0) return undefined
    if (deep < 1.4) return hex('#8a6a3a')
    if (deep < 5 + noise(x / 4, y / 4, 8) * 3) return hex('#fffdf5')
    if (deep < 8) return mix(DEEP, INK, 0.6)
    return mix(hex('#322a58'), DEEP, bayer(x, y) * 0.5 + (size - x) / size * 0.3)
  })
  for (const [x, y] of [[33, 33], [40, 32]] as const) {
    layer.ellipse(x, y, 2, 2, hex('#ffd35c'))
    layer.dot(x, y, DEEP)
  }
  return layer
}

// Ornament behind the first letter, over the colour of the chapter
export function initial(): Canvas {
  const size = 34
  const canvas = new Canvas(size, size)
  const light: Paint = faded(hex('#ffffff'), 0.34)
  const dark: Paint = faded(DEEP, 0.24)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [a, b] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)]
    const edge = Math.min(a, b)
    if (a + b < 2) continue
    if (edge === 0) put(canvas, x, y, INK)
    else if (edge === 1) put(canvas, x, y, x === 1 || y === 1 ? faded(hex('#ffffff'), 0.6) : faded(DEEP, 0.4))
    else if (edge === 3) put(canvas, x, y, light)
    else if (edge > 3) {
      const vine = Math.sin(a * 0.9) * 1.8 + b - 8
      const curl = Math.abs(Math.hypot(a - 8, b - 8) - 3.2) < 0.7
      if (curl || (Math.abs(vine) < 0.8 && a < 14 && a > 9)) put(canvas, x, y, light)
      else if (a + b < 13 && (x + y) % 2) put(canvas, x, y, dark)
    }
  }
  return canvas
}
