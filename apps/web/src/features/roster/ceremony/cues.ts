import type { SoundName } from '../../../audio/AudioManager'
import type { ElementLook } from '../../../stage/looks'
import { PROLOGUE } from './prologue'
import { BEATS, FIRST_NEWS, NAMED, SWAPS } from './timeline'

export interface Cue { at: number; sound: SoundName | 'jingle'; pitch?: number }

// Each last form is heard once like nobody else
const FINALES: Record<string, readonly Cue[]> = {
  rotinoo: [{ at: BEATS.land + 0.1, sound: 'breath', pitch: 0.7 }, { at: BEATS.land + 0.9, sound: 'heal', pitch: 0.8 }],
  telescopard: [...Array.from({ length: 8 }, (_, index): Cue => ({ at: BEATS.swap + 0.21 * (index + 1), sound: 'starSet', pitch: 0.9 + index * 0.07 })), { at: BEATS.land, sound: 'ringWhole' }],
  nyumbra: [{ at: BEATS.swap + 0.7, sound: 'breath', pitch: 0.6 }, { at: BEATS.land + 0.12, sound: 'lamp', pitch: 0.7 }],
}

// Still water, somebody who stands up, and steps
export const prologueCuesOf = (sprite: string, begins: number): Cue[] => [
  { at: 0.15, sound: 'drop', pitch: 0.7 },
  { at: PROLOGUE.rise, sound: 'splash', pitch: 0.7 },
  { at: PROLOGUE.walk, sound: 'riser' },
  ...[0, 0.5, 1].map((after, index): Cue => ({ at: PROLOGUE.walk + after, sound: 'step', pitch: 0.7 + index * 0.1 })),
  ...(FINALES[sprite] ?? []).map((cue) => ({ ...cue, at: cue.at + begins })),
]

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
