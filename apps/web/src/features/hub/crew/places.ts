export type PlaceKind = 'fire' | 'kettle' | 'pool' | 'shade' | 'stone' | 'log' | 'top' | 'net' | 'plank' | 'edge' | 'open'

export interface Place {
  id: string
  kind: PlaceKind
  x: number
  y: number
  // Height above the floor
  z: number
  // Which way it faces when it settles, 1 is right
  side: 1 | -1
  back?: boolean
  // Where it leaves the floor
  step: readonly [number, number]
}

// A body is about 66 by 73
const [NEAR_X, NEAR_Y] = [56, 66]

// Two who stood here would have a face on a back
export const clash = (a: Place, b: Place) => Math.abs(a.x - b.x) < NEAR_X && Math.abs(a.y - a.z - b.y + b.z) < NEAR_Y
