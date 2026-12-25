import { crash, hat, kick, snare, taiko } from '../engine/drums.ts'
import { bass, bowed, brass, choir, lead, musicBox, pad, pluck, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const SURGE = {
  kick: "x' - - - x - - x x' - - - x - - -",
  snare: "- x' - x'",
  hat: 'x, x x, x x, x x, x',
  low: "r' r r o r r o r",
  runs: '0 1 2 3 2 3 4 3 1 2 3 4 3 4 5 4',
}

const FLOOD = { water: "r' r o r r' o r o r' r o r r' o r o", war: "x' - x x - x x - x' - x x - x x x", shiver: '@r' }

export const finale: Song = {
  name: 'finale',
  bpm: 132,
  meter: 4,
  level: 0.5,
  room: { seconds: 2.4, dark: 0.35 },
  echo: { beats: 0.75, feedback: 0.25 },
  motif: { voice: 'horn', guise: 'tide' },
  voices: {
    horn: { sound: brass(2400), gain: 0, pan: -0.1, room: 0.35 },
    lead: { sound: lead(3000), gain: -2, pan: 0.12, room: 0.25, echo: 0.12 },
    choir: { sound: choir('ah'), gain: -6, pan: 0.1, room: 0.5, wide: true },
    box: { sound: musicBox(), gain: -1, pan: 0.15, room: 0.45, echo: 0.2 },
    harp: { sound: pluck({ bright: 0.5, fade: 1.6, release: 0.3 }), gain: -9, low: 57, pan: -0.4, room: 0.35 },
    bell: { sound: towerBell(0.7), gain: -8, pan: -0.25, room: 0.6 },
    dawnbell: { sound: towerBell(0.7, 1.25), gain: -7, pan: -0.25, room: 0.6 },
    bed: { sound: pad(1200, 0.4), gain: -12, low: 50, room: 0.35, wide: true },
    runs: { sound: bowed(2300), gain: -11, low: 62, pan: 0.45, room: 0.2, gate: 0.8 },
    low: { sound: bass(900), gain: -2, low: 33, room: 0.03, gate: 0.85 },
    kick: { sound: kick(), gain: -0.5 },
    snare: { sound: snare(), gain: -4.5, room: 0.2 },
    hat: { sound: hat(0.05), gain: -14, pan: 0.25 },
    crash: { sound: crash(), gain: -12, room: 0.3 },
    drum: { sound: taiko(), gain: -4, room: 0.2 },
    water: { sound: bowed(1800), gain: -5, low: 50, danger: true, room: 0.15, gate: 0.8 },
    shiver: { sound: tremolo(8.8, 1900), gain: -9, low: 81, danger: true, room: 0.35 },
    war: { sound: taiko(), gain: -2, danger: true, room: 0.15 },
    dawn: { sound: choir('ah', 0.2), gain: -3, danger: true, room: 0.5 },
    light: { sound: brass(2600), gain: -4, danger: true, room: 0.4 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd minor',
      chords: 'D5 | Gm | Am | Am | Bb | F | Gm | A5',
      parts: {
        ...SURGE,
        ...FLOOD,
        horn: "d4' . . . | g4 . . . | a4' . . . | e4 . . . | f4 . g4 . | a4 . . c5 | bb4 . a4 g4 | a4 . . .",
        bell: 'd4 . . . | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
        bed: '@',
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
      },
    },
    A2: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Dm | Gm | Am | Am | Bb | C | Gm | A',
      parts: {
        ...SURGE,
        ...FLOOD,
        horn: "d4' . . . | g4 . . . | a4' . . . | e4 . . . | f4 . . d4 | g4 . . e4 | d4 . . g4 | e4 . . .",
        lead: `- - - - - - a5 . | bb5' . . a5 . . g5 . | e5 . . . . . c5 e5 | a5 . . g5 . . e5 .
          | f5 . . g5 . . a5 . | c6' . . . g5 . e5 . | bb5 . . a5 . . g5 . | a5 . . . e5 . c#5 .`,
        bed: '@',
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
        snare: "- x' - x' | % | % | % | % | % | % | x' - x - x' - x - x' x x x x' x x x",
      },
    },
    B: {
      bars: 8,
      scale: 'd minor',
      chords: 'Bb | F | C | Dm | Bb | F | Gm7 | A5',
      parts: {
        box: "f5 . . d5 | c5 . a4 . | g4 . c5 e5 | d5 . . . | f5 . . bb5' | a5 . . f5 | g5 . f5 d5 | e5 . . .",
        harp: '0 1 2 3 4 3 2 1',
        choir: '- - - - | - - - - | - - - - | - - - - | d4 . . f4 | f4 . . c4 | d4 . . bb3 | a3 . . .',
        bed: '@',
        low: 'r . . . . . . -',
        bell: 'd4, . . . | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
        drum: '- - - - | - - - - | - - - - | - - - - | x - - - | x - - - | x - x - | x - x - x x x x',
        shiver: '@r',
        water: 'r - - - r - - - | r - - - r - o -',
      },
    },
    C: {
      bars: 8,
      scale: 'd minor',
      extra: 'c#',
      chords: 'Dm | C | Bb | Am | Dm | F | Gm | A',
      parts: {
        ...SURGE,
        ...FLOOD,
        lead: `d5 . . g5 . . a5' . | e5 . . . . . c5 d5 | f5 . . d5 . . bb4 . | c5 . . a4 . . c5 .
          | d5 . . g5 . . a5' . | c6 . . . a5 . f5 . | bb5' . . a5 . . g5 . | a5 . . . e5 . c#5 .`,
        horn: `f4 . . . | g4 . . e4 | d4 . . f4 | e4 . . . | f4 . . . | a4 . . f4 | d4 . . g4 | e4 . a4 .`,
        drum: "x' - - x - - x -",
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
        snare: "- x' - x' | % | % | % | % | % | % | x' - x - x' - x - x' x x x x' x x x",
      },
    },
    D: {
      bars: 8,
      scale: 'd major',
      chords: 'D5 | G5 | A5 | A5 | G5 | A5 | D5 | D5',
      parts: {
        ...SURGE,
        horn: "d4' . . . | g4' . . . | a4' . . . | e4 . . . | g4 . . a4 | b4 . . a4 | d5' . . . | . . . .",
        lead: "d5 . . . | g5 . . . | a5' . . . | e5 . . . | d5 . . g5 | e5 . . a5 | a5 . . . | . . - -",
        choir: 'd4 . . . | d4 . . . | e4 . . . | a4 . . . | d4 . . . | e4 . . . | a4 . . . | . . . -',
        dawnbell: "d4' . . . | - - - - | a3' . . . | - - - - | g3' . . . | a3' . . . | d4' . . . | - - - -",
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | x - - - | - - - -',
        drum: "x' - - x - - x -",
        water: "0' 1 2 1 3 2 1 2 0' 1 2 1 3 2 1 2",
        war: FLOOD.war,
        dawn: "f#4 . . . | b4 . . . | c#5' . . . | c#5 . . . | b4 . . d5 | c#5 . . e5 | f#5' . . . | . . . .",
        light: 'a3 . . . | b3 . . . | c#4 . . . | c#4 . . e4 | b3 . . . | c#4 . . . | f#4 . . . | . . . .',
      },
    },
  },
  form: 'A A2 B C D',
}
