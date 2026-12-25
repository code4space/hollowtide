import type { Canvas } from '../../kit/png.ts'
import { bayer } from '../../scenes/kit/color.ts'
import { BRASS, frame, tile, type Paint, type Spot } from '../kit.ts'

const PERIOD = 32
export const BRASS_SLICE = { top: 8, right: 8, bottom: 10, left: 8 }

// One slanted streak of light, used once per plate
export const glint = () => tile(40, 20, (x, y) => {
  const at = x + y - 20
  const strength = at >= 0 && at < 12 ? 1 - Math.abs(at - 5.5) / 6 : at > 14 && at < 18 ? 0.5 : 0
  return strength > bayer(x, y) ? BRASS[5]! : null
})

const screw = ({ left, right, top, bottom }: Spot): Paint | null => {
  const [x, y] = [Math.min(left, right) - 3, Math.min(top, bottom) - 3]
  if (x < 0 || y < 0 || x > 3 || y > 3) return null
  if (x === 3 || y === 3) return x + y === 6 ? null : BRASS[3]!
  if (x === y) return BRASS[0]!
  return x + y === 1 ? BRASS[6]! : BRASS[2]!
}

export const brass = (): Canvas => frame({ width: 16 + PERIOD, height: 18 + PERIOD }, (spot) => {
  const { depth, side } = spot
  const lit = side === 'top' || side === 'left'
  if (depth === 0) return BRASS[0]!
  if (depth === 1) return lit ? BRASS[6]! : BRASS[2]!
  if (depth === 2) return side === 'bottom' ? BRASS[1]! : lit ? BRASS[5]! : BRASS[3]!
  const head = screw(spot)
  if (head) return head
  if (depth === 4) return lit ? BRASS[2]! : BRASS[3]!
  if (depth === 5) return lit ? BRASS[4]! : BRASS[6]!
  return null
})
