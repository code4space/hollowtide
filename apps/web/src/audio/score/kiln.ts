import { hat, heat, kick, taiko, wood } from '../engine/drums.ts'
import { anvil, bass, brass, chime, pluck, pulse } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// two, two, three
const FORGE = {
  kick: "x' - - - x - -",
  anvil: "- - x - - - x,",
  hat: 'x, - x, - x, - x',
  low: "r' - r - r - o",
  riff: '0 2 1 2 0 3 2',
}

const EMBERS = { embers: "x x, x, x, x x, x, x, x' x, x, x x, x,", heat: 'x . . . . . . | . . . . . . .', drum: "x' - x - x' - x" }

export const kiln: Song = {
  name: 'kiln',
  bpm: 270,
  meter: 7,
  room: { seconds: 1.5, dark: 0.4 },
  motif: { voice: 'horn', guise: 'tide' },
  voices: {
    horn: { sound: brass(2300), gain: 0, pan: -0.08, room: 0.3 },
    second: { sound: brass(1500), gain: -6, pan: -0.4, room: 0.35 },
    shards: { sound: chime(1.2), gain: -0.5, pan: 0.2, room: 0.45 },
    riff: { sound: pluck({ bright: 0.6, fade: 0.7, release: 0.08 }), gain: -7, low: 57, pan: 0.4, room: 0.12 },
    low: { sound: bass(1000), gain: -1, low: 33, room: 0.04 },
    kick: { sound: kick(), gain: -3 },
    anvil: { sound: anvil(0.8), gain: -8.5, pitch: 74, pan: -0.45, room: 0.35 },
    block: { sound: wood(), gain: -13, pitch: 76, pan: 0.5, room: 0.15 },
    hat: { sound: hat(0.05), gain: -15, pan: 0.25 },
    embers: { sound: pulse(1300), gain: -4, pitch: 57, danger: true, room: 0.1 },
    drum: { sound: taiko(), gain: -2, danger: true, room: 0.15 },
    heat: { sound: heat(), gain: -8, danger: true, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'a minor',
      chords: 'Am | Am | G | Am | Am | C | G | Em',
      parts: {
        ...FORGE,
        ...EMBERS,
        horn: `a4 . d5 . e5' . . | b4 . . . c5 . . | d5 . b4 . g4 . . | a4 . . . - - -
          | a4 . d5 . e5' . . | g5 . . . e5 . . | d5 . e5 . d5 . b4 | b4 . . . . - -`,
      },
    },
    A2: {
      bars: 8,
      scale: 'a minor',
      chords: 'Am | Am | G | Am | Am | C | G | Am',
      parts: {
        ...FORGE,
        ...EMBERS,
        block: '- x, - x - x, x',
        horn: `a4 . d5 . e5' . . | b4 . . . c5 . . | d5 . b4 . g4 . . | a4 . . . - - -
          | a4 . d5 . e5' . . | g5 . . . e5 . . | d5 . b4 . g4 . b4 | a4 . . . . - -`,
        second: `- - - - c4 . . | e4 . . . e4 . . | g4 . g4 . d4 . . | e4 . . . - - -
          | - - - - c4 . . | e4 . . . g4 . . | g4 . g4 . d4 . d4 | e4 . . . . - -`,
      },
    },
    B: {
      bars: 8,
      scale: 'a minor',
      chords: 'Dm | Am | F | C | Dm | Am | F | G',
      parts: {
        ...FORGE,
        ...EMBERS,
        anvil: '- - - - x, - -',
        shards: `f5 . . . d5 . . | e5' . . . c5 . . | a4 . c5 . f5 . . | e5 . . . . . .
          | f5 . . . a5' . . | e5 . . . c5 . . | a5 . g5 . f5 . . | g5 . . . d5 . .`,
        second: 'd4 . . . . . . | c4 . . . . . . | a3 . . . c4 . . | g4 . . . e4 . . | d4 . . . f4 . . | e4 . . . . . . | c4 . . . . . . | b3 . . . . . .',
      },
    },
    C: {
      bars: 8,
      scale: 'a minor',
      chords: 'Am | Am | F | G | Am | Am | F | Em',
      parts: {
        ...EMBERS,
        low: "a2' - d3 - e3' - b2 | a2' - d3 - e3' - b2 | r' - r - r - o | r' - r - r - q",
        kick: "x' - - - x - - | x' - - x, x - -",
        anvil: "x - x, - x' - x, | - - x - x' - x",
        block: 'x, - x x, - x, x',
        hat: 'x, - x, - x, - x',
        shards: '- - - - - - - | - - - - e5, . b4, | c5 . . . . . . | d5 . . . b4 . . | - - - - - - - | - - - - e5, . b4, | a4 . c5 . f5 . . | e5 . . . . - -',
      },
    },
  },
  form: 'A A2 B C A2',
}
