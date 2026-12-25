import { clap, hat, kick, tom, wood } from '../engine/drums.ts'
import { bass, flute, lead, pluck, pulse, reed } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const SKIP = {
  stab: '- * - * - * - *,',
  kick: "x' - - x - - x -",
  clap: '- x - x',
  hat: 'x, x x, x x, x x, x x, x x, x x, x x, x',
  block: 'x - - x, - - x - - - x - - x, - -',
}

const STRUT = "g2' - b2 - d3 - e3 - | f2' - a2 - c3 - d3 - | c3' - e3 - g3 - e3 - | g2' - b2 - d3 - f3 f#3"
const DARE = { dare: "x' x x x' x x x' x x x' x x x' x x' x", stomp: "x' - x - x' - x x" }

export const rival: Song = {
  name: 'rival',
  bpm: 138,
  meter: 4,
  swing: 0.2,
  room: { seconds: 0.9, dark: 0.4 },
  echo: { beats: 0.5, feedback: 0.2 },
  motif: { voice: 'lead', guise: 'tide' },
  voices: {
    lead: { sound: lead(3000), gain: 0, room: 0.14, echo: 0.1, gate: 0.8 },
    whistle: { sound: flute(0.08), gain: -1.5, pan: 0.2, room: 0.25 },
    guitar: { sound: pluck({ bright: 0.7, fade: 0.7, release: 0.06 }), gain: -3, pan: -0.35, room: 0.1 },
    stab: { sound: reed(0.01), gain: -10.5, low: 55, pan: 0.35, room: 0.12, gate: 0.45 },
    low: { sound: bass(1100), gain: -1.5, room: 0.03, gate: 0.75 },
    kick: { sound: kick(), gain: -2 },
    clap: { sound: clap(), gain: -9, room: 0.12 },
    hat: { sound: hat(0.04), gain: -17, pan: 0.3 },
    block: { sound: wood(), gain: -13.5, pitch: 84, pan: -0.45, room: 0.08 },
    dare: { sound: pulse(1800), gain: -7, pitch: 67, danger: true, room: 0.1 },
    stomp: { sound: tom(), gain: -2, pitch: 43, danger: true, room: 0.1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'g major',
      extra: 'f',
      chords: 'G | F | C | G | G | F | Am7 | D7',
      parts: {
        ...SKIP,
        ...DARE,
        low: `${STRUT} | g2' - b2 - d3 - e3 - | f2' - a2 - c3 - d3 - | a2' - c3 - e3 - g3 - | d3' - a2 - d3 - f#3 -`,
        lead: `g4 - c5 - - d5' . a4 | . - - a4 c5 a4 f4 - | g4 - c5 - - e5' . d5 | . - b4 - g4 - - -
          | g4 - c5 - - d5' . a4 | . - - c5 f5 - e5 c5 | e5' - - d5 - c5 - a4 | c5 - a4 - f#4 - - -`,
      },
    },
    B: {
      bars: 8,
      scale: 'g major',
      extra: 'c#',
      chords: 'C | G/B | Am7 | Em7 | C | G/B | Am7 | D7',
      parts: {
        kick: "x' - x -",
        clap: '- x - x x,',
        hat: '- x - x - x - x',
        stab: '* - - * - - * -',
        ...DARE,
        low: "c3' . - c3 - - e3 - | b2' . - b2 - - d3 - | a2' . - a2 - - c3 - | e3' . - e3 - d3 c#3 - | c3' . - c3 - - e3 - | b2' . - b2 - - d3 - | a2' . - a2 - - c3 - | d3' - d3 - a2 - d3 -",
        whistle: `e5 . . g5 . . e5 . | d5 . . b4 . . d5 . | c5 . . e5 . . c5 . | b4 . . . - - - -
          | e5 . . g5 . . c6' . | b5 . . g5 . . d5 . | c5 - c5 d5 - e5 - g5 | f#5' . . . d5 - - -`,
        guitar: '- - - - - - - - | - - - - - - g4 a4 | - - - - - - - - | - - g4 a4 b4 a4 g4 e4 | - - - - - - - - | - - - - - - - - | - - - - - - - - | - - a4 - d4 - f#4 -',
      },
    },
    A2: {
      bars: 8,
      scale: 'g major',
      extra: 'f a# c#',
      chords: 'G | F | C | G | G | F | Am7 | D7',
      parts: {
        ...SKIP,
        ...DARE,
        low: `${STRUT} | g2' - b2 - d3 - e3 - | f2' - a2 - c3 - d3 - | a2' - c3 - e3 - g3 - | d3' - a2 - d3 - f#3 -`,
        lead: `g4 - c5 - - d5' . a4 | . - - - - - - - | g4 - c5 - - e5' . d5 | . - - - - - - -
          | g4 g4 c5 - c5 d5' . a4 | . - c5 - f5 - a5 - | g5' - e5 d5 - c5 - a4 | a4 c5 - f#5 d5 - - -`,
        guitar: `- - - - - - - - | - - f5 e5 c5 a4 c5 - | - - - - - - - - | - - d5 a#4 b4 - g4 -
          | - - - - - - - - | - - - - - - - - | - - - - - - - - | - - - - - - c5 c#5`,
      },
    },
    C: {
      bars: 8,
      scale: 'g major',
      extra: 'f a# c#',
      chords: 'G | G | C | C | G | G | Am7 | D7',
      parts: {
        kick: "x' - - x - - x -",
        clap: "- x - x | - x - x x",
        block: 'x x, - x - x, x -',
        ...DARE,
        low: `g2' - c3 - - d3 . a2 | . - g2 - a#2 b2 - - | c3' - f3 - - g3 . d3 | . - c3 - e3 - g3 -
          | g2' - c3 - - d3 . a2 | . - g2 - a#2 b2 - - | a2' - a2 - c3 - c#3 - | d3' - d3 d3 - d3 f#3 -`,
        guitar: `- - - - g4 - b4 - | d5 - - b4 - - - - | - - - - g4 - c5 - | e5 - - c5 - - - -
          | - - - - b4 - d5 - | g5 - - d5 - b4 - - | c5 - e5 - g5 - e5 - | f#5 - d5 - c5 - a4 -`,
        whistle: '- - - - | - - - - | - - - - | - - - - | b4 . . d5 . . g5 . | g5 . . . . . - - | e5 . . g5 . . a5 . | a5 . . . . . - -',
        stab: '- - - - - - - - | - - - - - - - - | - - - - - - - - | - - - - - - - - | - * - * - * - * | % | % | %',
      },
    },
  },
  form: 'A B A2 C',
}
