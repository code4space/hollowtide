import type { Canvas } from '../../kit/png.ts'
import { BRASS, faded, INK, NIGHT, PAPER, sprite, tile, WOOD, type Paint } from '../kit.ts'

export const arrowGlyph = () => sprite(['...#...', '..###..', '.#####.', '...#...', '...#...', '...#...'], { '#': INK })

// Brass grip for sliders and levers
export const knob = () => sprite([
  ' ooooooo ',
  'ohhhhhllo',
  'ohlllllmo',
  'ohldldlmo',
  'ohldldlmo',
  'ohldldlmo',
  'ohldldlmo',
  'ohldldlmo',
  'ohlllllmo',
  'olmmmmmdo',
  'oddddddeo',
  'oeeeeeeeo',
  ' ooooooo ',
], { o: INK, h: BRASS[6]!, l: BRASS[5]!, m: BRASS[3]!, d: BRASS[2]!, e: BRASS[1]! })

const SIZE = 22
const CENTRE = (SIZE - 1) / 2

type Rim = readonly [bright: Paint, mid: Paint, dark: Paint]
const disc = (rim: Rim, core: (radius: number, y: number) => Paint): Canvas => tile(SIZE, SIZE, (x, y) => {
  const [dx, dy] = [x - CENTRE, y - CENTRE]
  const radius = Math.hypot(dx, dy)
  if (radius > 11) return null
  if (radius > 9.9) return INK
  if (radius > 7.6) return dy + dx * 0.6 < -4 ? rim[0] : dy + dx * 0.6 < 4 ? rim[1] : rim[2]
  if (radius > 6.8) return INK
  return core(radius, dy)
})

const enamel = (radius: number, dy: number): Paint => (radius > 5.8 && dy < -1 ? NIGHT[4]! : dy > 3 ? NIGHT[1]! : NIGHT[2]!)
export const medal = () => disc([BRASS[6]!, BRASS[4]!, BRASS[2]!], enamel)
export const medalWood = () => disc([WOOD[6]!, WOOD[4]!, WOOD[2]!], (radius, dy) => (radius > 5.8 && dy < -1 ? PAPER[2]! : PAPER[4]!))

const starReach = (angle: number) => {
  const turn = ((angle + Math.PI / 2) / (Math.PI * 2)) * 5
  const share = Math.abs(((turn % 1) + 1) % 1 - 0.5) * 2
  return 7.4 + share ** 1.15 * 4.2
}
export const medalStar = () => tile(SIZE, SIZE, (x, y) => {
  const [dx, dy] = [x - CENTRE, y - CENTRE - 0.6]
  const depth = starReach(Math.atan2(dy, dx)) - Math.hypot(dx, dy)
  if (depth < 0) return null
  if (depth < 1.2) return INK
  if (depth < 2.4) return dy + dx * 0.6 < 0 ? BRASS[6]! : BRASS[2]!
  return dy < -2 ? BRASS[5]! : BRASS[4]!
})

const MARKS = { o: INK, s: PAPER[2]!, w: PAPER[5]!, b: BRASS[4]!, h: BRASS[6]!, d: BRASS[2]! }
const RING = ['  oooooo  ', ' osssssso ', 'osswwwwwwo', 'oswwwwwwwo', 'oswwwwwwwo', 'oswwwwwwwo', 'oswwwwwwwo', 'oswwwwwwwo', ' owwwwwwo ', '  oooooo  ']
const PIP = ['', '', '   oooo', '  ohhbbo', '  ohbbdo', '  obbbdo', '  obbddo', '   oooo']
const TICK = ['', '       oo', '      ohbo', 'oo   ohbo', 'obo ohbo', 'obbohbo', ' obbbo', '  obo', '   o']
export const radio = (on: boolean) => sprite(PIP, on ? MARKS : {}, sprite(RING, MARKS))
export const checkbox = (on: boolean) => sprite(TICK, on ? MARKS : {}, sprite(['oooooooooo', 'osssssssso', ...Array.from({ length: 7 }, () => 'oswwwwwwwo'), 'oooooooooo'], MARKS))

// Soft pool of light under a treasure or a picture
export const halo = () => tile(64, 64, (x, y) => {
  const radius = Math.hypot(x - 31.5, y - 31.5) / 32
  const grid = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y % 4) * 4 + (x % 4)]! / 16
  return radius < 1 && 1 - radius > grid * 0.9 ? faded(BRASS[6]!, 0.35) : null
})
