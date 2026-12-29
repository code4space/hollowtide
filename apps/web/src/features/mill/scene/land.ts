// The ground plan, shared by the painters in art/ and the scene

// The harbour's sky and water count on this horizon
export const HORIZON = 200
// Below it the dock hangs on its ropes
export const EDGE = 372
export const FLOOR_DEEP = 120

export interface Wheel { x: number; y: number; radius: number }
// Which way the axle runs into the picture
export const AXLE = { x: 17, y: -8 } as const

export interface Land {
  name: 'wide' | 'tall'
  middle: number
  // Part of the world that is painted
  left: number
  width: number
  // Back edge of the quay and of the planks in front
  back: number
  planks: number
  // The race, on the back edge and on the planks
  race: { back: readonly [number, number]; front: readonly [number, number] }
  wheel: Wheel
}

export const WIDE_LAND: Land = {
  name: 'wide', middle: 440, left: 0, width: 880, back: 246, planks: 330,
  race: { back: [454, 676], front: [438, 694] }, wheel: { x: 562, y: 270, radius: 84 },
}
export const TALL_LAND: Land = {
  name: 'tall', middle: 440, left: 290, width: 300, back: 276, planks: 334,
  race: { back: [432, 566], front: [424, 578] }, wheel: { x: 494, y: 296, radius: 57 },
}

const share = ({ back, planks }: Land, y: number) => (y - back) / (planks - back)
export const leftBank = (land: Land, y: number) => land.race.back[0] + (land.race.front[0] - land.race.back[0]) * share(land, y)
export const rightBank = (land: Land, y: number) => land.race.back[1] + (land.race.front[1] - land.race.back[1]) * share(land, y)
