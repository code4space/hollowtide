import type { Pose, Rig, Swap } from './rig.ts'

// What one family shares: an accessory for close friends, and a look for the Soulbound
export interface Outfit {
  // Every form that wears it
  ids: string[]
  // Sculpted around a head of radius 1, centre 0, looking towards +z
  wear?: (rig: Rig, pose: Pose) => void
  // Colours of its paints, each with the one that takes its place
  skin?: Swap
}
export type Layer = 'body' | 'worn'
