import { hex, type RGB } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { pick, spread } from '../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../scenes/kit/layer.ts'
import { CORAL, GOLD, INK, paint, type Pieces, SEPIA, veil, VELLUM, WASH } from './kit.ts'

const TURN = Math.PI * 2
const LINES = { width: 1200, height: 800 }
// Thirty-two bearings from one point, wide enough for any table
const rhumbs = () => paint(LINES.width, LINES.height, (layer) => {
  const [cx, cy] = [LINES.width / 2, LINES.height / 2]
  for (let i = 0; i < 32; i++) {
    const [cos, sin] = [Math.cos((i / 32) * TURN), Math.sin((i / 32) * TURN)]
    const reach = Math.min(cx / Math.abs(cos || 1e-6), cy / Math.abs(sin || 1e-6))
    const ink = i % 8 === 0 ? CORAL[2]! : i % 4 === 0 ? WASH[2]! : SEPIA
    const share = i % 8 === 0 ? 86 : i % 4 === 0 ? 74 : i % 2 === 0 ? 58 : 34
    for (let step = 30; step < reach; step++) if (i % 2 === 0 || step % 6 < 3) layer.set(Math.round(cx + cos * step), Math.round(cy + sin * step), ink, share)
  }
})

const petal = (layer: Layer, cx: number, cy: number, angle: number, long: number, wide: number, light: RGB, dark: RGB) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const tip: Point = [cx + cos * long, cy + sin * long]
  for (const [side, ink] of [[1, dark], [-1, light]] as const) {
    const waist: Point = [cx + Math.cos(angle + side * 0.62) * wide, cy + Math.sin(angle + side * 0.62) * wide]
    layer.poly([[cx, cy], waist, tip], ink)
    layer.line([waist, tip], INK)
    layer.line([[cx, cy], waist], INK)
  }
  layer.line([[cx, cy], tip], INK)
}
const rose = () => paint(65, 73, (layer) => {
  const [cx, cy] = [32, 40]
  layer.ellipse(cx, cy, 24, 24, (x, y) => (Math.abs(Math.hypot(x - cx, y - cy) - 23.4) < 0.6 ? INK : Math.hypot(x - cx, y - cy) > 19.6 ? VELLUM[5]! : undefined))
  layer.ellipse(cx, cy, 20, 20, (x, y) => (Math.abs(Math.hypot(x - cx, y - cy) - 19.2) < 0.55 ? INK : undefined))
  for (let i = 0; i < 32; i++) if (i % 4) layer.dot(cx + Math.cos((i / 32) * TURN) * 21.4, cy + Math.sin((i / 32) * TURN) * 21.4, INK)
  for (let i = 0; i < 8; i++) petal(layer, cx, cy, (i / 8 + 1 / 16) * TURN, 17, 4, WASH[3]!, WASH[1]!)
  for (let i = 0; i < 4; i++) petal(layer, cx, cy, (i / 4 + 1 / 8) * TURN, 23, 6, GOLD[4]!, GOLD[1]!)
  for (let i = 0; i < 4; i++) petal(layer, cx, cy, (i / 4) * TURN, i === 3 ? 29 : 27, 8, VELLUM[5]!, CORAL[1]!)
  layer.ellipse(cx, cy, 3.4, 3.4, INK)
  layer.ellipse(cx, cy, 2.4, 2.4, GOLD[3]!)
  layer.dot(cx - 1, cy - 1, GOLD[4]!)
  // North carries a small crest of water
  layer.sprite(['...i...', '..iwi..', '.iwWi..', 'iwWi...', 'iwWiiii', 'iwWWwwi', '.iiiii.'], { i: INK, w: WASH[3]!, W: WASH[1]! }, cx - 3, 1)
})

// Old humps in the open sea, drawn by somebody who heard about them
const serpent = () => paint(92, 40, (layer) => {
  const back = spread(5, '#2c3a52', '#4d7a80', '#93b9a2', '#dbe3bf')
  const hump = (left: number, right: number, tall: number, fat: number) => {
    const spine = curve([[left, 33], [left + (right - left) * 0.22, 33 - tall * 0.8], [(left + right) / 2, 33 - tall], [right - (right - left) * 0.22, 33 - tall * 0.8], [right, 33]], 10)
    layer.line(spine, INK, fat + 2)
    layer.line(spine, back[1]!, fat)
    layer.line(spine.map(([x, y]): Point => [x - 0.6, y - fat * 0.22]), back[2]!, fat * 0.5)
    layer.line(spine.map(([x, y]): Point => [x, y - fat * 0.38]), back[3]!, 1)
    spine.forEach(([x, y], i) => { if (i % 6 === 3) layer.sprite(['.i.', 'iri', 'iri'], { i: INK, r: CORAL[1]! }, x - 1, y - fat / 2 - 2) })
  }
  hump(70, 86, 9, 4)
  hump(44, 68, 15, 6.4)
  hump(18, 46, 21, 8)
  const neck = curve([[21, 33], [14, 25], [10, 15], [12, 8]], 10)
  layer.line(neck, INK, (t) => 9 - t * 1.6)
  layer.line(neck, back[1]!, (t) => 7 - t * 1.6)
  layer.line(neck.map(([x, y]): Point => [x - 1.4, y]), back[3]!, 2)
  layer.ellipse(9, 9, 8, 5.4, INK)
  layer.ellipse(9, 9, 7, 4.4, back[2]!)
  layer.ellipse(8, 7.6, 5, 2.2, back[3]!)
  layer.line([[2, 11], [10, 12]], INK)
  layer.ellipse(9, 7, 1.7, 1.7, VELLUM[5]!)
  layer.dot(8, 7, INK)
  layer.line([[14, 5], [19, 1]], INK, 2)
  layer.line([[12, 4], [15, 0]], INK, 2)
  waterline(layer, 33, [[0, 34], [40, 74], [66, 91]])
})
function waterline(layer: Layer, y: number, spans: readonly (readonly [number, number])[]) {
  for (let x = 0; x < layer.width; x++) for (let py = y; py < layer.height; py++) layer.set(x, py, [0, 0, 0], 0)
  spans.forEach(([from, to]) => {
    for (let x = from; x <= to; x++) {
      const rise = Math.round(Math.sin(x / 2.6))
      veil(layer, x, y + 1 + rise, WASH[1]!, 0.85)
      if (x % 7 < 4 && x > from + 3 && x < to - 3) veil(layer, x, y + 4 + rise, WASH[2]!, 0.6)
    }
  })
}

const whale = () => paint(60, 46, (layer) => {
  const skin = spread(5, '#3b4668', '#6f87a4', '#b3c3bd', '#f0edd2')
  const body = curve([[4, 31], [6, 21], [17, 14], [32, 15], [43, 22], [50, 23], [48, 32], [34, 38], [14, 38], [4, 31]], 9)
  layer.poly(body, (x, y) => pick(skin, 0.86 - (y - 14) / 30 + (y > 30 && x < 30 ? 0.5 : 0) + (noise(x / 4, y / 3, 3) - 0.5) * 0.18))
  for (let i = 0; i < 6; i++) layer.line([[7 + i * 4, 37], [9 + i * 4, 32]], skin[0]!)
  layer.line(body, INK)
  layer.poly([[47, 24], [58, 12], [56, 20], [59, 22], [49, 29]], skin[1]!)
  layer.line([[47, 24], [58, 12], [56, 20], [59, 23], [49, 30]], INK)
  layer.poly([[20, 32], [28, 42], [31, 33]], skin[0]!)
  layer.line([[20, 32], [28, 42], [31, 33]], INK)
  layer.ellipse(12, 26, 1.6, 1.8, INK)
  layer.dot(12, 25, VELLUM[5]!)
  layer.line(curve([[4, 30], [10, 32], [16, 30]], 5), INK)
  for (const side of [-1, 1]) layer.line(curve([[19, 13], [19 + side * 2, 6], [19 + side * 7, 3], [19 + side * 9, 7]], 8), WASH[1]!, 1.4)
  for (const [x, y] of [[9, 10], [29, 10], [19, 1], [13, 2], [26, 1]] as const) layer.dot(x, y, WASH[2]!)
})

const flagFrame = (layer: Layer, left: number, frame: number) => {
  layer.rect(left + 2, 2, 1, 20, INK)
  layer.dot(left + 2, 1, GOLD[3]!)
  layer.ellipse(left + 2.4, 21.6, 2.4, 1.2, INK)
  for (let x = 0; x < 12; x++) {
    const sway = Math.round(Math.sin((x / 12) * TURN - (frame / 4) * TURN) * (x / 12) * 1.8)
    const tall = 9 - Math.round(x * 0.24)
    for (let y = 0; y < tall; y++) {
      const slope = Math.cos((x / 12) * TURN - (frame / 4) * TURN)
      layer.dot(left + 3 + x, 3 + Math.round(x * 0.12) + y + sway, y === 0 || y === tall - 1 || x === 11 ? INK : slope > 0.35 ? CORAL[2]! : slope < -0.5 ? CORAL[0]! : CORAL[1]!)
    }
  }
}
const flag = () => paint(18 * 4, 24, (layer) => { for (let frame = 0; frame < 4; frame++) flagFrame(layer, frame * 18, frame) })

const EMBOSSED: Record<string, readonly string[]> = {
  bell: ['...x...', '..xxx..', '.xxxxx.', '.xxxxx.', '.xxxxx.', 'xxxxxxx', '...x...'],
  wick: ['...x...', '..xx...', '..xxx..', '.xx.xx.', '.x...x.', '.xx.xx.', '..xxx..'],
  glass: ['...x...', '..x.x..', '.x...x.', 'x..x..x', '.x...x.', '..x.x..', '...x...'],
  feather: ['.....xx', '...xxxx', '..xxxx.', '.xxxxx.', '.xxxx..', '.xxx...', 'x......'],
  drop: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.'],
}
// Wax, pressed with the keepsake of the island
const seal = (mark: string) => () => paint(23, 23, (layer) => {
  const edge = (angle: number) => 9.4 + noise(Math.cos(angle) * 2 + 9, Math.sin(angle) * 2 + 9, mark.length * 7) * 2.4
  const at = (x: number, y: number) => Math.hypot(x - 11, y - 11) - edge(Math.atan2(y - 11, x - 11))
  layer.fill(0, 0, 22, 22, (x, y) => {
    const out = at(x, y)
    if (out > 0) return undefined
    if (out > -1.05) return hex('#54121f')
    const reach = Math.hypot(x - 11, y - 11)
    if (reach > 6.4 && reach < 7.5) return x + y < 22 ? hex('#7d1c29') : hex('#e2664f')
    return pick(CORAL, 0.44 - (x + y - 22) * 0.022)
  })
  EMBOSSED[mark]!.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === 'x') layer.dot(8 + x, 8 + y, hex('#f7b48f')) }))
  EMBOSSED[mark]!.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === 'x' && EMBOSSED[mark]![y + 1]?.[x + 1] !== 'x') layer.dot(9 + x, 9 + y, hex('#7d1c29')) }))
})

// The chosen place, ringed in red chalk, drawn in four strokes
const RING = { width: 104, height: 46, frames: 4 }
const ring = () => paint(RING.width * RING.frames, RING.height, (layer) => {
  for (let frame = 0; frame < RING.frames; frame++) {
    const end = ((frame + 1) / RING.frames) * 1.09
    for (let i = 0; i < 420 * end; i++) {
      const t = i / 420
      const angle = -2.2 + t * TURN
      const [rx, ry] = [47 + Math.sin(t * 9) * 1.1 + t * 1.6, 18 + Math.cos(t * 7) * 0.9 + t * 1.6]
      const [x, y] = [RING.width / 2 + Math.cos(angle) * rx, RING.height / 2 + Math.sin(angle) * ry]
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]] as const) if (noise(x / 1.4 + dx, y / 1.4 + dy, 33) > 0.24) {
        const [px, py] = [Math.round(x) + dx, Math.round(y) + dy]
        if (px >= 0 && px < RING.width) layer.set(frame * RING.width + px, py, noise(px / 3, py / 3, 9) > 0.62 ? CORAL[2]! : CORAL[1]!, 235)
      }
    }
  }
})

const mist = (seed: number, width: number) => () => paint(width, 26, (layer) => layer.fill(0, 0, width - 1, 25, (x, y) => {
  const body = 1 - ((x - width / 2) / (width / 2)) ** 2 - ((y - 14) / 12) ** 2
  const torn = noise(x / 13, y / 4, seed) * 0.8 + noise(x / 5, y / 2, seed + 3) * 0.3
  const thick = body * 0.95 + torn - 0.72
  if (thick <= 0) return undefined
  const step = Math.min(3, Math.floor(thick * 5))
  layer.set(x, y, [VELLUM[3]!, VELLUM[4]!, VELLUM[5]!, hex('#fffaf0')][step]!, [105, 160, 205, 235][step])
  return undefined
}))

const glint = () => paint(9 * 4, 9, (layer) => [0, 1, 4, 2].forEach((reach, frame) => {
  const [cx, cy] = [frame * 9 + 4, 4]
  for (let i = -reach; i <= reach; i++) for (const [x, y] of [[cx + i, cy], [cx, cy + i]] as const) layer.set(x, y, hex('#fffbe6'), Math.abs(i) > 2 ? 150 : 255)
}))

export const MARKS: Pieces = {
  rhumbs, rose, serpent, whale, flag, ring, glint, 'mist-a': mist(3, 76), 'mist-b': mist(8, 58),
  ...Object.fromEntries(Object.keys(EMBOSSED).map((mark) => [`seal-${mark}`, seal(mark)])),
}
