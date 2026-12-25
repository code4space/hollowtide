import { drop, taiko } from '../engine/drums.ts'
import { choir, drone, glass, handBell, pad, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const DEPTH = { sheet: '@', far: '@1+2+3' }
const PRESSURE = { heart: "x' x, - - - - - -", held: '@r' }

export const stillwater: Song = {
  name: 'stillwater',
  bpm: 58,
  meter: 4,
  level: -1.5,
  room: { seconds: 4.6, dark: 0.35 },
  echo: { beats: 1.5, feedback: 0.45 },
  motif: { voice: 'glass', guise: 'mirrored' },
  voices: {
    glass: { sound: glass(), gain: 0, pan: -0.1, room: 0.55, echo: 0.12 },
    sheet: { sound: pad(1500, 1.4), gain: -7.5, low: 53, room: 0.5, wide: true, gate: 1 },
    far: { sound: choir('oo', 1.2), gain: -14, low: 65, room: 0.9, wide: true, gate: 1 },
    deep: { sound: drone(1.2, 2.4), gain: -3.5, low: 33, room: 0.1 },
    drops: { sound: drop(), gain: -2, low: 81, pan: 0.5, room: 0.5, echo: 0.6 },
    pin: { sound: handBell(1.2), gain: -5, pan: 0.35, room: 0.8, echo: 0.3 },
    heart: { sound: taiko(), gain: 3, danger: true, room: 0.35 },
    held: { sound: tremolo(7.7, 1500), gain: -3, low: 48, danger: true, room: 0.5, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'a minor',
      chords: 'Fmaj7 | Fmaj7 | Em7 | Em7 | Fmaj7 | G6 | Am7 | Esus4',
      parts: {
        ...DEPTH,
        ...PRESSURE,
        glass: "a5' . . e5 | d5 . . g5 | . . . . | - - b4 d5 | c5 . . a4 | b4 . . e5 | . . . d5 | b4 . . .",
        deep: 'r . . . | . . . . | r . . . | . . . . | r . . . | r . . . | r . . . | r . . .',
        drops: '- - - - - 2, - - | - - 0, - - - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'a minor',
      chords: 'Dm7 | Am7 | Fmaj7 | C/E | Dm7 | Em7 | Fmaj7 | Fmaj7',
      parts: {
        ...DEPTH,
        ...PRESSURE,
        glass: "f5 . e5 . | c5 . . . | a4 . c5 e5 | g5' . . . | f5 . . a5' | g5 . . d5 | e5 . . . | . . - -",
        deep: 'r . . . | r . . . | r . . . | r . . . | r . . . | r . . . | r . . . | . . . .',
        drops: '- 1, - - - - - - | - - - - - - 2, -',
        pin: '- - - - | - - - e6, | - - - - | - - - - | - - - - | - - - - | - - a5, e5, | d5, . . g5,',
      },
    },
  },
  form: 'A B',
}
