import { hex } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { BRASS, faded, frame, INK, NIGHT, PAPER, sprite, tile, type Paint, type Spot } from '../ui/kit.ts'

const WHITE = PAPER[5]!
const STEEL = ['#2c2a52', '#4c4a80', '#7874ad', '#aaa6d6'].map(hex)

// Ability card: metal edge, open middle. Slice 6
type Metal = readonly [bright: Paint, mid: Paint, dark: Paint]
const card = ([bright, mid, dark]: Metal, thick: number) => (): Canvas =>
  frame({ width: 24, height: 26, cuts: [2, 2, 2, 2], shadow: 2 }, ({ depth, side }: Spot) => {
    if (depth === 0) return NIGHT[0]!
    if (depth <= thick) return side === 'top' ? bright : side === 'left' ? (depth === 1 ? bright : mid) : side === 'right' ? mid : dark
    if (depth === thick + 1) return NIGHT[0]!
    return depth === thick + 2 && side === 'top' ? faded(WHITE, 0.16) : null
  })
export const cardPlain = card([STEEL[2]!, STEEL[1]!, STEEL[0]!], 1)
export const cardOn = card([BRASS[6]!, BRASS[4]!, BRASS[2]!], 2)
export const cardFull = card([WHITE, BRASS[5]!, BRASS[3]!], 2)

// Guard pips: whole, spent, cracked
const PIP = {
  shape: ['ooooooo', 'olmmmdo', 'olmmmdo', 'olmmmdo', 'olmmddo', ' olmdo ', '  odo  ', '   o   '],
  crack: ['ooooooo', 'olmo do', 'ol o do', 'olo mdo', 'ol omdo', ' o odo ', '  o o  ', '   o   '],
}
export function pips(): Canvas {
  const canvas = new Canvas(24, 8)
  sprite(PIP.shape, { o: NIGHT[0]!, l: BRASS[6]!, m: BRASS[4]!, d: BRASS[2]! }, canvas, 0, 0)
  sprite(PIP.shape, { o: NIGHT[0]!, l: NIGHT[3]!, m: NIGHT[2]!, d: NIGHT[2]! }, canvas, 8, 0)
  sprite(PIP.crack, { o: NIGHT[0]!, l: hex('#ff9a84'), m: hex('#cf4433'), d: hex('#7f1f22') }, canvas, 16, 0)
  return canvas
}

const FACE = 15
const CLOCK_STEPS = 4
// One column per quarter to wait
export function clock(): Canvas {
  const canvas = new Canvas(FACE * CLOCK_STEPS, FACE)
  for (let quarter = 1; quarter <= CLOCK_STEPS; quarter++) {
    const left = (quarter - 1) * FACE
    for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
      const [dx, dy] = [x - 7, y - 7]
      const radius = Math.hypot(dx, dy)
      if (radius > 7.4) continue
      const angle = ((Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2)
      const waiting = angle <= quarter / CLOCK_STEPS + 1e-6
      const hand = (dx === 0 && dy <= 0 && dy > -5) || radius < 1.2
      const paint = radius > 6.3 ? NIGHT[0]! : radius > 5.2 ? (dy < 0 ? BRASS[5]! : BRASS[2]!) : hand ? INK : waiting ? hex('#f2795c') : PAPER[3]!
      canvas.set(left + x, y, paint)
    }
  }
  return canvas
}

// Ragged plate behind a reaction or a break
export const splash = () => {
  const [w, h] = [72, 40]
  return tile(w, h, (x, y) => {
    const [dx, dy] = [(x - w / 2 + 0.5) / (w / 2), (y - h / 2 + 0.5) / (h / 2)]
    const angle = Math.atan2(dy, dx)
    const spike = Math.abs((((angle / (Math.PI * 2)) * 14) % 1 + 1) % 1 - 0.5) * 2
    const edge = 0.62 + spike * 0.36
    const reach = Math.hypot(dx, dy)
    if (reach > edge) return null
    if (reach > edge - 0.12) return NIGHT[0]!
    return reach > edge - 0.22 ? WHITE : null
  })
}
