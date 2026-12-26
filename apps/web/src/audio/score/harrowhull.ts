import { crash, snare, taiko, tom } from '../engine/drums.ts'
import { bass, bowed, brass, choir, drone, pad, pulse, reed, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// Heave on one, ho on four and a half
const HAUL = {
  haul: "x' - - - - - x - - - x - x' - - -",
  low: "r' . . r . . q .",
  deep: '@r',
}
// The arms: two of them, never quite together
const ARMS = {
  grab: "r' r - r r - o r r' r - r q - r r",
  war: "x' - x - - x x - x' - - x x - x x",
  shout: "- - - *' - - * -",
}
// The drowned crew, and the water they stand in
const SEA = {
  spray: "0' 1 2 3 4 3 2 1 0' 1 2 3 4 5 4 3",
  shiver: '@r',
  storm: "x' x - x x' - x x",
}

/** A shanty for one squeezebox. In the second layer the arms join in, in the third the whole crew does. */
export const harrowhull: Song = {
  name: 'harrowhull',
  bpm: 104,
  meter: 4,
  level: 0.5,
  room: { seconds: 2.6, dark: 0.5 },
  echo: { beats: 1.5, feedback: 0.25 },
  motif: { voice: 'box', guise: 'tide' },
  voices: {
    box: { sound: reed(), gain: -1.5, pan: -0.15, room: 0.35, echo: 0.12 },
    drones: { sound: bowed(900), gain: -9, low: 45, pan: 0.3, room: 0.3 },
    bell: { sound: towerBell(0.9), gain: -5, pan: 0.2, room: 0.6 },
    bed: { sound: pad(700, 0.6), gain: -11, low: 48, wide: true, room: 0.35 },
    low: { sound: bass(620), gain: -2, low: 29, room: 0.03, gate: 0.85 },
    deep: { sound: drone(0.6, 1.4), gain: -8, low: 26 },
    haul: { sound: taiko(), gain: 1.5, room: 0.22 },
    timber: { sound: tom(), gain: -8, pitch: 50, pan: -0.35, room: 0.35 },
    crash: { sound: crash(), gain: -14, pan: 0.2, room: 0.35 },
    grab: { sound: bowed(1700), gain: -4, low: 38, danger: true, room: 0.12, gate: 0.6 },
    war: { sound: taiko(), gain: -1.5, danger: true, room: 0.15 },
    shout: { sound: brass(1700), gain: -6.5, low: 50, danger: true, room: 0.3, gate: 0.6 },
    crew: { sound: choir('ah', 0.12), gain: -1.5, storm: true, room: 0.5 },
    horns: { sound: brass(2500), gain: -6, storm: true, room: 0.4 },
    spray: { sound: pulse(1700), gain: -12, low: 62, storm: true, room: 0.25 },
    shiver: { sound: tremolo(9.3, 1900), gain: -10, low: 74, storm: true, room: 0.4 },
    storm: { sound: snare(), gain: -10, storm: true, room: 0.25 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Dm | Dm | C | Dm | F | C | Gm | A',
      parts: {
        ...HAUL, ...ARMS, ...SEA,
        box: "d4' . g4 . a4' . . . | e4 . f4 . d4 . . . | c4 . . f4 g4 . e4 . | d4 . . . a3 . . . | f4 . . a4 c5' . . . | g4 . . e4 c4 . e4 . | g4 . a4 . bb4' . g4 . | a4 . . . c#4 . e4 .",
        crew: 'd4 . . . | f4 . d4 . | e4 . g4 . | f4 . . . | a4 . c5 . | g4 . e4 . | bb4 . g4 . | a4 . . .',
        horns: "- - - - | - - a3' . | c4 . e4 . | d4 . . . | c4 . f4 . | e4 . . . | d4 . bb3 . | c#4 . e4 .",
        bell: "d4' . . . | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -",
        drones: '@r',
        timber: '- - - - - - - x | - - - x - - - - | - - - - - x - - | - - - - - - - -',
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
      },
    },
    A2: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Dm | Dm | C | Dm | F | C | A | Dm',
      parts: {
        ...HAUL, ...ARMS, ...SEA,
        box: "d4' . g4 . a4' . . . | e4 . f4 . d4 . . . | c4 . . f4 g4 . e4 . | d4 . . . a4 . . . | c5' . . a4 f4 . a4 . | g4 . . c5 e4 . g4 . | a4 . g4 . e4 . c#4 . | d4 . . . . . . .",
        crew: 'a4 . . . | f4 . a4 . | g4 . e4 . | f4 . . . | c5 . a4 . | g4 . c5 . | c#5 . e4 . | d4 . . .',
        horns: "d4' . . . | - - f4 . | e4 . c4 . | d4 . a3 . | f4 . c4 . | e4 . g4 . | a4' . . g4 | f4 . d4 .",
        bed: '@',
        drones: '@r',
        timber: '- - - - - - - x | - - - x - - - - | - - - - - x - - | - - - - - - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Bb | F | Gm | Dm | Bb | F | Gm | A',
      parts: {
        ...ARMS, ...SEA,
        haul: "x' - - - - - - - x - - - - - x -",
        low: 'r . . . . . q .',
        deep: '@r',
        box: "d5' . . . c5 . bb4 . | a4 . . . f4 . c4 . | bb4 . . . a4 . g4 . | f4 . . . d4 . . . | d5' . . . f5 . d5 . | c5 . . . a4 . f4 . | g4 . bb4 . d5' . bb4 . | c#5 . . . a4 . . .",
        crew: 'bb3 . d4 . | c4 . f4 . | d4 . g4 . | f4 . . . | f4 . bb4 . | a4 . c5 . | bb4 . d5 . | c#5 . . .',
        horns: "f4 . . . | c4 . . a3 | bb3 . d4 . | a3 . . . | bb3 . f4 . | a4' . . f4 | g4 . . . | e4 . a4 .",
        bed: '@',
        bell: "- - - - | - - - - | - - - - | d4 . . . | - - - - | - - - - | - - - - | a3' . . .",
      },
    },
    C: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Dm | Bb | C | Dm | Dm | Bb | Gm | A',
      parts: {
        ...HAUL, ...ARMS, ...SEA,
        box: "d5' . . a4 d5 . e5 . | f5' . . d5 bb4 . d5 . | e5 . . c5 g4 . c5 . | d5 . . . a4 . . . | d5' . . a4 d5 . e5 . | f5 . g5 . f5 . d5 . | bb4 . d5 . g5' . d5 . | c#5 . . . e5 . a4 .",
        crew: "d4' . a4 . | bb4 . f4 . | g4 . c5 . | a4 . f4 . | d4' . a4 . | bb4 . d5 . | d5 . bb4 . | c#5 . e5 .",
        horns: "a3 . d4 . | d4 . f4 . | e4 . . . | f4 . d4 . | a4' . . f4 | f4 . bb4 . | g4 . . . | a4' . . .",
        bed: '@',
        drones: '@r',
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
        timber: '- - - - - - x x',
        war: "x' - x - - x x - x' - - x x - x x | % | % | % | % | % | % | x' x x x x' x x x x' x x x x' x x' x'",
      },
    },
  },
  form: 'A A2 B C',
}
