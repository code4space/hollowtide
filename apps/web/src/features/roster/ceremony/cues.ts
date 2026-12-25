import type { SoundName } from '../../../audio/AudioManager'
import type { ElementLook } from '../../../stage/looks'
import { BEATS, FIRST_NEWS, NAMED, SWAPS } from './timeline'

export interface Cue { at: number; sound: SoundName | 'jingle'; pitch?: number }

// What is heard, and when
export function cuesOf({ call, land }: Pick<ElementLook, 'call' | 'land'>, news: number): Cue[] {
  return [
    { at: 0.1, sound: call, pitch: 0.8 },
    { at: BEATS.light, sound: 'evolve' },
    ...SWAPS.map((at, index): Cue => ({ at, sound: 'step', pitch: 0.6 + index * 0.08 })),
    { at: BEATS.land, sound: land, pitch: 0.9 },
    { at: BEATS.land, sound: 'hit', pitch: 0.7 },
    { at: NAMED, sound: 'jingle' },
    { at: BEATS.land + 1, sound: 'roar' },
    ...Array.from({ length: news }, (_, index): Cue => ({ at: FIRST_NEWS + index * 0.42, sound: 'select', pitch: 1 + index * 0.12 })),
  ]
}
