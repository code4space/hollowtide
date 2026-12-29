// The shape of the well. The painting and the scene both count from here,
// in dots from the ground before the door
export type Dot = readonly [number, number]
export type Build = 'wide' | 'tall'

export interface Shape {
  // Half of the water across and down, and how much larger near things are
  rx: number
  ry: number
  near: number
  // Share of a round at which the stair meets the water
  enters: number
}
export const SHAPES: Record<Build, Shape> = {
  wide: { rx: 336, ry: 112, near: 0.28, enters: -0.19 },
  tall: { rx: 172, ry: 128, near: 0.3, enters: -0.2 },
}
export const MIDDLE = 14
// Every round of the stair looks this much smaller than the one above
export const SHRINK = 0.62
// Where the steps end towards the shaft
const INNER = 0.56
export const ROUNDS = 5
export const STEPS = 22
const ROUND = Math.PI * 2

// A place on the water: 1 is the wall, -1 the far side
export function seenAt({ rx, ry, near }: Shape, u: number, v: number): Dot {
  const size = 1 / (1 - near * v)
  return [rx * u * size, MIDDLE + ry * v * size]
}
export function placeAt({ rx, ry, near }: Shape, x: number, y: number): Dot {
  const q = (y - MIDDLE) / ry
  const v = q / (1 + near * q)
  return [(x / rx) * (1 - near * v), v]
}

// How large something looks after so many rounds down
export const sizeAt = (rounds: number) => SHRINK ** rounds

// Rounds the stair has gone at this place, and how far from the shaft (0) to the wall (1) it lies
export function stairAt(shape: Shape, x: number, y: number): { rounds: number; across: number } {
  const [u, v] = placeAt(shape, x, y)
  const reach = Math.hypot(u, v)
  const turned = (((shape.enters * ROUND - Math.atan2(v, u)) / ROUND) % 1 + 1) % 1
  const depth = Math.log(reach / INNER) / Math.log(SHRINK)
  // A step is level, so all of it looks equally large
  const level = Math.floor(turned * STEPS) / STEPS
  const flight = Math.max(0, Math.ceil(depth - level))
  const inner = INNER * sizeAt(level + flight)
  const outer = flight ? INNER * sizeAt(level + flight - 1) : 1
  return { rounds: turned + flight, across: Math.log(reach / inner) / Math.log(outer / inner) }
}
// The other way around
export function onStair(shape: Shape, rounds: number, across: number): Dot {
  const angle = shape.enters * ROUND - rounds * ROUND
  const inner = INNER * sizeAt(rounds)
  const outer = rounds >= 1 ? INNER * sizeAt(rounds - 1) : 1
  const reach = inner * (outer / inner) ** across
  return seenAt(shape, Math.cos(angle) * reach, Math.sin(angle) * reach)
}

// Lamps stand on every few steps, near the wall
const APART = 4 / STEPS
export const LAMPS = Array.from({ length: Math.floor((ROUNDS - 0.6) / APART) }, (_, i) => 0.06 + i * APART)
export const LAMP_ACROSS = 0.66

export interface Oval { y: number; rx: number; ry: number }
// How a circle around the shaft looks from here, 1 is the wall
export function ovalAt({ rx, ry, near }: Shape, reach: number): Oval {
  const lean = 1 - (near * reach) ** 2
  return { y: MIDDLE + (ry * near * reach * reach) / lean, rx: (rx * reach) / Math.sqrt(lean), ry: (ry * reach) / lean }
}
// The same for a depth, counted in rounds
export const reachAt = (rounds: number) => Math.min(1, INNER * sizeAt(rounds - 1))
// The row in which the water meets the wall behind it
export function edgeOf(shape: Shape, x: number): number {
  const { y, rx, ry } = ovalAt(shape, 1)
  return y - ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))
}
