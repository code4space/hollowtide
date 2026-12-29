import { drop } from '../engine/drums.ts'
import { celesta, choir, drone, pad, reed, towerBell } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const UNDER = { sheet: '@', drops: '- - - - - 1, - - | - - - - - - - - | - - 0, - - - - - | - - - - - - - 2,' }

/** Down a flooded stair, one lamp at a time. The tune goes down four steps and never quite arrives. */
export const stair: Song = {
  name: 'stair',
  bpm: 54,
  meter: 4,
  level: -1.5,
  room: { seconds: 4.8, dark: 0.55 },
  echo: { beats: 1.5, feedback: 0.42 },
  motif: { voice: 'lamp', guise: 'mirrored' },
  voices: {
    lamp: { sound: celesta(1.4), gain: 0, pan: -0.15, room: 0.6, echo: 0.22 },
    warmth: { sound: reed(0.35), gain: -13, low: 57, pan: 0.2, room: 0.5, gate: 1 },
    sheet: { sound: pad(700, 1.5), gain: -8, low: 47, room: 0.45, wide: true, gate: 1 },
    deep: { sound: drone(1.4, 2.6), gain: -5, low: 30, room: 0.1 },
    bell: { sound: towerBell(1.4), gain: -9, pan: 0.1, room: 0.9 },
    voice: { sound: choir('oo', 0.6), gain: -7, pan: 0.3, room: 0.8, echo: 0.1 },
    drops: { sound: drop(), gain: -5, low: 81, pan: 0.5, room: 0.6, echo: 0.6 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'b minor',
      chords: 'Bm9 | Bm9 | Gmaj7 | Gmaj7 | Em7 | Bm | A6 | F#m7',
      parts: {
        ...UNDER,
        lamp: "b4' . f#4 . | e4 . . a4 | . . - - | - - d5 b4 | g4 . . b4 | f#4 . . . | e4 . c#4 . | . . - -",
        warmth: '- - - - | - - - - | b3 . . . | . . . . | - - - - | d4 . . . | c#4 . . . | . . - -',
        deep: 'r . . . | . . . . | r . . . | . . . . | r . . . | r . . . | r . . . | r . . .',
        bell: "b2' . . . | - - - - | - - - - | - - - - | b2 . . . | - - - - | - - - - | - - - -",
      },
    },
    B: {
      bars: 8,
      scale: 'b minor',
      chords: 'Gmaj7 | D | Em7 | Bm | Gmaj7 | A6 | Bm9 | Bm9',
      parts: {
        ...UNDER,
        voice: 'b4 . . a4 | f#4 . . . | g4 . e4 . | f#4 . . . | b4 . . d5 | c#5 . . a4 | b4 . . . | . . - -',
        lamp: '- - - d5 | . . a4 . | - - - b4 | . . . . | - - d5 f#5 | e5 . . . | - - f#5 d5 | b4 . . .',
        warmth: 'd4 . . . | . . . . | e4 . . . | d4 . . . | d4 . . . | e4 . . . | f#4 . . . | . . - -',
        deep: 'r . . . | r . . . | r . . . | r . . . | r . . . | r . . . | r . . . | . . . .',
        bell: "- - - - | d3 . . . | - - - - | - - - - | - - - - | - - - - | b2' . . . | - - - -",
      },
    },
  },
  form: 'A B',
}
