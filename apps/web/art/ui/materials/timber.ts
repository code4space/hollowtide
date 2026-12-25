import type { Canvas } from '../../kit/png.ts'
import { BRASS, frame, streaks, WOOD, type Paint, type Spot } from '../kit.ts'

const PERIOD = 64
const PLANK = 16
export const TIMBER_SLICE = { top: 6, right: 9, bottom: 8, left: 9 }

const grainOf = streaks('timber', PERIOD, PERIOD, 84, [-1, -1, -1, 1, 1, 2], [9, 34])
const BASE = 3

// Growth rings show where the saw went through
const endGrain = (across: number, along: number): Paint =>
  across === 3 ? WOOD[1]! : WOOD[(along * 7 + across * 3) % 5 < 2 ? 5 : 4]!

const nailAt = (x: number, y: number, left: number, top: number): Paint | null => {
  const [dx, dy] = [x - left, y - top]
  if (dx < 0 || dy < 0 || dx > 2 || dy > 2) return null
  if (dx === 2 && dy === 2) return WOOD[0]!
  if (dx === 2 || dy === 2) return dx + dy === 2 ? null : WOOD[1]!
  return dx + dy === 0 ? BRASS[6]! : BRASS[dx + dy === 1 ? 4 : 2]!
}

const across = ({ left, right }: Spot) => Math.min(left, right)

function plank({ x, y, depth, side, top, bottom, left }: Spot, seams: boolean): Paint {
  const reach = Math.min(left, 81 - x)
  if (depth === 0) return WOOD[0]!
  if (reach < 4) return depth === 1 && side === 'top' ? WOOD[6]! : bottom === 1 ? WOOD[2]! : endGrain(reach, y)
  if (reach === 4) return WOOD[2]!
  if (top === 1) return WOOD[6]!
  if (bottom <= 2) return bottom === 1 ? WOOD[1]! : WOOD[2]!
  const row = (y - TIMBER_SLICE.top + PLANK) % PLANK
  if (seams && row === PLANK - 1) return WOOD[0]!
  if (seams && row === 0) return WOOD[5]!
  if (seams && row === PLANK - 2) return WOOD[2]!
  return WOOD[BASE + grainOf(x, y)]!
}

const wornSign = ({ x, side }: Omit<Spot, 'depth'>) => (side === 'top' && x > 50 && x < 55) || (side === 'bottom' && x > 22 && x < 28) ? 1 : 0

export const sign = (): Canvas => frame({ width: 18 + PERIOD, height: 14 + PERIOD, cuts: [1, 2, 1, 2], worn: wornSign }, (spot) => {
  const { x, y } = spot
  const nailY = spot.top < spot.bottom ? 2 : 14 + PERIOD - 7
  const nail = spot.top < 6 || spot.bottom < 6 ? nailAt(x, y, x < 40 ? 5 : 74, nailY) : null
  return nail ?? plank(spot, false)
})

export const board = (): Canvas => frame({ width: 18 + PERIOD, height: 14 + PERIOD, cuts: [1, 2, 1, 2] }, (spot) => {
  const { x, y } = spot
  const row = (y - TIMBER_SLICE.top + PLANK * 2) % PLANK
  const nail = spot.top > 5 && spot.bottom > 5 && across(spot) > 4 ? nailAt(x, row, x < 40 ? 6 : 73, 6) : null
  return nail ?? plank(spot, true)
})
