import { hat, kick, snare, wood } from '../engine/drums.ts'
import { bass, glass, handBell, pad, pulse } from '../engine/instruments.ts'
import { transpose, type Section, type Song } from '../engine/notation.ts'

const STAIR: Section = {
  bars: 8,
  scale: 'c dorian',
  chords: 'Cm7 | Cm7 | Eb | F | Cm7 | Cm7 | F | Bb7',
  parts: {
    // each bar starts one step higher
    steps: `c4 f4 g4 d4 c4 f4 g4 d4 | d4 g4 a4 eb4 d4 g4 a4 eb4 | eb4 g4 bb4 f4 eb4 g4 bb4 f4 | f4 a4 c5 g4 f4 a4 c5 g4
      | c4 f4 g4 d4 c4 f4 g4 d4 | d4 g4 a4 eb4 d4 g4 a4 eb4 | f4 a4 c5 g4 f4 a4 c5 g4 | ab4 bb4 d5 f4 ab4 bb4 d5 f4`,
    low: "r' - - r - - r - r - - r - - r r,",
    haze: '@',
    clock: 'x x, x, x x, x, x x,',
    kick: 'x x x x',
    chase: "x' x x, x x' x, x x x' x x, x x' x, x x",
    double: "x' - x - x' - x - x' - x - x' - x x",
  },
}

const theme = (section: Section, extra: Record<string, string>): Section => ({ ...section, extra: 'ab', parts: { ...section.parts, ...extra } })

const FIRST = theme(STAIR, {
  bells: 'c5 . . . | f5 . . . | g5 . . . | d5, . . . | - - - - | - - - - | - - - - | - - - -',
})
const SECOND = theme(STAIR, {
  glass: 'g4 . . . | . . bb4 . | bb4 . . g4 | a4 . . . | g4 . . . | . . c5 . | a4 . . . | f4 . . .',
  hat: '- x - x - x - x',
})
const THIRD = theme(STAIR, {
  bells: 'c5 . . f5 . . g5 . | d5 . . . - - - - | - - - - - - - - | - - - - - - - - | c5 . . f5 . . g5 . | d5 . . . - - - - | - - - - - - - - | - - - - - - - -',
  glass: '- - - - | - - g4 . | bb4 . . . | c5 . a4 . | - - - - | - - g4 . | a4 . . c5 | bb4 . . .',
  hat: '- x - x - x - x',
  snare: '- x, - x,',
})
const FOURTH = theme(STAIR, {
  bells: 'c5 . . . | f5 . . . | g5 . . . | d5 . . . | c5 . . . | - - - - | c5 . . . | d5 . . .',
  glass: 'eb4 . . . | d4 . . . | g4 . . . | f4 . . . | g4 . . . | . . bb4 . | a4 . . f4 | ab4 . . .',
  hat: 'x, x - x x, x - x',
  snare: "- x - x | - x - x | - x - x | - x - x | - x - x | - x - x | - x - x | - x - x x, x x, x'",
})

const EXTRAS = { D: 'b', F: 'd', G: 'f' }

export const tower: Song = {
  name: 'tower',
  bpm: 120,
  meter: 4,
  room: { seconds: 1.9, dark: 0.45 },
  echo: { beats: 0.75, feedback: 0.42 },
  motif: { voice: 'steps', guise: 'tide' },
  voices: {
    // pitch rises, register stays
    steps: { sound: pulse(1500), gain: -1, pan: -0.2, room: 0.2, echo: 0.22, endless: 61 },
    bells: { sound: handBell(1), gain: -3, pan: 0.25, room: 0.45, echo: 0.2, endless: 81 },
    glass: { sound: glass(0.1), gain: -4.5, pan: 0.1, room: 0.45, endless: 73 },
    haze: { sound: pad(900, 0.5), gain: -11, low: 52, room: 0.35, wide: true },
    low: { sound: bass(800), gain: -1.5, low: 33, room: 0.03, gate: 0.8 },
    clock: { sound: wood(), gain: -13, pitch: 88, pan: 0.45, room: 0.1 },
    kick: { sound: kick(), gain: -3.5 },
    hat: { sound: hat(0.05), gain: -15, pan: -0.3 },
    snare: { sound: snare(), gain: -9, room: 0.25 },
    chase: { sound: pulse(1900), gain: -4, pitch: 60, danger: true, room: 0.12 },
    double: { sound: kick(), gain: -1.5, danger: true },
  },
  sections: {
    C: FIRST,
    D: { ...transpose(SECOND, 3, 'd# dorian'), extra: EXTRAS.D },
    F: { ...transpose(THIRD, 6, 'f# dorian'), extra: EXTRAS.F },
    G: { ...transpose(FOURTH, 9, 'a dorian'), extra: EXTRAS.G },
  },
  form: 'C D F G',
}
