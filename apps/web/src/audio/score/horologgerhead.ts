import { crash, hat, snare, taiko, wood } from '../engine/drums.ts'
import { bass, bowed, brass, celesta, choir, drone, handBell, harpsichord, marimba, pad, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// The beat is the clock. Everything else has to be home when it ticks
const CLOCK = {
  tick: "x' - x -",
  tock: '- x - x',
  deep: '@r',
}
// The wheels run twice as fast
const WORKS = {
  teeth: '0 2 1 2 3 2 1 2 0 2 1 2 3 2 1 2',
  hurry: '- x - x - x - x',
  drum: "x' - - - x - - - x' - - x x - - -",
  pull: 'r - r r - r r - r - r r - r q -',
}
// It counts, and it counts everybody
const LATE = {
  stroke: "r' . . .",
  crowd: '@',
  run: "x, x, x x, x, x, x x, x, x, x x, x, x x x",
  march: "x' - x x x' - x x",
  shiver: '@r',
}

/** The same hour for forty years, on small bells. In the second layer the wheels run, in the third it counts to twelve. */
export const horologgerhead: Song = {
  name: 'horologgerhead',
  bpm: 80,
  meter: 4,
  level: 0.5,
  room: { seconds: 3.2, dark: 0.45 },
  echo: { beats: 1.5, feedback: 0.3 },
  motif: { voice: 'bells', guise: 'tide' },
  voices: {
    bells: { sound: handBell(1.4), gain: 0, pan: -0.1, room: 0.5, echo: 0.18 },
    box: { sound: celesta(0.9), gain: -8, low: 71, pan: 0.35, room: 0.45, echo: 0.2 },
    tick: { sound: wood(), gain: -3, pitch: 88, pan: -0.25, room: 0.18 },
    tock: { sound: wood(), gain: -4, pitch: 81, pan: 0.25, room: 0.18 },
    cello: { sound: bowed(1100), gain: -4.5, pan: 0.15, room: 0.4 },
    bed: { sound: pad(800, 0.9), gain: -10, low: 47, wide: true, room: 0.4 },
    low: { sound: bass(520), gain: -3.5, low: 28, room: 0.04 },
    deep: { sound: drone(0.8, 1.8), gain: -7, low: 28 },
    toll: { sound: towerBell(1.1), gain: -4, pan: 0.1, room: 0.6 },
    teeth: { sound: marimba(0.7), gain: -5, low: 59, danger: true, pan: -0.3, room: 0.2 },
    hurry: { sound: hat(0.04), gain: -13, danger: true, pan: 0.3, room: 0.1 },
    drum: { sound: taiko(), gain: -0.5, danger: true, room: 0.22 },
    pull: { sound: harpsichord(), gain: -7, low: 40, danger: true, room: 0.18, gate: 0.6 },
    stroke: { sound: towerBell(0.8), gain: -7.5, low: 40, storm: true, room: 0.5 },
    crowd: { sound: choir('ah', 0.2), gain: -8, low: 55, storm: true, wide: true, room: 0.5 },
    horns: { sound: brass(2300), gain: -7.5, storm: true, room: 0.4 },
    run: { sound: wood(), gain: -9, pitch: 93, storm: true, pan: 0.1, room: 0.12 },
    march: { sound: snare(), gain: -11, storm: true, room: 0.25 },
    shiver: { sound: tremolo(10.6, 1900), gain: -10, low: 76, storm: true, room: 0.4 },
    crash: { sound: crash(), gain: -15, storm: true, pan: 0.2, room: 0.35 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | Em | C | D | Em | G | Am | B',
      parts: {
        ...CLOCK, ...WORKS, ...LATE,
        bells: "d5' . g5 . | a5 . e5 . | . . . . | - - d5 . | g5 . a5 . | d5' . . . | c5 . e5 . | d#5 . . .",
        box: '- - - - 1 2 3 . | - - - - - - - - | - - 2 3 4 . 3 . | - - - - - - - - | - - - - 1 2 3 . | - - - - - - - - | - - 2 3 4 . 2 . | - - 1 . 0 . - -',
        cello: 'e3 . . . | . . g3 . | e3 . . . | f#3 . d3 . | e3 . . . | b3 . . g3 | c4 . a3 . | b3 . . .',
        low: "r' . . . | r . . . | r . . . | r . . q | r . . . | r . . . | r . . . | r . q .",
        horns: 'e4 . . . | . . b3 . | c4 . . . | d4 . a3 . | e4 . . . | d4 . g4 . | e4 . c4 . | d#4 . f#4 .',
        toll: "e3' . . . | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -",
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
      },
    },
    A2: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | Em | C | D | Em | Am | B | Em',
      parts: {
        ...CLOCK, ...WORKS, ...LATE,
        bells: "d5' . g5 . | a5 . e5 . | g5 . . . | f#5 . a5 . | b5' . g5 . | e5 . c5 . | b4 . d#5 . | e5 . . .",
        box: '- - 1 2 3 . - - | - - - - 2 . 1 . | - - - - 1 2 3 4 | - - - - - - - - | - - 1 2 3 . - - | - - - - 2 . 1 . | - - 0 1 2 . - - | - - - - - - - -',
        cello: 'e3 . . . | g3 . b3 . | c4 . . . | a3 . f#3 . | g3 . . . | a3 . e3 . | f#3 . b3 . | e3 . . .',
        bed: '@',
        low: "r' . . . | r . . . | r . . . | r . . q | r . . . | r . . . | r . q . | r . . .",
        horns: 'b3 . e4 . | . . g4 . | e4 . . . | f#4 . d4 . | g4 . . e4 | c4 . e4 . | f#4 . d#4 . | e4 . . .',
      },
    },
    B: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'C | G | Am | Em | C | G | Am | B',
      parts: {
        ...CLOCK, ...WORKS, ...LATE,
        bells: "g5' . . e5 | d5 . b4 . | c5 . e5 . | b4 . . . | g5' . . a5 | b5 . g5 . | a5 . c6 . | b5 . . .",
        box: '- - 0 1 2 . - - | - - 0 1 2 . - - | - - 0 1 2 . - - | - - 0 1 2 3 . . | - - 0 1 2 . - - | - - 0 1 2 . - - | - - 0 1 2 . - - | - - - - - - - -',
        cello: 'c4 . b3 a3 | g3 . . . | a3 . c4 . | b3 . g3 . | c4 . . e4 | d4 . b3 . | c4 . a3 . | f#3 . b3 .',
        bed: '@',
        low: "r' . . . | r . . . | r . . . | r . q . | r . . . | r . . . | r . . . | r . q .",
        horns: 'e4 . . . | d4 . g4 . | c4 . . e4 | g4 . . . | e4 . g4 . | b4 . . g4 | a4 . . . | f#4 . b4 .',
        toll: '- - - - | - - - - | - - - - | e3 . . . | - - - - | - - - - | - - - - | b2 . . .',
      },
    },
    C: {
      bars: 4,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | D | C | B',
      parts: {
        ...CLOCK, ...WORKS, ...LATE,
        // Nearly there, and then not
        bells: "d5' . g5 . | a5 . f#5 . | g5 . e5 . | f#5 . b5 .",
        cello: 'e3 . g3 b3 | a3 . f#3 . | g3 . e3 . | f#3 . b3 .',
        bed: '@',
        low: "r' . . . | r . . . | r . . . | r . q .",
        horns: "d4' . g4 . | a4 . f#4 . | g4 . e4 . | f#4 . b4 .",
        toll: "e3' . . . | d3 . . . | c3 . . . | b2 . . .",
        crash: 'x - - - | - - - - | - - - - | - - - -',
        drum: "x' - - x x - - - x' - x - x - x x",
      },
    },
  },
  form: 'A A2 B C',
}
