import type { Canvas } from '../../kit/png.ts'
import { BRASS, faded, frame, NIGHT, tile, type Paint, type Spot } from '../kit.ts'

const PERIOD = 32
export const NIGHT_SLICE = { top: 7, right: 7, bottom: 9, left: 7 }

const EDGE: Record<Spot['side'], Paint> = { top: BRASS[4]!, left: BRASS[3]!, right: BRASS[2]!, bottom: BRASS[1]! }

// Brass corner plate with one rivet
const plate = ({ left, right, top, bottom, depth }: Spot): Paint | undefined => {
  const [x, y] = [Math.min(left, right), Math.min(top, bottom)]
  if (depth < 1 || x > 6 || y > 6 || x + y > 7) return undefined
  if (x + y === 7) return NIGHT[0]!
  if (x === 3 && y === 3) return BRASS[0]!
  if (x === 2 && y === 3) return BRASS[1]!
  if (depth === 1) return top < bottom ? BRASS[5]! : BRASS[2]!
  return top < bottom ? BRASS[4]! : BRASS[3]!
}

const glass = (): Canvas => frame({ width: 14 + PERIOD, height: 16 + PERIOD }, (spot) => {
  const { depth, side } = spot
  if (depth === 0) return NIGHT[0]!
  const corner = plate(spot)
  if (corner) return corner
  if (depth === 1) return EDGE[side]
  if (depth === 2) return NIGHT[0]!
  if (depth === 3 && side === 'top') return faded(NIGHT[5]!, 0.4)
  if (depth === 3 && side === 'left') return faded(NIGHT[5]!, 0.18)
  return null
})

// Slanted light on the pane, barely there
export const pane = () => tile(64, 64, (x, y) => {
  const slant = (x + y * 2) % 64
  return slant < 9 && (x + y) % 2 === 0 ? faded(NIGHT[5]!, 0.09) : null
})

export const night = glass
