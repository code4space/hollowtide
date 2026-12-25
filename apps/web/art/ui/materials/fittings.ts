import { hex } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { BRASS, DEEP, faded, frame, INK, NIGHT, PAPER, ROPE, sprite, type Paint, type Spot } from '../kit.ts'

const WHITE = PAPER[5]!
const CORAL = hex('#b8362a')
export const SMALL_SLICE = { top: 4, right: 4, bottom: 4, left: 4 }
export const CAP_SLICE = { top: 3, right: 5, bottom: 3, left: 5 }
const small = (paint: (spot: Spot) => Paint | null, cut = 1, shadow = 0): Canvas =>
  frame({ width: 24, height: 24 + shadow, cuts: [cut, cut, cut, cut], shadow }, paint)

// A well, pressed into any surface
const well = (rim: Paint, lip: Paint) => small(({ depth, side }) => {
  if (depth === 0) return side === 'top' || side === 'left' ? rim : lip
  if (depth === 1) return INK
  if (depth === 2) return faded(DEEP, side === 'top' ? 0.42 : side === 'left' ? 0.24 : 0.06)
  return depth === 3 && side === 'top' ? faded(DEEP, 0.16) : null
})
export const slot = () => well(faded(DEEP, 0.4), faded(WHITE, 0.6))
export const slotOn = () => small(({ depth, side }) => {
  if (depth === 0) return BRASS[0]!
  if (depth === 1) return side === 'top' || side === 'left' ? BRASS[5]! : BRASS[3]!
  return depth === 2 ? BRASS[1]! : null
})

export const field = () => small(({ depth, side }) => {
  if (depth === 0) return INK
  if (depth === 1) return side === 'top' ? faded(DEEP, 0.26) : side === 'left' ? faded(DEEP, 0.12) : null
  return null
})
export const fieldOn = () => small(({ depth, side }) => {
  if (depth === 0) return BRASS[0]!
  if (depth === 1) return side === 'top' || side === 'left' ? BRASS[3]! : BRASS[4]!
  return null
})

export const pill = () => small(({ depth, side }) => {
  if (depth === 0) return NIGHT[0]!
  if (depth === 1) return side === 'top' ? faded(WHITE, 0.24) : side === 'bottom' ? faded(DEEP, 0.4) : null
  return null
}, 2)

export const tip = () => small(({ depth, side }) => {
  if (depth === 0) return NIGHT[0]!
  if (depth === 1) return side === 'top' ? BRASS[4]! : side === 'bottom' ? BRASS[1]! : BRASS[2]!
  return depth === 2 && side === 'top' ? faded(NIGHT[5]!, 0.35) : null
}, 2, 0)

export const badge = () => small(({ depth, side }) => {
  if (depth === 0) return INK
  if (depth === 1) return side === 'top' || side === 'left' ? faded(hex('#ffb59f'), 0.75) : faded(DEEP, 0.35)
  return null
}, 2)

export const keycap = () => frame({ width: 24, height: 24, cuts: [1, 1, 1, 1], shadow: 0 }, ({ depth, bottom, side }) => {
  if (depth === 0) return INK
  if (bottom <= 2) return bottom === 1 ? PAPER[1]! : PAPER[2]!
  if (depth === 1) return side === 'top' ? WHITE : PAPER[3]!
  return PAPER[4]!
})
export const KEYCAP_SLICE = { top: 3, right: 3, bottom: 4, left: 3 }

// Brass end caps around a dark trough
export const bar = () => frame({ width: 30, height: 14, cuts: [2, 2, 2, 2], shadow: 0 }, ({ depth, left, right, top, bottom }) => {
  const reach = Math.min(left, right)
  if (depth === 0 || reach === 3) return INK
  if (reach > 3) return null
  if (top === 1 || (left === 1 && top < bottom)) return BRASS[6]!
  return top < bottom ? BRASS[4]! : BRASS[2]!
})

const TAB_CUTS = [3, 3, 0, 0] as const
export const TAB_SLICE = { top: 6, right: 5, bottom: 4, left: 5 }
export const tab = (on: boolean) => frame({ width: 42, height: 24, cuts: TAB_CUTS, shadow: 0 }, ({ left, right, top, bottom }) => {
  const reach = Math.min(left, right)
  const depth = Math.min(reach, top, left + top - TAB_CUTS[0], right + top - TAB_CUTS[1])
  if (depth === 0) return INK
  if (!on && bottom < 3) return faded(DEEP, [0.5, 0.3, 0.16][bottom]!)
  if (depth === 1) return top < 3 ? (on ? WHITE : faded(WHITE, 0.55)) : left < right ? faded(WHITE, 0.45) : faded(DEEP, 0.16)
  if (!on || depth > 3 || top > 5) return null
  return depth === 2 ? CORAL : faded(CORAL, 0.3)
})

export const BANNER_SLICE = { top: 4, right: 8, bottom: 6, left: 8 }
// Shade for a cloth band, its colour lies beneath
export const banner = () => frame({ width: 48, height: 26, cuts: [0, 0, 0, 0], shadow: 0 }, ({ top, bottom, left, right, x }) => {
  const reach = Math.min(left, right)
  if (top === 0 || bottom === 0) return faded(DEEP, 0.72)
  if (reach === 7) return faded(DEEP, 0.4)
  if (reach < 7) return top === 1 ? faded(DEEP, 0.1) : faded(DEEP, 0.3)
  if (top === 1) return faded(WHITE, 0.42)
  if (bottom === 1) return faded(DEEP, 0.32)
  return (top === 3 || bottom === 3) && x % 4 < 2 ? faded(WHITE, 0.5) : null
})

const TWIST = ['ocbao', 'obaco', 'oacbo']
const STRANDS = { o: ROPE[0]!, a: ROPE[1]!, b: ROPE[2]!, c: ROPE[4]! }
export const ropeDown = () => sprite(TWIST, STRANDS)
export const ropeAcross = () => sprite([...TWIST[0]!].map((_, x) => TWIST.map((row) => row[x]).join('')), STRANDS)

// Rope tied over the edge of a plank
export const lashing = () => sprite([
  ' ocbao ',
  ' obaco ',
  'ooooooo',
  'ocbabao',
  'obabaco',
  'ooooooo',
  ' oa ao ',
], STRANDS)

const PINK = { o: INK, p: hex('#ff5fa2'), l: hex('#ffc4dc') }
// Upper left bracket of the focus frame
export const bracket = () => sprite([
  ' oooooo ',
  'olllllpo',
  'olpppppo',
  'olpooooo',
  'olpo    ',
  'olpo    ',
  'oppo    ',
  ' oo     ',
], PINK)
