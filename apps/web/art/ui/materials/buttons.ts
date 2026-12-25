import { hex } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { BRASS, DEEP, faded, frame, INK, NIGHT, streaks, WOOD, type Paint, type Spot } from '../kit.ts'

export type State = 'rest' | 'hover' | 'down' | 'off'
export const BUTTON_SLICE = { top: 6, right: 6, bottom: 8, left: 6 }
const PERIOD = 48
const WHITE = hex('#fffdf5')

// Pressed plates sit lower, so their shadow is shorter
const plate = (state: State, paint: (spot: Spot) => Paint | null): Canvas =>
  frame({ width: 12 + PERIOD, height: 14 + PERIOD - (state === 'down' ? 1 : state === 'off' ? 2 : 0), shadow: state === 'down' ? 1 : state === 'off' ? 0 : 2 }, paint)

const isLit = ({ side }: Spot) => side === 'top' || side === 'left'

// Tints whatever colour lies beneath
export const enamel = (state: State, line: Paint = INK) => plate(state, (spot) => {
  const { depth, side, bottom, top, left } = spot
  if (state === 'off') return depth === 0 ? faded(INK, 0.62) : depth === 1 && !isLit(spot) ? faded(DEEP, 0.16) : null
  if (depth === 0) return line
  if (state === 'down') return depth === 1 && isLit(spot) ? faded(DEEP, side === 'top' ? 0.42 : 0.26) : depth === 2 && side === 'top' ? faded(DEEP, 0.18) : null
  if (bottom === 1) return faded(DEEP, 0.4)
  if (bottom === 2) return faded(DEEP, 0.24)
  if (state === 'hover' && depth === 1) return faded(WHITE, 0.85)
  if (depth === 1) return side === 'top' ? faded(WHITE, 0.6) : side === 'left' ? faded(WHITE, 0.3) : faded(DEEP, 0.14)
  return depth === 2 && top === 2 && left < 5 ? faded(WHITE, 0.45) : null
})

export const brassButton = (state: State) => plate(state, (spot) => {
  const { depth, bottom, left, right, top } = spot
  const lift = state === 'hover' ? 1 : 0
  const tone = (index: number) => BRASS[Math.min(6, Math.max(0, index))]!
  if (depth === 0) return BRASS[0]!
  if (state === 'down') {
    if (depth === 1) return isLit(spot) ? BRASS[1]! : BRASS[3]!
    if (depth === 2 && isLit(spot)) return BRASS[2]!
    return null
  }
  if (bottom === 1) return BRASS[1]!
  if (bottom === 2) return BRASS[2]!
  if (depth === 1) return isLit(spot) ? BRASS[6]! : tone(3 + lift)
  if (depth === 3 || bottom === 4) return Math.min(left, right) === Math.min(top, bottom - 1) ? tone(1) : tone(3 + lift)
  return null
})

const grain = streaks('plank', PERIOD, PERIOD, 58, [-1, -1, 1, 1, 2], [7, 26])

export const timberButton = (state: State) => plate(state, (spot) => {
  const { depth, x, y, bottom, left, right, top } = spot
  const lift = state === 'hover' ? 1 : 0
  if (depth === 0) return WOOD[0]!
  const reach = Math.min(left, right)
  if (state === 'down') return depth === 1 && isLit(spot) ? WOOD[1]! : reach === 3 ? WOOD[1]! : WOOD[2 + Math.max(0, grain(x, y))]!
  if (bottom === 1) return WOOD[1]!
  if (bottom === 2) return WOOD[2]!
  if (depth === 1 && spot.side === 'top') return WOOD[6]!
  if (reach === 1 && (top === 4 || bottom === 5)) return BRASS[5]!
  if (reach < 3) return WOOD[4 + lift]!
  if (reach === 3) return WOOD[1]!
  return WOOD[Math.min(6, 3 + lift + grain(x, y))]!
})

export const nightButton = (state: State) => plate(state, (spot) => {
  const { depth, bottom, side } = spot
  if (depth === 0) return NIGHT[0]!
  if (state === 'down') return depth === 1 ? BRASS[1]! : depth === 2 && side === 'top' ? NIGHT[0]! : NIGHT[2]!
  if (bottom === 1) return NIGHT[0]!
  if (depth === 1 || bottom === 2) {
    if (state === 'hover') return bottom === 2 ? BRASS[3]! : BRASS[5]!
    return side === 'top' ? BRASS[3]! : side === 'left' ? BRASS[2]! : BRASS[1]!
  }
  if (depth === 2 && side === 'top') return NIGHT[4]!
  return state === 'hover' ? NIGHT[4]! : NIGHT[3]!
})
