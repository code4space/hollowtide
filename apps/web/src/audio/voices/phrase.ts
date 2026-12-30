import type { Call } from '../names.ts'
import type { Voice } from './voice.ts'

export interface Spoken {
  name: string
  /** Semitones. */
  steps: number
  loud: number
  stretch: number
}

const TOKEN = /^([a-z])([+-]\d+)?([',~;]*)$/

function word(text: string, phrase: string): Spoken {
  const match = TOKEN.exec(text)
  if (!match) throw new Error(`Cannot say "${text}" in "${phrase}"`)
  const marks = match[3]!
  return {
    name: match[1]!,
    steps: Number(match[2] ?? 0),
    loud: marks.includes("'") ? 1.4 : marks.includes(',') ? 0.5 : 1,
    stretch: marks.includes('~') ? 1.7 : marks.includes(';') ? 0.6 : 1,
  }
}

/** Syllables in order. An empty beat is a rest. */
export const parse = (phrase: string): Spoken[][] =>
  phrase.trim().split(/\s+/).map((beat) => (beat === '-' ? [] : beat.split('/').map((text) => word(text, phrase))))

/** The first syllable from its throat. */
function usual({ idle, sounds }: Voice) {
  const letters = idle.join(' ').match(/[a-z]/g)!
  return letters.find((letter) => sounds[letter]?.wave === undefined) ?? letters[0]!
}

/** What it says when nothing special was written. */
function plain(voice: Voice, call: 'curious' | 'sleepy' | 'hurt' | 'faint' | 'grow') {
  const first = usual(voice)
  return {
    curious: `${first} ${first}+3~`,
    sleepy: `${first}~ ${first}-4,`,
    hurt: `${first}' ${first}-3;`,
    faint: `${first}+3 ${first}-3~,`,
    grow: `${first} ${first}+4 ${first}+7 ${first}+12~'`,
  }[call]
}

export function phraseOf(voice: Voice, call: Call, variant: number) {
  if (call === 'idle') return voice.idle[variant % voice.idle.length]!
  if (call === 'happy' || call === 'attack' || call === 'skill') return voice[call]
  return voice[call] ?? plain(voice, call)
}
