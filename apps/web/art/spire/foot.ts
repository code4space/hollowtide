import { hex } from '../kit/color.ts'
import { boat, post, rope } from '../scenes/kit/built.ts'
import { noise, random, spot } from '../scenes/kit/chance.ts'
import { dither, mix, pick, spread, tones } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { glow } from '../scenes/kit/light.ts'
import { rock } from '../scenes/kit/nature.ts'
import { CLOTHS, LEAF, ROPE, SHELL, WOOD } from './palette.ts'
import { TOWER } from './shell.ts'
import { SIDE, WIDTH } from './sky.ts'
import { village } from './village.ts'

const [HEIGHT, WATER] = [112, 15]
export const DEEP = spread(9, '#3f9fb4', '#2a7f9c', '#1d5f82', '#164566', '#10304e', '#0c203c')
const LEFT = (WIDTH - TOWER) / 2
const down = (y: number) => (y - WATER) / (HEIGHT - WATER)

const kelp = (layer: Layer, x: number, base: number, tall: number, lean: number) => {
  const stem = curve([[x, base], [x + lean, base - tall * 0.4], [x - lean, base - tall * 0.75], [x + lean * 0.6, base - tall]], 6)
  layer.line(stem, LEAF[1]!)
  stem.forEach(([px, py], i) => { if (i % 3 === 1) layer.rect(px + (i % 2 ? 1 : -2), py, 2, 1, LEAF[i % 2 ? 3 : 2]!) })
}
const fish = (layer: Layer, x: number, y: number, flip: boolean, body: string, back: string) =>
  layer.sprite(['b..bbb.', 'bbbaaea', 'b..aaa.'], { a: hex(body), b: hex(back), e: hex('#0c203c') }, x, y, flip)

// The part of the Spire that drowned
function base(layer: Layer) {
  const stone = SHELL.wet
  const flare = (y: number) => LEFT - 3 - Math.min(9, y * 0.62)
  layer.fill(0, 0, WIDTH - 1, HEIGHT - 1, (x, y) => {
    const edge = flare(y)
    if (x < edge || x > WIDTH - 1 - edge) return undefined
    const row = Math.floor(y / 6)
    const seam = y % 6 === 5 || (x + (row % 2) * 9) % 18 === 0
    const across = (x - edge) / (WIDTH - 2 * edge)
    return pick(stone, 0.86 - across * 0.5 - (seam ? 0.16 : y % 6 === 0 ? -0.08 : 0) + (spot(Math.floor((x + (row % 2) * 9) / 18), row, 4) - 0.5) * 0.18 - (y > WATER - 5 ? 0.12 : 0))
  })
  // Weed fringe, thick in the joints
  layer.fill(0, 0, WIDTH - 1, WATER + 4, (x, y) => {
    const reach = 3 + noise(x / 9, 2, 9) * 9 * noise(x / 2.2, 4, 7)
    if (!layer.has(x, y) || y < WATER - reach) return undefined
    return LEAF[y < WATER - reach + 1.5 ? 3 : (x * 3 + y) % 5 < 2 ? 1 : 2]
  })
  // Windows nobody has opened in forty years
  for (const [x, top, lit] of [[74, 27, false], [108, 27, true], [142, 27, false], [170, 27, false], [91, 68, false], [125, 68, false], [156, 68, true]] as const) {
    layer.fill(SIDE + x - 6, top, SIDE + x + 6, top + 21, (px, y) => {
      const off = Math.abs(px - SIDE - x)
      if (y < top + 6 && Math.hypot(off, y - top - 6) > 6.3) return undefined
      return off > 4 || y < top + 2 || y > top + 19 ? stone[y < top + 5 ? 5 : 4]! : hex(lit ? '#e8d88a' : '#0c203c')
    })
    layer.rect(SIDE + x, top + 1, 1, 20, stone[1]!)
    layer.rect(SIDE + x - 4, top + 11, 9, 1, stone[1]!)
  }
}

function landing(layer: Layer) {
  // A jetty out to Perrin's lamp
  layer.rect(SIDE + 196, 3, 132, 3, (x, y) => WOOD[y === 3 ? 5 : x % 7 === 0 ? 0 : 3]!)
  for (const x of [200, 226, 254, 282, 310, 325]) {
    post(layer, SIDE + x, -1, WATER + 1, WOOD, 3)
    layer.rect(SIDE + x, WATER, 3, 12, mix(WOOD[1]!, DEEP[1]!, 0.6))
  }
  const dinghy = new Layer(WIDTH, HEIGHT)
  boat(dinghy, { x: SIDE + 20, y: WATER + 3, length: 34, hull: CLOTHS.red, trim: CLOTHS.sand[4]!, inside: WOOD[1]!, stripe: CLOTHS.sand[3]! })
  boat(dinghy, { x: SIDE + 352, y: WATER + 3, length: 40, hull: CLOTHS.blue, trim: CLOTHS.sand[4]!, inside: WOOD[1]!, stripe: CLOTHS.red[3]! })
  dinghy.each((color, _x, y) => (y >= WATER ? mix(color, DEEP[1]!, 0.7) : undefined))
  layer.stamp(dinghy)
  rope(layer, [SIDE + 37, 7], [SIDE + 45, 4], 3, ROPE[1]!)
  rope(layer, [SIDE + 328, 2], [SIDE + 334, 8], 2, ROPE[1]!)
}

export function foot() {
  const layer = new Layer(WIDTH, HEIGHT)
  base(layer)
  layer.each((color, _x, y) => (y >= WATER ? mix(color, DEEP[Math.min(8, Math.floor(down(y) * 9))]!, 0.5 + down(y) * 0.44) : undefined))
  for (let y = WATER; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if (!layer.has(x, y)) {
    const ray = noise((x + y * 0.6) / 17, 1, 12) > 0.6 ? 0.09 * (1 - (y - WATER) / 70) : 0
    layer.set(x, y, dither(DEEP, down(y) - ray, x, y, 0.5))
  }
  layer.stamp(village(WIDTH, HEIGHT, WATER))
  for (const [x, y, radius] of [[108, 38, 22], [156, 79, 24]] as const) glow(layer, SIDE + x, y, radius, hex('#d8c060'), { strength: 0.42 })

  const beds = new Layer(WIDTH, HEIGHT)
  const bed = spread(6, '#0b1b34', '#12294a', '#1a3b5e', '#275676')
  const shore = (points: readonly Point[], seed: number) => rock(beds, points.map(([x, y]): Point => [SIDE + x, y]), bed, { seed, grain: 6 })
  shore([[-300, HEIGHT], [-300, 84], [-262, 92], [-200, 100], [-130, 96], [-70, 102], [-20, 82], [4, 74], [22, 86], [38, 98], [50, HEIGHT]], 3)
  shore([[192, HEIGHT], [204, 96], [220, 86], [236, 76], [262, 90], [320, 100], [400, 97], [452, 90], [540, 80], [540, HEIGHT]], 8)
  layer.stamp(beds)
  for (const [x, foot, tall, lean] of [[2, 78, 40, 4], [10, 80, 28, -2], [26, 90, 36, 3], [226, 86, 44, -4], [218, 92, 30, 2], [240, 80, 32, 3], [-60, 102, 46, 4], [-228, 98, 40, -4], [-262, 94, 52, 4], [300, 98, 34, 3], [430, 94, 50, -4], [446, 92, 36, 3], [-140, 98, 24, 3], [372, 98, 26, -2]] as const) kelp(layer, SIDE + x, foot, tall, lean)
  const school = [[24, 34, false], [16, 40, false], [31, 42, false], [206, 36, true], [214, 31, true], [-120, 40, true], [-110, 46, true], [-128, 48, true], [-200, 60, false], [286, 52, false], [296, 58, false], [390, 34, true], [402, 40, true]] as const
  for (const [x, y, flip] of school) fish(layer, SIDE + x, y, flip, '#e88a6a', '#b85a62')
  const next = random('air')
  for (let i = 0; i < 90; i++) layer.dot(Math.floor(next() * WIDTH), WATER + 5 + Math.floor(next() * 74), hex('#8fd3d8'))

  landing(layer)
  // Tide line
  for (let x = 0; x < WIDTH; x++) {
    layer.dot(x, WATER, noise(x / 6, 3, 2) > 0.35 ? hex('#dff5ea') : hex('#8fd3d8'))
    if (noise(x / 9, 5, 6) > 0.5) layer.dot(x, WATER + 2, hex('#6cbcc8'))
  }
  return layer
}

// Loose swell, slides sideways
export function swell() {
  const layer = new Layer(48, 6)
  const inks = tones('#eafaf0', '#9fdcdc')
  for (let x = 0; x < 48; x++) {
    const y = 2 + Math.round(Math.sin((x / 48) * Math.PI * 4) * 1.2)
    layer.dot(x, y, inks[(x % 24) < 9 ? 0 : 1]!)
    for (let deep = y + 1; deep < 6; deep++) layer.set(x, deep, hex('#4fb0c4'), deep - y < 2 ? 150 : 80)
  }
  return layer
}
