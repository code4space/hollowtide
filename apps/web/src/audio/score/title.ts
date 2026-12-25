import { drone, flute, musicBox, pad, pluck } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

export const title: Song = {
  name: 'title',
  bpm: 72,
  meter: 4,
  level: -1.5,
  room: { seconds: 3.4, dark: 0.45 },
  echo: { beats: 1.5, feedback: 0.35 },
  motif: { voice: 'box', guise: 'tide' },
  voices: {
    box: { sound: musicBox(), gain: 1, pan: 0.12, room: 0.45, echo: 0.22 },
    twin: { sound: musicBox(), gain: -6, pan: -0.45, room: 0.7, echo: 0.3 },
    pad: { sound: pad(1000, 0.9), gain: -10.5, low: 54, room: 0.4, wide: true },
    drone: { sound: drone(), gain: -8, room: 0.15, gate: 1.08 },
    voice: { sound: flute(0.16), gain: -7, pan: -0.25, room: 0.7 },
    harp: { sound: pluck({ bright: 0.35, fade: 2.2, release: 0.6 }), gain: -10.5, pan: 0.4, low: 57, room: 0.5 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd major',
      chords: 'D G | A | Em7 | D | Bm7 | G | Em7 | A',
      parts: {
        box: `d5 . g5 . | a5 . e5 . | . . . . | - - a4, d5
          | f#5 . . d5 | b4 . d5 . | e5 . . . | . . - -`,
        pad: '@',
        drone: "d2' . . . | . . . . | . . . . | . . . .",
      },
    },
    B: {
      bars: 8,
      scale: 'd major',
      chords: 'Bm7 | G | D | A | Bm7 | G | Em7 | A',
      parts: {
        box: `f#5 . . e5 | d5 . b4 . | a4 . d5 . | e5 . . .
          | f#5 . a5 . | b5' . . a5 | g5 . f#5 . | e5 . . .`,
        voice: `- - - - | - - g4 . | f#4 . . . | . . e4 .
          | d4 . f#4 . | g4 . . . | b4 . . . | a4 . . .`,
        harp: '0 1 2 3 4 3 2 1',
        pad: '@',
        drone: "d2' . . . | . . . . | . . . . | . . . .",
      },
    },
    C: {
      bars: 4,
      scale: 'd major',
      chords: 'D G | A | Em7 | A',
      parts: {
        box: "d5 . g5 . | a5' . e5 . | . . . . | . . - -",
        twin: '- - - - d6, . g6, . | - - a6, . e6, . . . | - - - - b5, . g5, . | e5, . . . - - - -',
        voice: '- - d4 . | e4 . . . | . . g4 . | e4 . . -',
        harp: '0 1 2 3 4 3 2 1 | % | 0 - 2 - 4 - 2 - | 0 - - - - - - -',
        pad: '@',
        drone: "d2' . . . | . . . . | . . . . | . . . .",
      },
    },
  },
  form: 'A B C',
}
