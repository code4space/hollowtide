import type { Call } from '../names.ts'

/** How a feeling bends a voice. */
export interface Mood {
  /** Semitones. */
  pitch: number
  pace: number
  /** Semitones gained over each syllable. */
  tilt: number
  /** Semitones gained at the end of the phrase. */
  lift: number
  grit: number
  breath: number
  /** Muffled above this share of the usual top. */
  dull: number
  /** Share of the melody within its syllables. */
  glide: number
}

const calm: Mood = { pitch: 0, pace: 1, tilt: 0, lift: 0, grit: 0, breath: 0, dull: 1, glide: 1 }

export const MOODS: Record<Call, Mood> = {
  idle: calm,
  happy: { ...calm, pitch: 2, pace: 1.15, tilt: 1.5 },
  curious: { ...calm, pitch: 1, lift: 5 },
  sleepy: { ...calm, pitch: -3, pace: 0.7, tilt: -2, breath: 0.14, dull: 0.3 },
  attack: { ...calm, pitch: -1, pace: 1.2, tilt: -4, grit: 2 },
  skill: { ...calm, grit: 0.4 },
  hurt: { ...calm, pitch: 5, pace: 1.35, tilt: -8, grit: 1.2, breath: 0.1 },
  faint: { ...calm, pitch: 1, pace: 0.9, tilt: -8, breath: 0.18, dull: 0.55, glide: 0.25 },
  grow: { ...calm, pitch: 1, tilt: 1 },
}
