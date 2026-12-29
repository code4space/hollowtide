import { taiko, wood } from '../engine/drums.ts'
import { bowed, brass, drone, flute, handBell, musicBox, pad } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const WORKS = { gears: 'x, - x, x - x,', chain: '- - - x, - -', sheet: '@' }

/** Clockwork above the clouds. The box has lost teeth, so the tune has holes, and once the brass remembers how it went. */
export const orrery: Song = {
  name: 'orrery',
  bpm: 138,
  meter: 6,
  level: -1,
  room: { seconds: 3.6, dark: 0.4 },
  echo: { beats: 3, feedback: 0.32 },
  motif: { voice: 'horn', guise: 'tide' },
  voices: {
    box: { sound: musicBox(), gain: 0, pan: -0.15, room: 0.45, echo: 0.16 },
    horn: { sound: brass(1300), gain: -6, pan: 0.2, room: 0.6 },
    wind: { sound: flute(0.4), gain: -13, pan: 0.45, room: 0.8, echo: 0.2 },
    sheet: { sound: pad(1000, 0.9), gain: -11, low: 52, room: 0.45, wide: true, gate: 1 },
    low: { sound: bowed(500), gain: -8, low: 40, room: 0.25, gate: 1 },
    deep: { sound: drone(0.8, 1.8), gain: -7, low: 28 },
    gears: { sound: wood(), gain: -17, pitch: 81, pan: -0.45, room: 0.2 },
    chain: { sound: handBell(0.2), gain: -21, pitch: 88, pan: 0.5, room: 0.4 },
    thunder: { sound: taiko(), gain: -8, room: 0.6 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'e dorian',
      chords: 'Em | A | Em | A | G | D | A | Em',
      parts: {
        ...WORKS,
        // where a tooth is missing, the box is silent
        box: "e5 . a5 - - f#5 | . . e5 c#5 . . | e5 . - b5' . f#5 | - - e5 . . . | d5 . g5 - - b5 | a5 . - f#5 . . | e5 . c#5 . - a4 | b4 . . - - -",
        low: 'r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . .',
        thunder: 'x, - - - - - | - - - - - - | - - - - - - | - - - - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'e dorian',
      chords: 'Em | G | D | A | Em | G | A | Bm',
      parts: {
        ...WORKS,
        horn: 'e4 . . a4 . . | b4 . . . f#4 . | f#4 . . a4 . . | e4 . . . . . | e4 . . g4 . . | b4 . . . d5 . | c#5 . . a4 . . | b4 . . . . -',
        wind: '- - - - - - | - - - - - - | - - - - - - | e5 . . . . . | . . . - - - | - - - - - - | - - - - - - | f#5 . . . . .',
        box: '- - - - - - | - - - - b5 a5 | - - - - - - | - - - c#6 - a5 | - - - - - - | - - - - g5 b5 | - - - - - - | - - - - - -',
        deep: 'r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . . | r . . . . .',
        thunder: 'x - - - - - | - - - - - - | - - - x, - - | - - - - - -',
      },
    },
    C: {
      bars: 8,
      scale: 'e dorian',
      chords: 'G | A | Em | Em | G | A | Em | Em',
      parts: {
        gears: 'x, - - x, - -',
        sheet: '@',
        box: "b5 . g5 - - d5 | c#6' . a5 - - - | b5 . - - g5 . | e5 . . - - - | d5 . g5 - - - | e5 . a5 - - c#6 | b5 . . . . . | - - - e5 - -",
        horn: '- - - - - - | - - - - - - | e4 . . a4 . . | b4 . . f#4 . . | g4 . . . . . | a4 . . . . . | b4 . . . . . | . . . - - -',
        wind: 'g4 . . . . . | a4 . . . . . | . . . - - - | - - - - - - | b4 . . . . . | c#5 . . . . . | . . . - - - | - - - - - -',
        deep: 'r . . . . . | r . . . . . | r . . . . . | . . . . . . | r . . . . . | r . . . . . | r . . . . . | . . . . . .',
      },
    },
  },
  form: 'A B C',
}
