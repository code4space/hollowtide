import { drop, frog, taiko } from '../engine/drums.ts'
import { bass, choir, glass, marimba, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const MARSH = {
  roll: '0, 2, 1, 3 1, 2,',
  low: 'r . . . . -',
}

const POND = {
  frogs: '- - - - x - | - - - - - - | - - x, - - - | - - - - - -',
  croak: '- - - - - - | - - - x - - | - - - - - - | - - - - - x,',
  drip: '- - - - - - | - x, - - - - | - - - - - - | - - - - x, -',
}

export const lanternmire: Song = {
  name: 'lanternmire',
  bpm: 160,
  meter: 6,
  room: { seconds: 2.8, dark: 0.6 },
  echo: { beats: 3, feedback: 0.3 },
  motif: { voice: 'mallet', guise: 'tide' },
  voices: {
    mallet: { sound: marimba(1.3), gain: 2, pan: -0.1, room: 0.3, echo: 0.12 },
    roll: { sound: marimba(0.8), gain: -4.5, pan: 0.3, low: 54, room: 0.2 },
    low: { sound: bass(420), gain: -4.5, low: 35, room: 0.06 },
    lamp: { sound: glass(0.12), gain: -6, pan: 0.2, room: 0.6, echo: 0.2 },
    mist: { sound: choir('oo', 0.8), gain: -13, low: 54, room: 0.5, wide: true, gate: 1 },
    frogs: { sound: frog(4), gain: -15, pan: -0.6, pitch: 78, room: 0.25 },
    croak: { sound: frog(6), gain: -16, pan: 0.65, pitch: 71, room: 0.35 },
    drip: { sound: drop(), gain: -9, pan: 0.1, pitch: 86, echo: 0.5, room: 0.5 },
    heart: { sound: taiko(), gain: -2, danger: true, room: 0.2 },
    shiver: { sound: tremolo(10.7, 1200), gain: -6.5, low: 59, danger: true, room: 0.35, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'b minor',
      chords: 'Bm | Bm | G | Em | Bm | D | Em | F#m7',
      parts: {
        ...MARSH,
        ...POND,
        mallet: `b4 . . e5 . . | f#5' . . c#5 . . | - - d5 c#5 b4 . | - b4, - g4 . .
          | b4 . . e5 . . | f#5 . . a5' . . | g5 . e5 b4 . . | c#5 . . . . .`,
        mist: '@',
        heart: "x' - - x, - -",
        shiver: '@r',
      },
    },
    B: {
      bars: 8,
      scale: 'b minor',
      chords: 'G | D | Em | Bm | G | A | F#m | F#m',
      parts: {
        ...MARSH,
        frogs: POND.frogs,
        lamp: `d5 . . . . b4 | a4 . . . . . | g4 . . b4 . e5 | d5 . . . . .
          | d5 . . . . g5 | e5 . . c#5 . . | c#5 . . a4 . . | f#4 . . . . .`,
        mist: '@',
        heart: "x' - - x, - -",
        shiver: '@r',
      },
    },
    C: {
      bars: 8,
      scale: 'b minor',
      chords: 'Bm | Bm | G | Em | G | A | Bm | F#m7',
      parts: {
        ...MARSH,
        ...POND,
        mallet: `b4 . . e5 . . | f#5' . . c#5 . . | - - d5 c#5 b4 . | - e5, - b4 . .
          | d5 . . g5' . . | e5 . . c#5 . a4 | b4 . . . . . | - - - - - -`,
        lamp: '- - - - - - | - - - f#4 . . | g4 . . . . . | . . . - - - | b4 . . . . . | a4 . . . . . | f#4 . . . . . | e4 . . . . .',
        heart: "x' - x, x - x,",
        shiver: '@r',
      },
    },
    D: {
      bars: 4,
      scale: 'b minor',
      chords: 'Em | A | D | F#m7',
      parts: {
        frogs: '- - x - - - | - - - - x, -',
        croak: '- - - - x - | - x, - - - -',
        drip: 'x, - - - - - | - - - x, - -',
        roll: '0, - - 2, - -',
        low: 'r . . . . .',
        lamp: 'b5, . . f#5, . . | e5, . . a5, . . | . . . . . . | - - - - - -',
        heart: "x' - - x, - -",
        shiver: '@r',
      },
    },
  },
  form: 'A B C D',
}
