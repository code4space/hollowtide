import { clamp, type Spot } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

// Every place counts from the ground where the guest stands
export interface Tuft { name: string; x: number; y: number; flip?: boolean }
export interface Hanging { name: string; x: number; y: number; long: number }
export interface Thing { name: string; x: number; y: number; flip?: boolean }

interface Composition {
  beyond: readonly Thing[]
  // Behind the tree, in the hollow, around the roots, before the guest
  back: readonly Tuft[]
  hollow: readonly Tuft[]
  roots: readonly Tuft[]
  front: readonly Tuft[]
  // Stands behind the tree
  marker?: Spot
  things: readonly Thing[]
  hangings: readonly Hanging[]
  eyes: readonly Spot[]
  pool: Spot
  // Drawn from the lower corners of the view
  near: readonly { name: string; in: number; down: number; right?: boolean }[]
}
export interface Layout extends Composition {
  // Share of the view below the feet
  floor: number
}

const HOLLOW: readonly Tuft[] = [{ name: 'reeds-c', x: -34, y: -8 }, { name: 'reeds-b', x: 2, y: -10 }, { name: 'reeds-c', x: 36, y: -8, flip: true }]
const DOORSTEP: readonly Tuft[] = [
  { name: 'grass-c', x: -29, y: 0 }, { name: 'grass-c', x: 14, y: -1 }, { name: 'grass-a', x: -45, y: 3 }, { name: 'grass-c', x: -9, y: 1, flip: true }, { name: 'grass-b', x: 28, y: 2 }, { name: 'grass-a', x: 46, y: 4, flip: true },
]

export const WIDE: Composition = {
  beyond: [{ name: 'woods-back', x: -298, y: -80 }, { name: 'woods-back', x: 218, y: -80, flip: true }, { name: 'woods-back', x: 372, y: -78 }],
  back: [
    { name: 'reeds-a', x: -122, y: -26 }, { name: 'reeds-b', x: -98, y: -28 }, { name: 'reeds-c', x: -146, y: -22 }, { name: 'reeds-a', x: 118, y: -28 }, { name: 'reeds-c', x: 140, y: -24 },
    { name: 'reeds-b', x: 163, y: -26, flip: true }, { name: 'reeds-b', x: -262, y: -40 }, { name: 'reeds-a', x: -284, y: -36 }, { name: 'reeds-a', x: 288, y: -36 }, { name: 'reeds-c', x: 268, y: -38 },
  ],
  hollow: HOLLOW,
  roots: [
    ...DOORSTEP, { name: 'grass-a', x: -128, y: 8 }, { name: 'grass-b', x: -108, y: 12 }, { name: 'grass-c', x: -84, y: 12 }, { name: 'grass-b', x: 90, y: 11 }, { name: 'grass-a', x: 116, y: 12 }, { name: 'grass-c', x: 204, y: 4 },
  ],
  front: [{ name: 'grass-c', x: -74, y: 38 }, { name: 'grass-b', x: 88, y: 44 }, { name: 'grass-c', x: 106, y: 40 }, { name: 'grass-b', x: -232, y: 22 }, { name: 'grass-a', x: 246, y: 34 }],
  marker: [-178, -28],
  things: [{ name: 'log', x: 172, y: 2 }, { name: 'pool', x: -152, y: 44 }, { name: 'boulder', x: 168, y: 62 }],
  hangings: [
    { name: 'hang-shell', x: -178, y: -112, long: 22 }, { name: 'hang-bell', x: -152, y: -116, long: 12 }, { name: 'hang-moon', x: -110, y: -138, long: 34 }, { name: 'hang-reed', x: 112, y: -138, long: 40 },
    { name: 'hang-bottle', x: 142, y: -118, long: 20 }, { name: 'hang-pearl', x: 182, y: -112, long: 28 },
  ],
  eyes: [[-218, -52], [-112, -44], [-274, -50], [130, -46], [226, -54], [152, -40], [276, -50]],
  pool: [-152, 44],
  near: [{ name: 'dark-a', in: 14, down: 6 }, { name: 'dark-b', in: 58, down: 10 }, { name: 'dark-a', in: 12, down: 4, right: true }, { name: 'dark-b', in: 56, down: 12, right: true }],
}

export const TALL: Composition = {
  beyond: [{ name: 'woods-back', x: 176, y: -80, flip: true }],
  back: [
    { name: 'reeds-a', x: -104, y: -28 }, { name: 'reeds-c', x: -84, y: -26 }, { name: 'reeds-b', x: 92, y: -28 }, { name: 'reeds-a', x: 112, y: -26 }, { name: 'reeds-b', x: -128, y: -26 },
  ],
  hollow: HOLLOW,
  roots: [...DOORSTEP, { name: 'grass-b', x: -78, y: 12 }, { name: 'grass-a', x: 82, y: 12 }, { name: 'grass-c', x: -104, y: 14 }],
  front: [{ name: 'grass-c', x: 66, y: 38 }, { name: 'grass-b', x: 88, y: 50 }],
  things: [{ name: 'pool', x: -78, y: 58 }, { name: 'boulder', x: 88, y: 76 }],
  hangings: [
    { name: 'hang-shell', x: -80, y: -150, long: 34 }, { name: 'hang-bell', x: -58, y: -156, long: 18 }, { name: 'hang-moon', x: 58, y: -156, long: 26 }, { name: 'hang-pearl', x: 82, y: -150, long: 44 },
  ],
  eyes: [[-90, -46], [98, -44], [-108, -40]],
  pool: [-78, 58],
  near: [{ name: 'dark-b', in: 6, down: 14 }, { name: 'dark-b', in: 4, down: 10, right: true }],
}

// CSS pixels the belt needs below the feet: phone upright, phone on its side, larger screens
const BELT = { tall: 300, low: 150, wide: 246 }
// An upright tablet draws the same belt in larger pixels
const TABLET = { from: 768, belt: 324 }
const LOW = 680

// Dots across below which the great guests keep closer to the middle
export const NARROW = 200

// The page and the picture agree on one of three compositions
export type Size = keyof typeof BELT
export const sizeOf = ({ tall, height, scale }: View): Size => (tall ? 'tall' : height * scale < LOW ? 'low' : 'wide')

// Share of the view below the feet. The belt needs its room
const LEAST = { tall: 0.3, wide: 0.285 }
export function floorOf(view: View): number {
  const belt = view.tall && view.width * view.scale >= TABLET.from ? TABLET.belt : BELT[sizeOf(view)]
  return clamp(belt / view.scale / view.height, view.tall ? LEAST.tall : LEAST.wide, 0.46)
}

export const layoutFor = (view: View): Layout => ({ ...(view.tall ? TALL : WIDE), floor: floorOf(view) })

// Everybody outside stands on a lower step than the tree
export const FEET = 8
// Where the guest stands, from there
export const SEAT: Spot = [0, 8]

// The ground before the door, in dots. Every place keeps it, so the page can stay as it is
export const spotIn = (view: View): Spot => [Math.round(view.width / 2), Math.round(view.height * (1 - floorOf(view)))]
// The same in screen pixels
export function spotOf(view: View): Spot {
  const [x, y] = spotIn(view)
  return [x * view.scale, y * view.scale]
}
// The ground below the guest
export function feetOf(view: View): Spot {
  const [x, y] = spotOf(view)
  return [x + SEAT[0] * view.scale, y + (FEET + SEAT[1]) * view.scale]
}
