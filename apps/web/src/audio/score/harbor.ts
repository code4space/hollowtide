import { brush, surf } from '../engine/drums.ts'
import { flute, pad, pluck, reed } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const WALTZ = { low: 'r - -', strum: '- * *,' }

export const harbor: Song = {
  name: 'harbor',
  bpm: 112,
  meter: 3,
  swing: 0.06,
  level: -0.5,
  room: { seconds: 1.7, dark: 0.45 },
  motif: { voice: 'reed', guise: 'tide' },
  voices: {
    reed: { sound: reed(), gain: 0, pan: -0.12, room: 0.28 },
    flute: { sound: flute(), gain: -3, pan: 0.2, room: 0.4 },
    hum: { sound: reed(0.12), gain: -14, low: 55, pan: 0.35, room: 0.35, gate: 1 },
    strum: { sound: pluck({ bright: 0.3, fade: 0.9, release: 0.2 }), gain: -6, low: 55, pan: 0.3, room: 0.2, gate: 0.8 },
    low: { sound: pluck({ bright: 0.2, fade: 2.4, release: 0.25 }), gain: -1, low: 40, room: 0.08, gate: 2.2 },
    pad: { sound: pad(800, 0.8), gain: -14, low: 52, room: 0.3, wide: true },
    brush: { sound: brush(), gain: -14, pan: -0.3, room: 0.15 },
    surf: { sound: surf(), gain: -19, wide: true, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'g major',
      chords: 'G . D7 | D/F# | Am7 | Am7 | G/B | C | Am7 | D7',
      parts: {
        ...WALTZ,
        reed: "g4 . c5 | d5' . . | a4 . . | . b4 c5 | d5 . b4 | e5' . d5 | c5 . b4 | a4 . -",
        surf: 'x . . | . . . | . . . | - - -',
      },
    },
    A2: {
      bars: 8,
      scale: 'g major',
      chords: 'G . D7 | G/B | C | C | G/D | D7 | G | G',
      parts: {
        ...WALTZ,
        reed: "g4 . c5 | d5 . g5' | e5 . . | . d5 c5 | b4 . d5 | c5 b4 a4 | g4 . . | . - -",
        brush: '- x x,',
        pad: '@',
        surf: '- - - | x . . | . . . | . . .',
      },
    },
    B: {
      bars: 8,
      scale: 'g major',
      chords: 'Em | Bm/D | C | C | Am | Am7/G | D/F# | D7',
      parts: {
        ...WALTZ,
        flute: "b4 . e5 | f#5 . d5 | e5' . . | . d5 b4 | c5 . e5 | a5' . g5 | f#5 . . | . e5 d5",
        hum: '@',
        brush: '- x x,',
      },
    },
    B2: {
      bars: 8,
      scale: 'g major',
      chords: 'Em | Bm/D | C | G/B | Am7 | D7 | G | D7',
      parts: {
        ...WALTZ,
        flute: "b4 . e5 | f#5 . d5 | g5' . e5 | d5 . b4 | c5 e5 a5' | f#5 . c5 | b4 . . | a4 . -",
        hum: '@',
        brush: '- x x,',
        surf: 'x . . | . . . | . . . | - - -',
      },
    },
    C: {
      bars: 8,
      scale: 'g major',
      chords: 'G . D7 | D/F# | Am7 | C | G/B | D7 | G | D7',
      parts: {
        ...WALTZ,
        reed: "g4 . c5 | d5' . . | a4 . . | . c5 e5 | d5 . b4 | c5 b4 a4 | g4 . . | - - -",
        flute: "- - - | - f#5 a5 | g5 . e5 | . - - | - g5 b5' | a5 . f#5 | d5 . . | . - -",
        brush: '- x x,',
        pad: '@',
        surf: '- - - | x . . | . . . | . . .',
      },
    },
  },
  form: 'A A2 B B2 C',
}
