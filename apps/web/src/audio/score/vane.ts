import { brush, gust, hat, taiko } from '../engine/drums.ts'
import { bass, flute, handBell, pad, pluck, pulse } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const HEIGHT = {
  harp: "0' 1 2 3 4 5 4 3 2' 3 4 5 6 5 4 2",
  low: 'r . . . . . q . | r . . . . . . .',
  air: '@',
  wind: 'x . . . | . . . . | . . . . | . . . .',
}

const GALE = { beat: "x x, x x, x' x, x x,", drum: "x' - - - x, - x -", strain: 'x . . . | . . . .' }

export const vane: Song = {
  name: 'vane',
  bpm: 128,
  meter: 4,
  room: { seconds: 2.6, dark: 0.3 },
  echo: { beats: 0.75, feedback: 0.4 },
  motif: { voice: 'flute', guise: 'tide' },
  voices: {
    flute: { sound: flute(0.14), gain: -2, room: 0.5, echo: 0.1 },
    harp: { sound: pluck({ bright: 0.6, fade: 1.3, release: 0.25 }), gain: -3.5, low: 52, pan: 0.35, room: 0.25, echo: 0.28 },
    air: { sound: pad(1300, 0.5), gain: -11, low: 52, room: 0.4, wide: true },
    low: { sound: bass(600), gain: -2, low: 33, room: 0.08 },
    bells: { sound: handBell(1), gain: -6, pan: -0.4, room: 0.6, echo: 0.3 },
    wind: { sound: gust(), gain: -16, wide: true, gate: 1 },
    brush: { sound: brush(), gain: -14, pan: -0.25, room: 0.2 },
    tick: { sound: hat(0.04), gain: -16, pan: 0.3 },
    beat: { sound: pulse(1700), gain: -1, pitch: 52, danger: true, room: 0.15 },
    drum: { sound: taiko(), gain: 2, danger: true, room: 0.2 },
    strain: { sound: gust(), gain: -7, danger: true, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'e mixolydian',
      chords: 'Esus2 | A | E5 | Bm7 | Dsus2 | A | Bm7 | A',
      parts: {
        ...HEIGHT,
        ...GALE,
        flute: "e5 . . . | a5 . . . | b5' . . . | f#5 . . . | . . a5 f#5 | e5 . c#5 . | d5 . . f#5 | e5 . . .",
      },
    },
    B: {
      bars: 8,
      scale: 'e mixolydian',
      chords: 'C#m7 | A | E | Bm7 | C#m7 | A | Dsus2 | D',
      parts: {
        ...HEIGHT,
        ...GALE,
        brush: '- - x - - - x x,',
        tick: '- x, - x',
        flute: "g#5 . . e5 | c#5 . e5 a5 | b5' . . g#5 | f#5 . . . | g#5 . . b5' | a5 . . e5 | f#5 . . a5 | . . . f#5",
      },
    },
    A2: {
      bars: 8,
      scale: 'e mixolydian',
      chords: 'Esus2 | A | E5 | Bm7 | Dsus2 | A | Bm7 | E5',
      parts: {
        ...HEIGHT,
        ...GALE,
        brush: '- - x - - - x x,',
        tick: '- x, - x',
        flute: "e5 . . . | a5 . . . | b5' . . . | f#5 . . . | . . a5 d5 | e5 . . a5 | f#5 . d5 . | e5 . . .",
        bells: '- - - - | - - e6, c#6, | - - - - | - - d6, b5, | - - - - | - - - - | - - - - | - b5, e6, -',
      },
    },
    C: {
      bars: 8,
      scale: 'e mixolydian',
      chords: 'Esus2 | Dsus2 | A | Bm7 | Esus2 | Dsus2 | A | Bm7',
      parts: {
        ...GALE,
        harp: "0' - 2 - 3 - 4 - 5 - 4 - 3 - 2 -",
        air: '@',
        wind: 'x . . . | . . . . | . . . . | . . . .',
        low: 'r . . . | . . . .',
        bells: 'e5 . a5 . b5 . f#5 . | . . . . - - - - | - - - - - - - - | - - - - - - - -',
        flute: "- - - - | - - - - | - - c#5 e5 | d5 . . . | - - - - | - - - - | - - e5 a5' | f#5 . . d5",
      },
    },
  },
  form: 'A B A2 C',
}
