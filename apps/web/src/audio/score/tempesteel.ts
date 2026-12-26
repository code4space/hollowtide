import { crash, gust, hat, snare, taiko, tom } from '../engine/drums.ts'
import { bass, bowed, brass, choir, drone, flute, glass, pad, pluck, pulse, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// Rain on tin, and a wire that hums between two rods
const SKY = {
  wires: '0 2 1 3 2 4 3 5 4 3 2 4 1 3 2 1',
  rain: 'x, x, x - x, - x, x,',
  low: 'r . . . . . r q',
  deep: '@r',
  wind: 'x . . . | . . . . | . . . . | . . . .',
}
// Short, short, short, long: now somebody has heard it
const CHASE = {
  drum: "x' x x x' - - x - x' x x x' - x - x",
  run: "r' r o r r' r q r r' r o r q r o q",
}
const STORM = {
  snare: "- - - - x' - - - - - - - x' - x x",
  shiver: '@',
}

/** Its call goes out alone. In the second layer the horns give it back, in the third the whole sky does. */
export const tempesteel: Song = {
  name: 'tempesteel',
  bpm: 132,
  meter: 4,
  level: 0.5,
  room: { seconds: 3, dark: 0.4 },
  echo: { beats: 1.5, feedback: 0.38 },
  motif: { voice: 'far', guise: 'tide' },
  voices: {
    call: { sound: pulse(1500), gain: -2.5, pan: -0.2, room: 0.45, echo: 0.3, gate: 0.55 },
    glint: { sound: glass(0.02), gain: -7, pan: 0.25, room: 0.55, echo: 0.35, gate: 0.6 },
    far: { sound: flute(0.2), gain: -3.5, pan: 0.15, room: 0.55, echo: 0.1 },
    wires: { sound: pluck({ bright: 0.5, fade: 0.9, release: 0.15 }), gain: -8.5, low: 52, pan: 0.35, room: 0.25, echo: 0.15 },
    bed: { sound: pad(800, 0.7), gain: -10.5, low: 47, wide: true, room: 0.4 },
    low: { sound: bass(560), gain: -2, low: 28, room: 0.04, gate: 0.9 },
    deep: { sound: drone(0.8, 1.6), gain: -8, low: 28 },
    rain: { sound: hat(0.035), gain: -17, pan: -0.35, room: 0.15 },
    wind: { sound: gust(), gain: -13, wide: true, gate: 1 },
    roll: { sound: tom(), gain: -7, pitch: 45, pan: 0.2, room: 0.5 },
    answer: { sound: brass(1800), gain: -2.5, danger: true, pan: 0.25, room: 0.35, echo: 0.12, gate: 0.6 },
    run: { sound: bowed(1500), gain: -4.5, low: 40, danger: true, room: 0.12, gate: 0.55 },
    drum: { sound: taiko(), gain: 0, danger: true, room: 0.18 },
    crash: { sound: crash(), gain: -12, danger: true, pan: 0.3, room: 0.4 },
    sky: { sound: choir('ah', 0.1), gain: -0.5, storm: true, room: 0.55 },
    peak: { sound: brass(2700), gain: -5, storm: true, pan: -0.2, room: 0.4 },
    shiver: { sound: tremolo(10.5, 2100), gain: -9.5, low: 71, storm: true, room: 0.4 },
    snare: { sound: snare(), gain: -8, storm: true, room: 0.25 },
  },
  sections: {
    // Nobody answers. It says so again
    A: {
      bars: 8,
      scale: 'e dorian',
      chords: 'Em9 | Em9 | Dadd9 | Dadd9 | Em9 | G | A | Bm7',
      parts: {
        ...SKY, ...CHASE, ...STORM,
        call: "b4' b4 b4 e5' . . . . | - - - - - - - - | b4' b4 b4 f#5' . . . . | - - - - - - - - | b4' b4 b4 g5' . . . . | - - - - f#5 . e5 . | c#5' c#5 c#5 e5' . . . . | - - - - - - - -",
        far: 'b4 . . . | e5 . . . | f#5 . . . | c#5 . . . | e5 . . b4 | d5 . b4 . | a4 . c#5 . | b4 . . .',
        answer: "- - - - - - - - | b3' b3 b3 e4' . . . . | - - - - - - - - | a3' a3 a3 d4' . . . . | - - - - - - - - | b3' b3 b3 g4' . . . . | - - - - - - - - | b3' b3 b3 f#4' . . . .",
        sky: "- - - - b4' . . . | e5' . . . . . b4 . | - - - - a4' . . . | f#5' . . . . . d5 . | - - - - b4' . . . | g5' . . . d5 . b4 . | - - - - c#5' . . . | f#5' . . . . . . .",
        peak: "e4 . . . | g4 . b4 . | f#4 . . . | a4 . d5 . | e4 . g4 . | b4 . d5 . | c#5 . a4 . | b4 . f#4 .",
        roll: '- - - - - - - - | - - - - - x, x x | - - - - - - - - | - - - - - - - -',
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'C | G | Am7 | Em | C | G | Am7 | B',
      parts: {
        ...SKY, ...CHASE, ...STORM,
        call: "e5' e5 e5 g5' . . . . | - - - - d5 . b4 . | c5' c5 c5 e5' . . . . | - - - - - - b4 . | e5' e5 e5 g5' . . . . | - - - - b5 . g5 . | a5' a5 a5 e5' . . . . | d#5' d#5 d#5 f#5' . . . .",
        far: 'g4 . . e4 | d4 . . . | e4 . . a4 | b4 . . . | c5 . . g4 | b4 . . d5 | c5 . a4 . | f#4 . b4 .',
        glint: "- - - - - - - - | g5' g5 g5 b5' . . . . | - - - - - - - - | b5' b5 b5 e6' . . . . | - - - - - - - - | b5' b5 b5 d6' . . . . | - - - - - - - - | - - - - - - - -",
        answer: "- - - - - - - - | g3' g3 g3 d4' . . . . | - - - - - - - - | b3' b3 b3 e4' . . . . | - - - - - - - - | d4' d4 d4 g4' . . . . | - - - - - - - - | f#4' f#4 f#4 b4' . . . .",
        sky: "g4' . . . c5 . . . | b4 . . . d5 . . . | c5' . . . e5 . . . | b4 . . . . . . . | c5' . . . e5 . . . | d5 . . . g5 . . . | e5' . . . c5 . . . | d#5 . . . f#5 . . .",
        peak: "g4 . e4 . | d4 . g4 . | a4 . c5 . | b4 . g4 . | g4 . c5 . | b4 . d5 . | e5 . c5 . | b4' . d#5 .",
        bed: '@',
        roll: '- - - - - - x, x | - - - - - - - - | - - - - - x, x x | - - - - - - - -',
      },
    },
    // Further up, and it has begun to turn
    A2: {
      bars: 8,
      scale: 'e dorian',
      chords: 'Em9 | G | Dadd9 | A | Em9 | G | Bm7 | Em',
      parts: {
        ...SKY, ...CHASE, ...STORM,
        call: "e5' e5 e5 b5' . . . . | - - - - a5 . g5 . | f#5' f#5 f#5 a5' . . . . | - - - - g5 . e5 . | e5' e5 e5 b5' . . . . | - - - - d6' . b5 . | a5' a5 a5 f#5' . . . . | e5' e5 e5 e5' . . . .",
        far: 'b4 . . . | e5 . . . | f#5 . . . | c#5 . . . | e5 . . . | d5 . b4 . | f#4 . a4 . | b4 . . .',
        answer: "- - - - - - - - | b3' b3 b3 d4' . . . . | - - - - - - - - | c#4' c#4 c#4 e4' . . . . | - - - - - - - - | d4' d4 d4 g4' . . . . | - - - - - - - - | b3' b3 b3 e4' . . . .",
        sky: "b4' . . . e5 . . . | g5 . . . d5 . . . | a4' . . . d5 . . . | e5 . . . c#5 . . . | b4' . . . e5 . . . | g5 . . . b5' . . . | a5 . . . f#5 . . . | g5' . . . e5 . . .",
        peak: "g4 . b4 . | d5 . b4 . | a4 . f#4 . | e4 . a4 . | g4 . b4 . | d5 . . b4 | f#4 . b4 . | e4 . . .",
        bed: '@',
        glint: "- - - - - - - - | - - - - - - - - | - - - - - - - - | e6' e6 e6 a5' . . . . | - - - - - - - - | - - - - - - - - | - - - - - - - - | b5' b5 b5 e6' . . . .",
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
      },
    },
    // The bottom drops out of it, and everything hangs from one wire
    C: {
      bars: 8,
      scale: 'e minor',
      extra: 'c# f',
      chords: 'Em | F | Em | C#dim | C | Am7 | F | Bm7',
      parts: {
        ...CHASE, ...STORM,
        run: "r' r o r r' r o r r' r o r r o r o",
        wires: '0 - - 2 - - 1 - 3 - - 2 - - 1 -',
        rain: 'x, - - x, - - x, -',
        deep: '@r',
        low: 'r . . . . . . . | - - - - - - r .',
        wind: 'x . . . | . . . . | . . . . | . . . .',
        call: "e4' e4 e4 b4' . . . . | - - - - c5 . a4 . | g4' g4 g4 b4' . . . . | - - - - e5 . c#5 . | e5' e5 e5 c5' . . . . | - - - - e5 . g5 . | f5' f5 f5 a5' . . . . | f#5' f#5 f#5 b4' . . . .",
        far: 'g4 . . . | a4 . . . | b4 . . . | g4 . . . | g4 . c5 . | e5 . . . | c5 . a4 . | b4 . d5 .',
        glint: "- - - - - - - - | f5' f5 f5 c6' . . . . | - - - - - - - - | g5' g5 g5 c#6' . . . . | - - - - - - - - | g5' g5 g5 e6' . . . . | - - - - - - - - | - - - - - - - -",
        answer: "e3' e3 e3 b3' . . . . | f3' f3 f3 c4' . . . . | g3' g3 g3 e4' . . . . | g3' g3 g3 c#4' . . . . | g3' g3 g3 e4' . . . . | a3' a3 a3 e4' . . . . | a3' a3 a3 f4' . . . . | b3' b3 b3 f#4' . . . .",
        sky: "- - - - g4' . . . | a4 . . . c5 . . . | b4' . . . . . . . | c#5 . . . e5 . . . | e5' . . . g5 . . . | e5 . . . c5 . . . | f5' . . . a5 . . . | f#5' . . . d5 . . .",
        peak: "e4 . g4 . | f4 . a4 . | g4 . b4 . | e4 . g4 . | g4 . c5 . | a4 . e5 . | c5 . f5 . | d5' . b4 .",
        bed: '@',
        roll: '- - - - - - - - | - - - - - x, x x | - - - - - - - - | - - x, x x x x x',
        drum: "x' x x x' - - - - - - - - - - - - | x' x x x' - - - - - - - - x - x - | % | % | x' x x x' - - x - x' x x x' - x - x | % | % | x' x x x' x x x x' x x x x' x x' x x'",
      },
    },
  },
  form: 'A B A2 C',
}
