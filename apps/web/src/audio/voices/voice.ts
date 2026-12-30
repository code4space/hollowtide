import type { Wave } from '../engine/dsp.ts'

/** Two sines, one bending the other: bells, glass, brass plates. */
export interface Metal {
  ratio: number
  /** Brightness at the strike. */
  index: number
}

/** `air` is plain noise, `grain` is noise that follows the pitch. */
export type Source = Wave | Metal | 'air' | 'grain'

/** Lists such as glide and swell are spread evenly over the length. */
export interface Syllable {
  /** Seconds. */
  length: number
  /** Semitones from the speaking pitch. */
  glide: number[]
  swell: number[]
  /** Jumps from step to step. */
  stepped?: boolean
  /** Dies away like something struck. */
  ring?: boolean
  /** Seconds until the next syllable starts. */
  step?: number
  wave?: Source
  /** Opening of the mouth, as shares of the throat. */
  mouth?: number[]
  /** Chopped loudness: times a second, depth, looseness. */
  flutter?: readonly [rate: number, depth: number, loose?: number]
  /** Moving pitch: times a second, semitones. */
  wobble?: readonly [rate: number, depth: number, kind?: 'sway' | 'trill' | 'loose']
  /** Share of air. */
  breath?: number
  loud?: number
}

/** Phrases that a creature has for each call. */
export interface Calls {
  idle: [string, string, string]
  happy: string
  attack: string
  skill: string
  curious?: string
  sleepy?: string
  hurt?: string
  faint?: string
  grow?: string
}

/**
 * One animal. Phrases are syllable names in a row:
 *   a      say it              a+5 a-3   semitones up or down
 *   a' a,  loud, soft          a~ a;     long, short
 *   a/b    both at once        -         rest
 */
export interface Voice extends Calls {
  /** Speaking pitch in Hz. */
  pitch: number
  wave: Source
  /** Resonance of the open mouth in Hz. */
  throat?: number
  /** A second wave: source, semitones away, share. */
  under?: readonly [Source, number, number]
  /** Several notes at once, in semitones. */
  chord?: number[]
  /** Seconds between syllables. */
  gap?: number
  /** Pace of speech, 1 is as written. */
  pace?: number
  grit?: number
  /** Muffled above this many Hz. */
  dull?: number
  /** Lets through what lies deeper than usual, down to this many Hz. */
  bottom?: number
  breath?: number
  bits?: number
  hold?: number
  room?: number
  /** Loudness offset in dB. */
  loud?: number
  /** Heard twice, crossing over, or with its echo ahead. */
  sides?: 'twice' | 'across' | 'ahead'
  sounds: Record<string, Syllable>
}

/** A second way to use the same throat. */
export interface Take {
  /** Semitones. */
  pitch?: number
  pace?: number
  wave?: Source
  under?: Voice['under']
  chord?: number[]
  /** Share of the usual throat. */
  throat?: number
  grit?: number
  dull?: number
  breath?: number
  bits?: number
  hold?: number
  room?: number
  loud?: number
  wobble?: Syllable['wobble']
  /** Extra syllables and phrases around every call. */
  sounds?: Record<string, Syllable>
  before?: string
  after?: string
  sides?: Voice['sides']
}

export interface Family {
  forms: Record<string, Voice>
  own?: Take
}

export type Change = Partial<Omit<Voice, 'sounds'>> & { sounds?: Voice['sounds'] }

/** The same animal, later in life. */
export const grown = (young: Voice, change: Change): Voice => ({ ...young, ...change, sounds: { ...young.sounds, ...change.sounds } })

/** The family voice as one of its members would use it. */
export function retake(voice: Voice, { pitch = 0, pace = 1, throat = 1, sounds, before, after, wobble, ...rest }: Take): Voice {
  const wrap = (phrase: string) => [before, phrase, after].filter(Boolean).join(' ')
  const { idle, happy, attack, skill, curious, sleepy, hurt, faint, grow } = voice
  const swayed = wobble && Object.fromEntries(Object.entries(voice.sounds).map(([name, sound]) => [name, { ...sound, wobble }]))
  return {
    ...voice,
    ...rest,
    pitch: voice.pitch * 2 ** (pitch / 12),
    pace: (voice.pace ?? 1) * pace,
    throat: voice.throat && voice.throat * throat,
    sounds: { ...voice.sounds, ...swayed, ...sounds },
    idle: [wrap(idle[0]), wrap(idle[1]), wrap(idle[2])],
    happy: wrap(happy),
    attack: wrap(attack),
    skill: wrap(skill),
    curious: curious && wrap(curious),
    sleepy: sleepy && wrap(sleepy),
    hurt: hurt && wrap(hurt),
    faint: faint && wrap(faint),
    grow: grow && wrap(grow),
  }
}
