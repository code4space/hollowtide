import { shaker, taiko, wood } from '../engine/drums.ts'
import { flute, pluck, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const BONES = {
  shaker: 'x, - x - x, - x x,',
  wood: 'x - - x - - x, -',
}

export const drybell: Song = {
  name: 'drybell',
  bpm: 96,
  meter: 4,
  swing: 0.1,
  room: { seconds: 2.6, dark: 0.35 },
  motif: { voice: 'lute', guise: 'tide' },
  voices: {
    lute: { sound: pluck({ bright: 0.75, fade: 1.1, release: 0.12 }), gain: 1, pan: -0.15, room: 0.12 },
    pick: { sound: pluck({ bright: 0.45, fade: 0.6, release: 0.08 }), gain: -9, pan: 0.45, low: 55, room: 0.08 },
    low: { sound: pluck({ bright: 0.25, fade: 1.6, release: 0.12 }), gain: -0.5, low: 38, room: 0.04 },
    bell: { sound: towerBell(1.1), gain: -11, pan: 0.3, room: 1.3 },
    whistle: { sound: flute(0.2), gain: -5, pan: 0.1, room: 0.4 },
    shaker: { sound: shaker(), gain: -14, pan: 0.35 },
    wood: { sound: wood(), gain: -12, pan: -0.4, pitch: 81, room: 0.12 },
    drum: { sound: taiko(), gain: 1, danger: true, room: 0.15 },
    wire: { sound: tremolo(12.8, 1300), gain: -5.5, low: 50, danger: true, room: 0.2 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd dorian',
      chords: 'Dm | Dm | C | G | Dm | F | C | Am7',
      parts: {
        ...BONES,
        lute: `d5 - g5 - a5' . e5 . | - - f5 e5 d5 . a4 . | c5 . e5 . g5 . e5 c5 | d5 . . b4 . . g4 .
          | d5 - g5 - a5' . e5 . | - - f5 g5 a5 . c6 . | g5 . e5 . c5 . d5 e5 | e5 . . . - - - -`,
        pick: '- 0 - 2 - 1 - 2',
        low: 'r . - r - - q -',
        bell: 'd4 . . . | . . . . | - - - - | - - - -',
        drum: "x' - - x, - - x -",
        wire: '@r',
      },
    },
    B: {
      bars: 8,
      scale: 'd dorian',
      chords: 'Dm | C | Am | Em7 | F | G | Am7 | C',
      parts: {
        shaker: 'x, - x - x, - x x,',
        whistle: "a4 . . d5 | c5 . . g4 | a4 . . e5' | d5 . b4 . | c5 . . a4 | b4 . d5 . | e5' . . . | . . - -",
        pick: '0 1 2 3 2 1 2 1',
        low: 'r . . - r . q -',
        bell: 'd4 . . . | g4 . . . | a4 . . . | e4 . . . | - - - - | - - - - | - - - - | - - - -',
        drum: "x' - - x, - - x -",
        wire: '@r',
      },
    },
    C: {
      bars: 8,
      scale: 'd dorian',
      chords: 'Dm | Dm | C | G | F | C | G | Am7',
      parts: {
        ...BONES,
        lute: `d5 - g5 - a5' . e5 . | - - f5 e5 d5 c5 a4 . | c5 . e5 . g5 . e5 c5 | d5 . . b4 . . d5 .
          | a5' . . f5 . . c5 . | g5 . . e5 . . c5 . | b4 . d5 . g5 . f5 d5 | e5 . . c5 a4 . - -`,
        whistle: "- - - - | - - a4 . | g4 . . . | . . - - | c5 . . . | e5 . . . | d5 . . b4 | a4 . . -",
        pick: '- 0 - 2 - 1 - 2',
        low: 'r . - r - - q -',
        bell: 'd4 . . . | . . . . | - - - - | - - - -',
        drum: "x' - x, x - x, x -",
        wire: '@r',
      },
    },
  },
  form: 'A B C',
}
