import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { fbm, noise, spot } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import type { Layer, Point } from '../kit/layer.ts'
import { piece, type Piece } from '../title/sheet.ts'
import { BRASS, FLAME, INK, MOON, ROCK, SLATE, STONE, WOOD } from './palette.ts'

const { hypot, sqrt, abs, floor, sin, cos, PI, max } = Math

const metal = (light: number) => (x: number, y: number): RGB => pick(BRASS, clamp(light + (bayer(x, y) - 0.5) * 0.1))
// A round thing of metal, lit from the upper left
const knob = (layer: Layer, cx: number, cy: number, r: number, base = 0.5) => layer.ellipse(cx, cy, r, r, (x, y) => pick(BRASS, clamp(base - ((x - cx) * 0.4 + (y - cy) * 0.7) / r * 0.34)))

// ---- What stands on the floor ----

const LAMP = { wide: 22, high: 58 }
// The one warm light up here. Somebody still fills it
const lamp = piece('lamp', LAMP.wide, LAMP.high, [11, 56], (layer) => {
  layer.ellipse(11, 54, 8, 2.6, metal(0.26))
  layer.ellipse(11, 52.6, 5, 1.8, metal(0.46))
  layer.fill(10, 24, 11, 52, (x) => pick(BRASS, x === 10 ? 0.62 : 0.26))
  for (const y of [30, 40]) layer.fill(9, y, 12, y + 1, metal(0.5))
  // The cage, and the flame in it
  layer.fill(5, 21, 16, 23, metal(0.4))
  layer.fill(6, 8, 15, 20, (x, y) => pick(FLAME, clamp(1.05 - hypot((x - 10.5) / 6, (y - 15) / 8))))
  for (const x of [5, 10, 16]) layer.fill(x, 8, x, 20, metal(x === 5 ? 0.5 : 0.2))
  layer.poly([[4, 8], [17, 8], [13, 3], [8, 3]], (x, y) => pick(BRASS, 0.7 - (x - 4) * 0.03 - (y - 3) * 0.03))
  layer.fill(9, 1, 12, 2, metal(0.6))
  layer.ellipse(10.5, 0.5, 2, 1.2, metal(0.4))
  layer.outline(INK)
}, { flame: [[0, -41]] })

const stool = piece('stool', 22, 20, [11, 18], (layer) => {
  for (const [from, to] of [[6, 3], [11, 11], [16, 19]] as const) layer.line([[from, 6], [to, 18]], pick(WOOD, 0.24), 2)
  layer.ellipse(11, 6, 8.5, 3.4, pick(WOOD, 0.22))
  layer.ellipse(11, 4.6, 8.5, 3.2, (x, y) => pick(WOOD, 0.62 - (x - 4) * 0.02 + (y % 2 ? 0.06 : 0)))
  layer.outline(INK)
})

// All of them face the piece of sky without a star
const seat = piece('seat', 34, 22, [17, 19], (layer) => {
  const ink = (light: number) => (x: number, y: number) => pick(STONE, clamp(light + (fbm(x / 5, y / 4, 6) - 0.5) * 0.3 - (x - 4) * 0.006))
  layer.poly([[5, 2], [28, 1], [30, 13], [4, 14]], ink(0.42))
  layer.poly([[2, 12], [32, 11], [33, 17], [1, 18]], ink(0.3))
  layer.fill(2, 12, 32, 12, ink(0.66))
  layer.fill(5, 2, 27, 2, ink(0.7))
  // Somebody always sits on this end
  layer.fill(8, 13, 15, 13, ink(0.86))
  layer.outline(INK)
})

const BOWL = { rx: 27, high: 15 }
// As large as a bath, and licked clean
const bowl = piece('bowl', 60, 34, [30, 25], (layer) => {
  const [cx, top] = [30, 10]
  layer.fill(0, top, 59, 33, (x, y) => {
    const u = (x - cx) / BOWL.rx
    const down = (y - top) / BOWL.high
    if (abs(u) > sqrt(max(0, 1 - down * down * 0.62)) || y > top + BOWL.high + 5 * sqrt(max(0, 1 - u * u * 1.6))) return undefined
    return pick(BRASS, clamp(0.44 - u * 0.24 - down * 0.24 + (abs(down - 0.42) < 0.07 ? 0.24 : 0) + (bayer(x, y) - 0.5) * 0.08))
  })
  layer.ellipse(cx, top, BOWL.rx + 1.5, 7.4, (x) => pick(BRASS, 0.86 - (x - 4) * 0.009))
  layer.ellipse(cx, top + 0.6, BOWL.rx - 1.5, 5.8, (x, y) => pick(SLATE, clamp(0.05 + (y - top) * 0.04 + (x - cx) * 0.003)))
  layer.outline(INK)
})

// Star charts, a small globe, and a cup that has gone cold
const desk = piece('desk', 52, 48, [26, 44], (layer) => {
  for (const x of [6, 43]) layer.line([[x, 24], [x + (x < 20 ? -2 : 2), 44]], pick(WOOD, 0.2), 3)
  layer.line([[8, 36], [44, 36]], pick(WOOD, 0.14), 2)
  layer.poly([[4, 19], [48, 19], [51, 25], [1, 25]], (x, y) => pick(WOOD, 0.56 - (x - 2) * 0.004 + (y % 3 ? 0 : 0.08)))
  layer.fill(1, 26, 51, 28, (x) => pick(WOOD, 0.28 - x * 0.002))
  layer.poly([[8, 20], [26, 20], [24, 24], [5, 24]], (x, y) => ((x * 3 + y * 5) % 11 === 0 ? pick(SLATE, 0.4) : pick(STONE, 0.94)))
  layer.poly([[26, 24], [33, 24], [36, 33], [27, 32]], (_, y) => pick(STONE, 0.9 - (y - 24) * 0.03))
  knob(layer, 38, 10, 6.4, 0.42)
  layer.ellipse(38, 10, 5, 5, (x, y) => (noise(x / 3, y / 3, 4) > 0.5 ? pick(SLATE, 0.8 - (x - 33) * 0.05) : pick(SLATE, 0.5 - (x - 33) * 0.03)))
  layer.line([[33, 3], [31, 10], [36, 17]], pick(BRASS, 0.76))
  layer.fill(37, 16, 39, 19, metal(0.4))
  layer.fill(16, 14, 19, 19, (x) => pick(STONE, 0.8 - (x - 16) * 0.12))
  layer.outline(INK)
})

// As long as a street, hung up by the door
const lead = piece('lead', 18, 34, [9, 2], (layer) => {
  const red: RGB[] = [[86, 26, 44], [148, 46, 56], [206, 84, 74]]
  for (let turn = 0; turn < 6; turn++) for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * PI * 2
    layer.dot(9 + cos(angle) * (3 + turn * 0.7), 15 + turn * 0.4 + sin(angle) * (8 + turn), red[(turn + (angle > PI ? 1 : 0)) % 3]!)
  }
  layer.fill(8, 1, 10, 5, metal(0.6))
  layer.outline(INK)
})

// ---- Pieces of the dome that lie outside, close to the eye ----

function shard(name: string, corners: readonly Point[], rib: readonly [Point, Point], salt: number): Piece {
  const [wide, high] = [Math.max(...corners.map(([x]) => x)) + 3, Math.max(...corners.map(([, y]) => y)) + 2]
  return piece(name, wide, high, [wide / 2, high], (layer) => {
    layer.poly(corners, (x, y) => {
      const course = floor(y / 8)
      const isJoint = y % 8 < 1 || (x + course * 9 + salt) % 18 < 1
      return pick(ROCK, clamp(0.1 + (fbm(x / 12, y / 9, salt) - 0.5) * 0.24 - (isJoint ? 0.1 : 0) + spot(floor((x + course * 9 + salt) / 18), course, salt) * 0.1))
    })
    layer.line(rib, (x, y) => (layer.has(x, y) ? pick(BRASS, 0.2 + (y % 9 < 2 ? 0.12 : 0)) : undefined), 5)
    layer.rim(mix(ROCK[5]!, MOON, 0.3), INK, 0.62)
  })
}
const shards = [
  shard('shard-a', [[0, 78], [2, 44], [10, 36], [13, 14], [24, 4], [33, 11], [42, 9], [52, 27], [66, 34], [70, 54], [84, 62], [88, 78]], [[20, 6], [46, 78]], 3),
  shard('shard-b', [[0, 46], [6, 22], [18, 18], [24, 5], [37, 9], [44, 22], [58, 26], [62, 46]], [[26, 6], [16, 46]], 8),
]

export const THINGS = [lamp, stool, seat, bowl, desk, lead, ...shards]
