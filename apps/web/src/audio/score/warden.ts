import { crash, snare, taiko } from '../engine/drums.ts'
import { bass, bowed, brass, choir, drone, pulse, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

const TREAD = {
  drum: "x' - - - - - x - x - - - x' - - x",
  march: "r' r r o r r q r",
  deep: '@r',
}

const DREAD = {
  pulse: "x' x x x x' x x x x' x x x x' x x x",
  shriek: '@r',
  war: "x' - x x - x x' - x' - x x - x x' x",
}

export const warden: Song = {
  name: 'warden',
  bpm: 88,
  meter: 4,
  room: { seconds: 2.8, dark: 0.45 },
  motif: { voice: 'bell', guise: 'tide' },
  voices: {
    bell: { sound: towerBell(0.8), gain: 2.5, pan: -0.05, room: 0.45 },
    horn: { sound: brass(1500), gain: -3.5, pan: 0.2, room: 0.35 },
    choir: { sound: choir('ah'), gain: -1, pan: -0.15, room: 0.5, wide: true },
    march: { sound: bowed(1300), gain: -6, low: 36, pan: -0.25, room: 0.12, gate: 0.7 },
    low: { sound: bass(700), gain: -4, low: 36, room: 0.03 },
    deep: { sound: drone(0.5, 1.2), gain: -9, low: 31 },
    drum: { sound: taiko(), gain: 2, room: 0.18 },
    snare: { sound: snare(), gain: -9, room: 0.35, pan: 0.15 },
    crash: { sound: crash(), gain: -13, room: 0.3 },
    pulse: { sound: pulse(1500), gain: -5, pitch: 60, danger: true, room: 0.1 },
    shriek: { sound: tremolo(11.7, 2100), gain: -8, low: 72, danger: true, room: 0.35 },
    war: { sound: taiko(), gain: -0.5, danger: true, room: 0.12 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'c minor',
      extra: 'b',
      chords: 'Cm | Fm | Eb | G | Ab | Fm | Cm | G',
      parts: {
        ...TREAD,
        ...DREAD,
        bell: "c4' . . . | f4 . . . | g4' . . . | d4 . . . | c4' . . . | - - - - | g4 . . . | - - - -",
        horn: '- - - - | - - - - | - - bb3 . | b3 . g3 . | c4 . . eb4 | f4 . . ab4 | g4 . eb4 . | d4 . . .',
        crash: 'x - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -',
      },
    },
    B: {
      bars: 8,
      scale: 'c minor',
      extra: 'b',
      chords: 'Ab | Bb | Cm | Cm | Ab | Bb | G | G',
      parts: {
        drum: "x' - - - - - x - x' - - - - - - -",
        ...DREAD,
        choir: "c5 . . eb5 | d5 . . bb4 | c5 . g4 . | . . . - | c5 . . eb5 | f5' . . d5 | d5 . . . | b4 . . -",
        low: "r' . - r . - r -",
        deep: '@r',
        horn: '- - ab3 . | bb3 . . . | - - g3 . | c4 . eb4 . | ab3 . . . | bb3 . . . | - - b3 . | d4 . . .',
        bell: "- - - - | - - - - | c4' . . . | - - - - | - - - - | - - - - | d4' . . . | - - - -",
        snare: '- - - - | - - - - | - - - - | - - - - x, - x, - | - - - - | - - - - | - - - - | x, - x, - x - x - x x x x x x x x',
      },
    },
    C: {
      bars: 8,
      scale: 'c minor',
      extra: 'b',
      chords: 'Cm | Fm | Eb | G | Ab | Fm | G | Cm',
      parts: {
        ...TREAD,
        ...DREAD,
        bell: "c4' . . . | f4' . . . | g4' . . . | d4' . . . | c4' . . . | f4' . . . | d4' . . . | c4' . . .",
        choir: "- - eb5 . | c5 . ab4 . | bb4 . eb5 . | d5 . b4 . | c5 . . eb5 | f5' . . c5 | d5 . f5 . | eb5 . . .",
        horn: 'g3 . . c4 | ab3 . . . | g3 . . bb3 | g3 . b3 . | ab3 . . . | c4 . . ab3 | b3 . . d4 | c4 . . .',
        snare: '- - x, - | - - x, -',
        crash: 'x - - - | - - - - | - - - - | - - - - | x - - - | - - - - | - - - - | - - - -',
      },
    },
  },
  form: 'A B C',
}
