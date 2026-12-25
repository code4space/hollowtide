import { brush, surf } from '../engine/drums.ts'
import { flute, handBell, musicBox, pad, pluck, reed } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const ROCKING = { low: 'r - -', harp: '- 1, 2 3, 2 1,' }

export const cove: Song = {
  name: 'cove',
  bpm: 84,
  meter: 3,
  level: -1,
  room: { seconds: 2.1, dark: 0.5 },
  echo: { beats: 1.5, feedback: 0.22 },
  motif: { voice: 'box', guise: 'tide' },
  voices: {
    box: { sound: musicBox(), gain: 0, pan: -0.1, room: 0.32, echo: 0.1 },
    flute: { sound: flute(0.14), gain: -4, pan: 0.18, room: 0.42 },
    hum: { sound: reed(0.16), gain: -15, low: 55, pan: 0.3, room: 0.35, gate: 1 },
    harp: { sound: pluck({ bright: 0.35, fade: 1.3, release: 0.3 }), gain: -8, low: 50, pan: -0.3, room: 0.22 },
    low: { sound: pluck({ bright: 0.18, fade: 2.6, release: 0.3 }), gain: -3, low: 40, room: 0.08, gate: 2.4 },
    pad: { sound: pad(700, 0.9), gain: -13, low: 52, room: 0.35, wide: true },
    bell: { sound: handBell(0.8), gain: -15, pan: 0.45, room: 0.5, echo: 0.2 },
    brush: { sound: brush(), gain: -19, pan: 0.25, room: 0.2 },
    surf: { sound: surf(), gain: -21, wide: true, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'g major',
      chords: 'G . C | D | Am7 | D7 | G/B | C | D7 | G',
      parts: {
        ...ROCKING,
        box: "g4 . c5 | d5' . . | a4 . . | - c5, b4 | d5 . b4 | c5 . e5' | a4 . c5, | b4 . .",
        pad: '@',
        surf: 'x . . | . . . | - - - | - - - | x . . | . . . | - - - | - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'g major',
      chords: 'Em | Bm | C | G/B | Am7 | D7 | G | D7',
      parts: {
        ...ROCKING,
        flute: "b4 . e5 | d5 . f#5 | e5' . c5 | d5 . . | c5 . a4 | f#4 . a4 | b4 . . | a4 . -",
        hum: '@',
        bell: '- - - | - - - | - - g5 | - - - | - - - | - - - | - d5 g5, | - - -',
        brush: '- x, x,',
      },
    },
    A2: {
      bars: 8,
      scale: 'g major',
      chords: 'G . C | D | Em | C | G/D | D7 | G | G',
      parts: {
        ...ROCKING,
        box: "g4 . c5 | d5 . g5' | e5 . . | . d5, c5 | b4 . d5 | c5 . a4 | g4 . . | - - -",
        flute: '- - - | - - - | - b4, g4 | c5, . . | - - - | - - - | - d5, b4 | d5, . -',
        pad: '@',
        brush: '- x, x,',
        surf: 'x . . | . . . | - - - | - - -',
      },
    },
    C: {
      bars: 4,
      scale: 'g major',
      chords: 'C | G/B | Am7 | D7',
      parts: {
        low: 'r . .',
        harp: '- 2, 1 0, - -',
        box: 'e5 . g5, | d5 . . | c5 . e5, | d5 . -',
        hum: '@',
        bell: '- - - | - - g5, | - - - | - - a5,',
      },
    },
  },
  form: 'A B A2 C',
}
