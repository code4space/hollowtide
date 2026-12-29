import type { Spot } from '../../../../stage/canvas'
import type { View } from '../../../../stage/view'
import { onStair, SHAPES, type Build } from './well'

export interface Hanging { name: string; x: number
  // Dots above the edge of the view, for the long ones
  up: number
  // Where its drops meet the water
  lands: number
}
export interface Near { name: string; in: number; up: number; right?: boolean }
export interface StairLayout {
  build: Build
  roots: readonly Hanging[]
  near: readonly Near[]
  // Where the two shadows circle, how far, and how large they look
  loops: readonly [Spot, Spot]
  loop: Spot
  size: number
  // Water beside the stone
  pool: Spot
  // Where a lamp is set down
  offer: Spot
  // A step on which something may lie
  nook: Spot
}

// Rounds down to the step on the far side, free of guests and of the belt
const NOOK = 0.15
const WIDE: StairLayout = {
  build: 'wide',
  roots: [
    { name: 'root-e', x: -176, up: 40, lands: 26 }, { name: 'root-b', x: -128, up: 6, lands: -34 }, { name: 'root-a', x: 152, up: 10, lands: -22 }, { name: 'root-c', x: 192, up: 24, lands: 34 },
    { name: 'root-d', x: -76, up: 4, lands: -52 }, { name: 'root-d', x: 70, up: 0, lands: -56 }, { name: 'root-a', x: -262, up: 0, lands: 20 }, { name: 'root-e', x: 276, up: 20, lands: 30 },
  ],
  near: [{ name: 'near-a', in: -14, up: 0 }, { name: 'near-b', in: 0, up: 0, right: true }],
  loops: [[-82, 10], [82, 10]], loop: [13, 5], size: 1,
  pool: [-118, 34], offer: [0, 52], nook: onStair(SHAPES.wide, NOOK, 0.4),
}
const TALL: StairLayout = {
  build: 'tall',
  roots: [
    { name: 'root-b', x: -72, up: 0, lands: -30 }, { name: 'root-e', x: 82, up: 30, lands: 24 }, { name: 'root-a', x: 56, up: 14, lands: -62 }, { name: 'root-d', x: -44, up: 0, lands: -70 }, { name: 'root-c', x: -90, up: 0, lands: 40 },
  ],
  near: [{ name: 'near-b', in: 0, up: 0 }, { name: 'near-b', in: 0, up: 40, right: true }],
  loops: [[-46, 16], [46, 16]], loop: [6, 7], size: 0.84,
  pool: [-78, 52], offer: [0, 70], nook: onStair(SHAPES.tall, NOOK, 0.4),
}

// The smallest phones
const SMALL: StairLayout = { ...TALL, loops: [[-41, 16], [39, 16]], loop: [4, 6], size: 0.7 }

// Beside the widest views the wall ends, so a trunk stands there too
const VAST: StairLayout = { ...WIDE, near: [WIDE.near[0]!, { ...WIDE.near[0]!, right: true }] }

// Dots that the wall and the tall painting cover, and below which two shadows need less room
const [WALL_REACHES, TALL_REACHES, SMALL_BELOW] = [650, 300, 176]
export function stairLayoutFor({ tall, width }: View): StairLayout {
  if (!tall || width > TALL_REACHES) return width > WALL_REACHES ? VAST : WIDE
  return width < SMALL_BELOW ? SMALL : TALL
}
