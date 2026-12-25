import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, mix } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { SEPIA } from './inks.ts'

const WIDTH = 140
const HEIGHT = 96
// The five camps, contents/trail.ts knows them too
export const CAMPS: readonly Point[] = [[20, 70], [44, 32], [70, 62], [96, 28], [121, 54]]
const ROUTE = curve([[4, 86], ...CAMPS, [135, 40]], 26)

const LAND = hex('#ecdcae')
const SEA = hex('#cfdccb')

export function trail(walked: boolean): Canvas {
  const layer = new Layer(WIDTH, HEIGHT)
  if (walked) {
    steps(layer, hex('#b8362a'), 2)
    return layer
  }
  const shore = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, WIDTH - 1 - x) / 22, Math.min(y, HEIGHT - 1 - y) / 17]
    return Math.min(1, dx, dy) + (noise(x / 15, y / 11, 4) - 0.5) * 0.9 - 0.34
  }
  layer.fill(0, 0, WIDTH - 1, HEIGHT - 1, (x, y) => {
    const [edge, deep] = [Math.min(x, y, WIDTH - 1 - x, HEIGHT - 1 - y), shore(x, y)]
    if (edge === 0 || edge === 2) return SEPIA[1]!
    if (edge === 1) return (x + y) % 12 < 6 ? SEPIA[0]! : hex('#f4e6c0')
    if (deep > 0 && deep < 0.045) return SEPIA[0]!
    if (deep > 0) return noise(x / 9, y / 7, 12) > 0.6 ? mix(LAND, SEPIA[4]!, 0.5) : LAND
    // Three waves off every coast
    if ([0.12, 0.24].some((far) => Math.abs(deep + far) < 0.022)) return hex('#8faea4')
    return bayer(x, y) < 0.1 ? hex('#bfd0c0') : SEA
  })
  for (const [x, y] of [[54, 78], [62, 82], [85, 50], [31, 54], [106, 72], [114, 77]] as const) hill(layer, x, y)
  for (const [x, y] of [[32, 82], [38, 85], [57, 44], [61, 40], [84, 78], [90, 81], [108, 44], [48, 62]] as const) tree(layer, x, y)
  for (const [x, y] of [[12, 14], [126, 84], [72, 8]] as const) layer.sprite(['.s..s.', 's.ss.s'], { s: hex('#6f938c') }, x, y)
  rose(layer, 123, 18)
  steps(layer, SEPIA[1]!, 1)
  return layer
}

function steps(layer: Layer, ink: ReturnType<typeof hex>, wide: number) {
  let gone = 0
  ROUTE.forEach(([x, y], i) => {
    const last = ROUTE[i - 1]
    if (last) gone += Math.hypot(x - last[0], y - last[1])
    if (gone % 6 < 3.2) layer.rect(Math.round(x) - (wide > 1 ? 1 : 0), Math.round(y) - (wide > 1 ? 1 : 0), wide, wide, ink)
  })
}

function hill(layer: Layer, x: number, y: number) {
  layer.poly([[x - 7, y], [x, y - 9], [x + 7, y]], (px, py) => (px > x + (py - y + 9) * 0.1 ? SEPIA[3]! : hex('#f6ead0')))
  layer.line([[x - 7, y], [x, y - 9], [x + 7, y]], SEPIA[0]!)
  layer.line([[x + 1, y - 6], [x + 3, y - 2]], SEPIA[1]!)
}

function tree(layer: Layer, x: number, y: number) {
  layer.poly([[x - 3, y], [x, y - 7], [x + 3, y]], hex('#8ba36a'))
  layer.line([[x - 3, y], [x, y - 7], [x + 3, y], [x - 3, y]], hex('#4a5a34'))
  layer.dot(x, y + 1, SEPIA[0]!)
}

function rose(layer: Layer, x: number, y: number) {
  layer.ellipse(x, y, 9, 9, SEPIA[1]!)
  layer.ellipse(x, y, 8, 8, hex('#f4e6c0'))
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
    layer.poly([[x + dx * 8, y + dy * 8], [x + dy * 2, y - dx * 2], [x - dy * 2, y + dx * 2]], dy === -1 ? hex('#b8362a') : SEPIA[1]!)
  }
}
