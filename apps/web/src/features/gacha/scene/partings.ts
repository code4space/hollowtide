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

// Share of the way's time in which it stands and looks back
export const LOOKS_BACK = [0.4, 0.62] as const

export const TO_HARBOUR: Parting = { acts: [], waits: 0, lasts: 1.1, to: 'right', gait: 'run' }

const PARTINGS: Record<NatureId, Parting> = {
  sleepy: { acts: ['yawn'], waits: 1, lasts: 3.4, to: 'right', gait: 'walk', back: 0.4 },
  shy: { acts: ['shrink'], waits: 0.5, lasts: 0.7, to: 'hollow', gait: 'run' },
  playful: { acts: ['bounce'], waits: 0.7, lasts: 1.7, to: 'right', gait: 'run', hops: 4 },
  mischievous: { acts: ['tilt'], waits: 0.8, lasts: 2, to: 'left', gait: 'run', back: 0.34, steals: true },
  curious: { acts: ['scan'], waits: 1, lasts: 3, to: 'left', gait: 'walk', back: 0.42 },
  protective: { acts: ['bow'], waits: 1, lasts: 3, to: 'right', gait: 'walk', back: 0.46 },
  affectionate: { acts: ['gaze'], waits: 1, lasts: 2.8, to: 'right', gait: 'walk', back: 0.45 },
}
export const partingOf = (nature: NatureId | null) => PARTINGS[nature ?? 'curious']
