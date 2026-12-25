import { clap, crash, hat, kick, snare, tom } from '../engine/drums.ts'
import { bass, bowed, brass, lead, pad, pulse, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const KIT = {
  kick: "x' - - - - - x - x' - - x - - - -",
  snare: "- x' - x'",
  hat: 'x x, x x,',
}

const RUN = {
  low: "r' r o r r o r o",
  arp: '0 1 2 3 1 2 3 4 2 3 4 5 3 2 1 0',
}

const PERIL = { alarm: "x' x x, x x' x, x x, x' x x, x x' x x x", siren: '@r', drum: "x' - - x - - x - x' - x - x x x x" }

const FIRST = "e5 . . a5 . . b5' . | f#5 . . . . . d5 e5 | g5 . . f#5 . . e5 . | d5 . . b4 . . d5 ."

export const battle: Song = {
  name: 'battle',
  bpm: 146,
  meter: 4,
  level: 0.5,
  room: { seconds: 1.2, dark: 0.45 },
  echo: { beats: 0.75, feedback: 0.28 },
  motif: { voice: 'lead', guise: 'tide' },
  voices: {
    lead: { sound: lead(), gain: -1, pan: 0.05, room: 0.2, echo: 0.12 },
    horn: { sound: brass(1900), gain: -5.5, pan: -0.3, room: 0.3 },
    stabs: { sound: bowed(2200), gain: -9, low: 55, pan: 0.35, room: 0.2, gate: 0.6 },
    riff: { sound: bowed(2000), gain: -5, pan: -0.35, room: 0.2, gate: 0.8 },
    arp: { sound: pulse(1500), gain: -11, low: 64, pan: 0.5, room: 0.15, echo: 0.15 },
    bed: { sound: pad(1000, 0.3), gain: -14, low: 52, wide: true, room: 0.25 },
    low: { sound: bass(1000), gain: -1.5, low: 28, room: 0.03, gate: 0.8 },
    kick: { sound: kick(), gain: 0.5 },
    snare: { sound: snare(), gain: -3, room: 0.16 },
    hat: { sound: hat(0.05), gain: -13, pan: 0.25 },
    clap: { sound: clap(), gain: -11, pan: -0.15, room: 0.2 },
    crash: { sound: crash(), gain: -14, pan: 0.2, room: 0.2 },
    tom: { sound: tom(), gain: -6, pan: -0.2, pitch: 45, room: 0.15 },
    alarm: { sound: pulse(1900), gain: -5.5, pitch: 64, danger: true, room: 0.12 },
    siren: { sound: tremolo(9.7, 2000), gain: -9, low: 79, danger: true, room: 0.3 },
    drum: { sound: tom(), gain: -2, pitch: 41, danger: true, room: 0.12 },
  },
  sections: {
    I: {
      bars: 4,
      scale: 'e minor',
      chords: 'Em | Em | C | D',
      parts: {
        ...KIT,
        ...PERIL,
        riff: "e4' - a4 - b4' - f#4 - | e4 e4 a4 - b4' - f#4 g4 | e4' - a4 - b4 - e4 - | f#4' - a4 - d5 - a4 f#4",
        low: "r' r o r r o r o",
        crash: 'x - - - | - - - - | - - - - | - - - -',
        snare: "- x' - x' | - x' - x' | - x' - x' | - - x' - - - x' - x - x' - x x x' x'",
      },
    },
    A: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | D | C | Bm | Em | G | Am | B',
      parts: {
        ...KIT,
        ...RUN,
        ...PERIL,
        lead: `${FIRST} | e5 . . a5 . . b5' . | d6 . . . b5 . g5 . | c6 . . b5 . . a5 . | b5 . . . f#5 . d#5 .`,
        stabs: "- - * - - * - -",
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
      },
    },
    A2: {
      bars: 8,
      scale: 'e minor',
      chords: 'Em | D | C | Bm | Em | G | Am | D',
      parts: {
        ...KIT,
        ...RUN,
        ...PERIL,
        lead: `${FIRST} | e5 . . a5 . . b5' . | d6 . . . b5 . g5 . | c6 . . b5 . . a5 . | a5 . . . . . f#5 .`,
        horn: `b3 . . e4 . . g4 . | f#4 . . . . . . . | e4 . . . . . g4 . | f#4 . . d4 . . f#4 .
          | b3 . . e4 . . g4 . | d4 . . . . . g4 . | e4 . . . . . c4 . | d4 . . . . . a3 .`,
        stabs: "- - * - - * - -",
        snare: "- x' - x' | % | % | % | % | % | % | - - - - x' - - - - - x' - x x x' x'",
      },
    },
    B: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'C | D | G/B | Em | C | D | Am7 | B',
      parts: {
        kick: "x' - - - x' - - x - - x - x' - - -",
        snare: "- - x' -",
        hat: 'x, - x x, x, - x x,',
        clap: '- - x -',
        ...PERIL,
        lead: `e5 . . . g5 . . . | f#5 . . . a5 . . . | b5' . . a5 . . g5 . | b5 . . . e5 . . .
          | c6 . . . b5 . g5 . | a5 . . f#5 . . d5 . | g5 . . . a5 . c6 . | b5' . . . . . d#5 .`,
        horn: `g4 . . . e4 . . . | a4 . . . f#4 . . . | d4 . . . g4 . . . | e4 . . . g4 . . .
          | g4 . . . e4 . . . | f#4 . . . a4 . . . | e4 . . . c4 . . . | d#4 . . . f#4 . . .`,
        bed: '@',
        low: "r' - r . r - o -",
        arp: '0 2 1 3 2 4 3 5',
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
      },
    },
    C: {
      bars: 4,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | Em | Am | B',
      parts: {
        ...PERIL,
        riff: "e4' - a4 - b4' - f#4 - | e4 - a4 - b4 - f#4 - | a4' - c5 - e5 - c5 - | b4' - b4 - f#4 - d#4 -",
        low: "r' . . . . . . . | r . . . . . . . | r' - r - r - r - | r' r r r r r r r",
        kick: "x' - - - | x' - - - | x' x x x | x x x x x x x x",
        tom: "- - - - - - x x | - - - - x - x x | - x - x - x - x | x' - x x x' - x x x' x x x x' x x' x'",
        clap: '- x - x',
        bed: '@',
        crash: 'x - - - | - - - - | - - - - | - - - -',
      },
    },
    A3: {
      bars: 8,
      scale: 'e minor',
      extra: 'd#',
      chords: 'Em | D | C | Bm | Em | G | Am | B',
      parts: {
        ...KIT,
        ...RUN,
        ...PERIL,
        lead: `${FIRST} | e5 . . a5 . . b5' . | d6' . . . b5 . g5 . | c6 . b5 . a5 . g5 . | f#5 . . . b5 . a5 f#5`,
        horn: `b3 . . e4 . . g4 . | f#4 . . . . . . . | e4 . . . . . g4 . | f#4 . . d4 . . f#4 .
          | b3 . . e4 . . g4 . | d4 . . . . . g4 . | e4 . . . . . c4 . | d#4 . . . f#4 . . .`,
        stabs: "- - * - - * - -",
        clap: '- x - x',
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
        snare: "- x' - x' | % | % | % | % | % | % | - - x' - - - x' - x - x' - x x x' x'",
      },
    },
  },
  form: 'I A A2 B C A3',
}
