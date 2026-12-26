import type { Place as Landmark } from '../../../lib/art'
import type { Place } from '../crew/places'

// Heights of the world, the same in every picture
export const HORIZON = 200
export const QUAY_TOP = 240
export const FLOOR = { back: 254, front: 358 }
export const FLOOR_EDGE = 372

export interface Prop {
  name: string
  x: number
  y: number
  flip?: boolean
  // Half sizes of the soft shadow under it
  shade?: readonly [number, number]
  // Half sizes of the floor nobody walks on
  solid?: readonly [number, number]
  bend?: 'reeds'
  // What the returning sea does with it
  tide?: 'gone' | 'float'
}
export interface Lamp { x: number; y: number; reach: number; power: number; kind: 'fire' | 'lamp' }
export type { Landmark }
export interface Layout {
  name: 'wide' | 'tall'
  middle: number
  quay: number
  far: { wave: number; spire: number; cay: number | null; orb: number }
  town: number | null
  // Painted into the sand and the floor
  beyond: readonly Prop[]
  flat: readonly Prop[]
  props: readonly Prop[]
  bunting: readonly (readonly [number, number])[]
  // Hung once the tide is back
  feast: readonly (readonly [number, number])[]
  cat?: readonly [number, number]
  ferry: { x: number; y: number }
  perrin: { x: number; y: number } | null
  fire: { x: number; y: number }
  pool: { x: number; y: number }
  lamps: readonly Lamp[]
  places: readonly Place[]
  // Where a cushion waits if the team is short
  spare: readonly string[]
  landmarks: Partial<Record<Landmark, readonly [x: number, y: number, width: number, height: number]>>
}

const WIDE: Layout = {
  name: 'wide', middle: 440, quay: 0,
  far: { wave: 362, spire: 434, cay: 396, orb: 422 },
  town: -18,
  beyond: [
    { name: 'signals', x: 616, y: 242 }, { name: 'dinghy', x: 508, y: 230, tide: 'float' }, { name: 'old-posts', x: 476, y: 222 }, { name: 'ring', x: 566, y: 240, tide: 'gone' },
    { name: 'reeds', x: 440, y: 248, bend: 'reeds' },
  ],
  flat: [{ name: 'rug', x: 332, y: 296 }],
  bunting: [[112, 176]],
  feast: [[382, 174], [544, 162]],
  cat: [364, 186],
  props: [
    { name: 'house', x: -64, y: 276, solid: [170, 12] },
    { name: 'board', x: 172, y: 280, shade: [24, 4], solid: [27, 5] },
    { name: 'crates', x: 238, y: 288, shade: [46, 8], solid: [46, 12] },
    { name: 'awning-back', x: 332, y: 264 }, { name: 'awning', x: 332, y: 312 },
    { name: 'bollard', x: 604, y: 254, solid: [9, 4] },
    { name: 'lamp-post', x: 540, y: 256, solid: [6, 4] },
    { name: 'net', x: 566, y: 288, shade: [46, 6], solid: [46, 10] },
    { name: 'stone', x: 578, y: 352, shade: [46, 7], solid: [48, 12] },
    { name: 'gangplank', x: 676, y: 268, solid: [22, 8] },
    { name: 'crate', x: 664, y: 350, shade: [26, 6], solid: [28, 9] },
    { name: 'log', x: 436, y: 357, shade: [40, 4], solid: [38, 4] },
    { name: 'coil', x: 716, y: 352, shade: [18, 5], solid: [18, 7] },
    { name: 'diving-bell', x: 750, y: 300, shade: [25, 6], solid: [25, 8] }, { name: 'barrel', x: 806, y: 292, shade: [18, 5], solid: [16, 7] },
  ],
  ferry: { x: 656, y: 292 },
  perrin: { x: 640, y: 312 },
  fire: { x: 468, y: 322 },
  pool: { x: 236, y: 342 },
  lamps: [
    { x: 468, y: 314, reach: 180, power: 1, kind: 'fire' }, { x: 283, y: 226, reach: 84, power: 0.8, kind: 'lamp' }, { x: 387, y: 226, reach: 84, power: 0.8, kind: 'lamp' },
    { x: 551, y: 165, reach: 110, power: 0.8, kind: 'lamp' },
  ],
  places: [
    { id: 'shade', kind: 'shade', x: 332, y: 297, z: 1, side: 1, step: [332, 304] },
    { id: 'top', kind: 'top', x: 232, y: 288, z: 65, side: 1, step: [298, 308] },
    { id: 'pool', kind: 'pool', x: 240, y: 326, z: 0, side: 1, step: [252, 322] },
    { id: 'fire-left', kind: 'fire', x: 408, y: 335, z: 0, side: 1, step: [408, 335] },
    { id: 'fire-right', kind: 'fire', x: 530, y: 332, z: 0, side: -1, step: [530, 332] },
    { id: 'kettle', kind: 'kettle', x: 468, y: 323, z: 44, side: -1, step: [506, 340] },
    { id: 'edge', kind: 'edge', x: 506, y: 260, z: 0, side: 1, step: [506, 262], back: true },
    { id: 'edge-left', kind: 'edge', x: 424, y: 260, z: 0, side: 1, step: [430, 262], back: true },
    { id: 'net', kind: 'net', x: 560, y: 288.5, z: 13, side: -1, step: [556, 306] },
    { id: 'stone', kind: 'stone', x: 578, y: 352.5, z: 16, side: -1, step: [512, 350] },
    { id: 'log', kind: 'log', x: 424, y: 357.5, z: 11, side: 1, step: [380, 352] },
    { id: 'plank', kind: 'plank', x: 706, y: 268.5, z: 18, side: 1, step: [670, 292] },
    { id: 'open', kind: 'open', x: 346, y: 352, z: 0, side: 1, step: [346, 352] },
    { id: 'deck', kind: 'open', x: 706, y: 326, z: 0, side: -1, step: [706, 326] },
  ],
  spare: ['open', 'fire-right'],
  landmarks: {
    adventure: [660, 180, 96, 80], arena: [524, 200, 84, 44], tower: [416, 138, 36, 62], encounter: [402, 208, 76, 42],
    collection: [276, 180, 112, 60], almanac: [642, 306, 48, 28], journal: [146, 212, 54, 44], duels: [606, 176, 32, 34], deep: [724, 240, 52, 62],
  },
}

const TALL: Layout = {
  name: 'tall', middle: 440, quay: 0,
  far: { wave: 316, spire: 366, cay: null, orb: 398 },
  town: null,
  beyond: [{ name: 'dinghy', x: 474, y: 228, tide: 'float' }, { name: 'old-posts', x: 412, y: 224 }, { name: 'reeds', x: 348, y: 246, bend: 'reeds' }],
  flat: [{ name: 'rug', x: 366, y: 296 }],
  bunting: [],
  feast: [[402, 174]],
  cat: [386, 186],
  props: [
    { name: 'awning-back', x: 354, y: 264 }, { name: 'awning', x: 354, y: 312 },
    { name: 'crate', x: 512, y: 290, shade: [26, 6], solid: [28, 9] },
    { name: 'bollard', x: 490, y: 254, solid: [9, 4] },
    { name: 'stone', x: 496, y: 352, shade: [46, 7], solid: [46, 12] },
  ],
  ferry: { x: 486, y: 292 },
  perrin: { x: 512, y: 262 },
  fire: { x: 446, y: 304 },
  pool: { x: 388, y: 352 },
  lamps: [{ x: 446, y: 296, reach: 130, power: 1, kind: 'fire' }, { x: 409, y: 206, reach: 70, power: 0.8, kind: 'lamp' }, { x: 305, y: 206, reach: 70, power: 0.8, kind: 'lamp' }],
  places: [
    { id: 'shade', kind: 'shade', x: 385, y: 281, z: 0, side: 1, step: [385, 290] },
    { id: 'pool', kind: 'pool', x: 385, y: 338, z: 0, side: 1, step: [392, 334] },
    { id: 'fire-left', kind: 'fire', x: 385, y: 314, z: 0, side: 1, step: [385, 314] },
    { id: 'fire-right', kind: 'fire', x: 499, y: 330, z: 0, side: -1, step: [499, 330] },
    { id: 'fire-behind', kind: 'fire', x: 442, y: 264, z: 0, side: -1, step: [442, 264] },
    { id: 'kettle', kind: 'kettle', x: 442, y: 305, z: 42, side: -1, step: [442, 264] },
    { id: 'stone', kind: 'stone', x: 499, y: 352.5, z: 16, side: -1, step: [478, 336] },
  ],
  spare: ['fire-right', 'fire-left'],
  landmarks: {},
}

export const LAYOUTS = { wide: WIDE, tall: TALL }
