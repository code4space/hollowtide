import { hex } from '../kit/color.ts'
import { noise, random } from '../scenes/kit/chance.ts'
import { bayer, mix, pick, spread } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { BRASS, INK, NIGHT, PAPER, ROPE } from '../ui/kit.ts'

const GOLD = { i: hex('#5a2a0c'), a: hex('#fff6cf'), b: hex('#ffd45c'), c: hex('#f09a28') }
const STAR = ['..a..', 'aabbb', '.bbb.', '.bcb.', '.c.c.']

// Five stars in a row, cut to length by the page
export function stars(): Layer {
  const layer = new Layer(40, 5)
  for (let i = 0; i < 5; i++) layer.sprite(STAR, GOLD, i * 8 + 1, 0)
  return layer
}

export const MARK = { size: 17, frames: 6 }
const CURL: readonly Point[] = [[4.6, 11.8], [4.4, 8.6], [6, 5.6], [9, 4.6], [11.8, 6.4], [11.6, 9.4], [9.4, 10.6], [7.9, 9.2], [8.7, 7.8]]

// A curled wave in a roundel: dim while stirring, lit when ready
function roundel(layer: Layer, left: number, lit: boolean, frame: number) {
  const middle = 8
  const swell = lit ? Math.sin((frame / MARK.frames) * Math.PI * 2) * 0.5 + 0.5 : 0
  if (lit) for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2
    const long = i % 2 === Math.round(swell) ? 8 : 7
    layer.dot(left + middle + Math.cos(turn) * long, middle + Math.sin(turn) * long, hex(i % 2 ? '#ffcf73' : '#fff6cf'))
  }
  layer.ellipse(left + middle, middle, 6.6, 6.6, INK)
  layer.ellipse(left + middle, middle, 5.7, 5.7, (x, y) => (lit ? pick(BRASS.slice(2), 0.6 - (x - left - middle + y - middle) / 16) : pick(spread(4, '#4c5a7c', '#7d8eae', '#b8c6da'), 0.6 - (x - left - middle + y - middle) / 16)))
  layer.ellipse(left + middle, middle, 4.6, 4.6, lit ? mix(hex('#c8402c'), hex('#ff8a3c'), swell) : NIGHT[2]!)
  const path = curve(CURL.map(([x, y]) => [left + 8 + (x - 8) * 0.78, 8 + (y - 8) * 0.78] as const), 5)
  layer.line(path, lit ? mix(hex('#ffe9a8'), hex('#ffffff'), swell) : hex('#8fb0d8'))
}
export function marks(): Layer {
  const layer = new Layer(MARK.size * MARK.frames, MARK.size * 2)
  for (let frame = 0; frame < MARK.frames; frame++) {
    const row = new Layer(MARK.size, MARK.size)
    roundel(row, 0, true, frame)
    layer.stamp(row, frame * MARK.size, 0)
    const dim = new Layer(MARK.size, MARK.size)
    roundel(dim, 0, false, frame)
    layer.stamp(dim, frame * MARK.size, MARK.size)
  }
  return layer
}

export const KNOT = 22
// Tied, open with a loop, and only a pencil sketch
export function knots(): Layer {
  const sheet = new Layer(KNOT * 3, KNOT)
  const lay = (layer: Layer, points: readonly Point[], width = 3) => {
    const path = curve(points, 14)
    layer.line(path, ROPE[0]!, width + 2)
    path.forEach(([x, y], i) => {
      const reach = width / 2
      layer.fill(x - reach, y - reach, x + reach, y + reach, (px, py) => (Math.hypot(px - x, py - y) > reach ? undefined : pick(ROPE.slice(1), 0.78 - (px - x + py - y) / (width * 2.2) - (Math.floor(i / 2.6) % 2 ? 0.26 : 0))))
    })
  }
  const tied = new Layer(KNOT, KNOT)
  lay(tied, [[11, -2], [11, 5]])
  lay(tied, [[11, 17], [11, 24]])
  lay(tied, [[5, 8], [8, 15], [15, 14]], 4)
  lay(tied, [[17, 13], [15, 6], [7, 7]], 4)
  lay(tied, [[6, 14], [11, 11], [16, 8]], 4)
  sheet.stamp(tied, 0, 0)
  const loose = new Layer(KNOT, KNOT)
  lay(loose, [[11, -2], [11, 3], [17, 7], [16, 14], [8, 16], [5, 10], [9, 6], [12, 11], [11, 18], [11, 24]])
  sheet.stamp(loose, KNOT, 0)
  const pencil = new Layer(KNOT, KNOT)
  const lead = [hex('#7d6c57'), hex('#a08e74')] as const
  // Only the outline of a knot to come, with a little hatching
  pencil.fill(0, 0, KNOT, KNOT, (x, y) => {
    if (!tied.has(x, y)) return undefined
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => y + dy! >= 0 && y + dy! < KNOT && !tied.has(x + dx!, y + dy!))
    if (edge) return noise(x / 2.3, y / 2.3, 5) > 0.2 ? lead[0] : lead[1]
    return x > 10 && (x + y) % 4 === 0 ? lead[1] : undefined
  })
  sheet.stamp(pencil, KNOT * 2, 0)
  return sheet
}

export const STRANGER = 72
interface Shape { mass: readonly (readonly [number, number, number, number])[]; spikes: readonly (readonly Point[])[]; eyes: readonly [number, number] }
const SHAPES: readonly Shape[] = [
  // Something with a crest
  { mass: [[36, 46, 19, 16], [30, 30, 11, 11], [48, 54, 12, 9]], spikes: [[[24, 26], [16, 6], [30, 20]], [[32, 20], [36, 3], [40, 24]], [[52, 48], [68, 30], [60, 56]]], eyes: [25, 30] },
  // Something broad under a shell
  { mass: [[38, 42, 25, 20], [16, 48, 9, 8], [38, 56, 20, 8]], spikes: [[[22, 28], [26, 12], [34, 24]], [[36, 24], [44, 9], [50, 27]], [[52, 30], [64, 20], [62, 40]]], eyes: [12, 47] },
  // Something tall with wings
  { mass: [[36, 42, 11, 21], [36, 21, 9, 9]], spikes: [[[28, 30], [3, 12], [8, 48], [28, 52]], [[44, 30], [69, 12], [64, 48], [44, 52]], [[31, 15], [27, 3], [37, 13]], [[41, 15], [46, 4], [35, 13]]], eyes: [32, 21] },
]

// Ink spilled in the outline of nobody yet
export function strangers(): Layer {
  const sheet = new Layer(STRANGER * SHAPES.length, STRANGER)
  SHAPES.forEach(({ mass, spikes, eyes }, index) => {
    const solid = new Layer(STRANGER, STRANGER)
    for (const [x, y, rx, ry] of mass) solid.ellipse(x, y, rx, ry, INK)
    for (const spike of spikes) solid.poly(spike, INK)
    const layer = new Layer(STRANGER, STRANGER)
    const ink = spread(5, '#1a1638', '#2b2656', '#40397a')
    layer.fill(0, 0, STRANGER, STRANGER, (x, y) => {
      const [dx, dy] = [Math.round((noise(x / 5, y / 5, index + 3) - 0.5) * 7), Math.round((noise(x / 5, y / 5, index + 13) - 0.5) * 7)]
      if (!solid.has(x + dx, y + dy)) return undefined
      return pick(ink, 0.9 - y / STRANGER + (noise(x / 9, y / 9, index) - 0.5) * 0.7 + (bayer(x, y) - 0.5) * 0.22)
    })
    // The ink runs a little
    const next = random(`run-${index}`)
    for (let i = 0; i < 26; i++) {
      const turn = next() * Math.PI * 2
      const far = 24 + next() * 10
      layer.dot(36 + Math.cos(turn) * far, 40 + Math.sin(turn) * far * 0.8, ink[1]!)
    }
    for (const x of [eyes[0], eyes[0] + 8]) {
      layer.rect(x, eyes[1], 2, 3, hex('#ffe9a8'))
      layer.dot(x, eyes[1] - 1, hex('#8d7ab0'))
    }
    sheet.stamp(layer, index * STRANGER, 0)
  })
  return sheet
}

export const PAGE = { width: 74, height: 92 }
// A leaf torn from the Almanac, its picture window left empty
export function page(): Layer {
  const { width, height } = PAGE
  const layer = new Layer(width, height)
  layer.fill(0, 0, width, height, (x, y) => {
    const torn = 4 + noise(1, y / 3, 4) * 5 + noise(4, y / 1.3, 9) * 2
    const edge = Math.min(x - torn, width - 2 - x, y - 1, height - 2 - y)
    if (edge < 0) return undefined
    if (edge < 1) return PAPER[0]!
    return pick(PAPER.slice(2), 0.78 - y / height / 4 + (noise(x / 8, y / 8, 2) - 0.5) * 0.3)
  })
  const ink = mix(INK, PAPER[1]!, 0.25)
  layer.rect(17, 12, 48, 48, mix(PAPER[2]!, hex('#ffffff'), 0.1))
  for (const [x, y, w, h] of [[16, 11, 50, 1], [16, 60, 50, 1], [16, 11, 1, 50], [65, 11, 1, 50]] as const) layer.rect(x, y, w, h, ink)
  for (let i = 0; i < 4; i++) for (let x = 17; x < [62, 65, 58, 44][i]!; x++) if (noise(x / 2.2, i * 7, 3) > 0.32) layer.dot(x, 68 + i * 5, ink)
  return layer
}

export const BOOK = { width: 128, height: 64 }
// The Almanac lying open, one page gone
export function book(): Layer {
  const { width, height } = BOOK
  const layer = new Layer(width, height)
  const cover = spread(4, '#1c2f5e', '#2c4b8c', '#4a78c0')
  layer.poly([[3, 14], [62, 20], [66, 20], [125, 14], [127, 58], [66, 63], [62, 63], [1, 58]], (_x, y) => pick(cover, 0.8 - (y - 14) / 60))
  for (const side of [0, 1]) for (let leaf = 0; leaf < 3; leaf++) {
    const lift = 5 - leaf * 2
    layer.fill(0, 0, width, height, (x, y) => {
      const u = side ? (x - 64) / 56 : (63 - x) / 56
      if (u < 0 || u > 1) return undefined
      const top = 14 - Math.sin(Math.min(1, u * 1.2) * Math.PI) * 6 + (1 - u) * 5 - lift + 6
      const bottom = top + 42
      if (y < top || y > bottom) return undefined
      if (y > bottom - 1 || u > 0.985) return PAPER[1]!
      return pick(PAPER.slice(2), 0.92 - Math.max(0, 0.16 - u) * 3.4 - leaf * 0.12 + (noise(x / 9, y / 9, 6) - 0.5) * 0.16)
    })
  }
  const ink = mix(INK, PAPER[1]!, 0.35)
  for (let i = 0; i < 6; i++) for (let x = 14; x < 54 - (i === 5 ? 18 : 0); x++) if (noise(x / 2, i * 5, 8) > 0.3) layer.dot(x, 20 + i * 5 - Math.sin(((63 - x) / 56) * 3.4) * 4 + 3, ink)
  return layer
}
