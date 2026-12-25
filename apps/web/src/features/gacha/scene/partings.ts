import type { NatureId } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'

// How somebody leaves the glade
export interface Parting {
  acts: readonly ActName[]
  // Seconds of the acts, then of the way
  waits: number
  lasts: number
  // Into the hollow, or a side of the view
  to: 'left' | 'right' | 'hollow'
  gait: 'walk' | 'run'
  // Leaps on its way
  hops?: number
  // Looks back once more
  back?: number
  // The bait goes with it
  steals?: true
}

export const TO_HARBOUR: Parting = { acts: [], waits: 0, lasts: 1.1, to: 'right', gait: 'run' }

const PARTINGS: Record<NatureId, Parting> = {
  sleepy: { acts: ['yawn'], waits: 1, lasts: 3, to: 'right', gait: 'walk' },
  shy: { acts: ['shrink'], waits: 0.5, lasts: 0.7, to: 'hollow', gait: 'run' },
  playful: { acts: ['bounce'], waits: 0.7, lasts: 1.7, to: 'right', gait: 'run', hops: 4 },
  mischievous: { acts: ['snicker'], waits: 0.8, lasts: 1.1, to: 'left', gait: 'run', steals: true },
  curious: { acts: ['scan'], waits: 1, lasts: 2.5, to: 'left', gait: 'walk' },
  protective: { acts: ['nod'], waits: 0.8, lasts: 2.7, to: 'right', gait: 'walk' },
  affectionate: { acts: ['gaze'], waits: 1, lasts: 2.8, to: 'right', gait: 'walk', back: 0.45 },
}
export const partingOf = (nature: NatureId | null) => PARTINGS[nature ?? 'curious']
