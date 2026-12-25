import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { decode } from './decode.ts'
import { INK } from './inks.ts'

const FRAME = 96
const LEAD = [hex('#2f2944'), hex('#6f6680'), hex('#b3a898'), hex('#e6d9bb'), hex('#fbf4e0')] as const

const brightness = ([r, g, b]: readonly number[]) => (r! * 0.3 + g! * 0.59 + b! * 0.11) / 255

// A drawing after a short meeting: outline, hatching, bare paper
export function pencil(sheet: string): Canvas {
  const source = decode(sheet)
  const drawing = new Layer(FRAME, FRAME)
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < FRAME && y < FRAME && source.get(x, y)[3] > 100
  const value = (x: number, y: number) => (solid(x, y) ? brightness(source.get(x, y)) : 1)
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    if (!solid(x, y)) continue
    const rim = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)
    const tone = value(x, y)
    const step = Math.max(Math.abs(tone - value(x + 1, y)), Math.abs(tone - value(x, y + 1)))
    if (rim) drawing.dot(x, y, noise(x / 5, y / 5, 4) > 0.24 ? LEAD[0] : LEAD[1])
    else if (step > 0.27) drawing.dot(x, y, LEAD[tone < 0.4 ? 0 : 1])
    else if (tone < 0.2) drawing.dot(x, y, (x + y) % 3 ? LEAD[1] : LEAD[0])
    else if (tone < 0.38) drawing.dot(x, y, (x + y) % 3 === 0 ? LEAD[1] : LEAD[2])
    else if (tone < 0.56) drawing.dot(x, y, (x + y) % 4 === 0 ? LEAD[2] : LEAD[3])
    else drawing.dot(x, y, tone > 0.8 ? LEAD[4] : LEAD[3])
  }
  return drawing
}

type Blob = readonly [x: number, y: number, rx: number, ry: number]
// Small, middle and great, two of each. They hint, they do not tell
const SHAPES: readonly (readonly Blob[])[] = [
  [[48, 76, 16, 15], [44, 58, 11, 10], [37, 48, 3, 8], [51, 47, 3, 8], [64, 74, 7, 4]],
  [[48, 78, 18, 12], [40, 62, 10, 9], [58, 60, 7, 10], [66, 80, 6, 4]],
  [[50, 70, 21, 20], [40, 46, 13, 12], [31, 34, 4, 9], [48, 32, 4, 9], [72, 66, 11, 6], [38, 88, 6, 5], [62, 88, 6, 5]],
  [[48, 68, 17, 23], [48, 40, 12, 11], [28, 58, 9, 14], [68, 58, 9, 14], [48, 28, 4, 7]],
  [[50, 64, 29, 25], [34, 34, 15, 13], [22, 20, 5, 11], [44, 17, 5, 11], [80, 54, 11, 8], [32, 88, 8, 5], [66, 88, 8, 5]],
  [[48, 60, 24, 31], [48, 26, 15, 13], [17, 50, 12, 20], [79, 50, 12, 20], [38, 11, 3, 7], [58, 11, 3, 7]],
]

export function blots(): Canvas {
  const sheet = new Layer(FRAME * SHAPES.length, FRAME)
  SHAPES.forEach((blobs, n) => {
    const reach = (x: number, y: number) => Math.max(...blobs.map(([bx, by, rx, ry]) => 1 - Math.hypot((x - bx) / rx, (y - by) / ry))) + (noise(x / 5, y / 5, n + 2) - 0.5) * 0.34
    for (let y = 0; y < FRAME - 2; y++) for (let x = 0; x < FRAME; x++) {
      const deep = reach(x, y)
      if (deep <= 0) continue
      const wet = noise(x / 9, y / 7, n + 20)
      sheet.dot(n * FRAME + x, y, deep < 0.09 ? INK : wet > 0.66 ? hex('#6d668e') : wet > 0.52 ? hex('#4b4470') : hex('#363056'))
    }
    // Drops that ran on
    for (let i = 0; i < 7; i++) {
      const [x, y, r] = [10 + noise(i * 3, 1, n) * 76, 30 + noise(i * 3, 5, n) * 60, 0.6 + noise(i, 9, n) * 1.6]
      sheet.ellipse(n * FRAME + x, y, r, r, INK)
    }
  })
  return sheet
}

// Whoever holds the book, for comparing heights. 88 rows are 1.7 metres
export function drifter(): Canvas {
  const layer = new Layer(48, 90)
  const [coat, dark, skin] = [hex('#6b5f86'), hex('#3a3258'), hex('#b8a4a0')]
  layer.poly([[17, 58], [31, 58], [31, 86], [25, 86], [24, 66], [22, 86], [16, 86]], dark)
  layer.poly([[13, 86], [23, 86], [23, 90], [12, 90]], dark)
  layer.poly([[25, 86], [33, 86], [36, 90], [25, 90]], dark)
  layer.poly([[15, 27], [33, 27], [37, 66], [28, 69], [20, 69], [11, 66]], coat)
  layer.poly([[15, 28], [19, 28], [13, 54], [8, 52]], coat)
  layer.poly([[33, 28], [29, 28], [35, 54], [40, 52]], coat)
  layer.line([[24, 32], [24, 68]], dark)
  layer.line([[19, 32], [14, 54]], dark)
  layer.line([[29, 32], [34, 54]], dark)
  layer.rect(8, 53, 5, 5, skin)
  layer.rect(35, 53, 5, 5, skin)
  layer.ellipse(24, 14, 8.6, 9.6, skin)
  layer.poly([[13, 14], [15, 4], [24, 1], [33, 4], [35, 15], [32, 10], [24, 8], [17, 11], [16, 20]], dark)
  layer.poly([[14, 23], [34, 23], [36, 29], [24, 32], [12, 29]], hex('#8d5a66'))
  layer.poly([[30, 28], [36, 30], [38, 44], [33, 43]], hex('#8d5a66'))
  layer.outline(hex('#221c3a'))
  return layer
}
