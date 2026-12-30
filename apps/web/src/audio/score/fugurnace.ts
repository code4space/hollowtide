import { crash, gust, heat, snare, surf, taiko, wood } from '../engine/drums.ts'
import { anvil, bass, bowed, brass, choir, drone, glass, organ, pulse, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// One bar in, one bar out
const BELLOWS = {
  air: 'x . . . . . | - - - - - -',
  sigh: '- - - - - - | x . . . . .',
  chest: '- - 0+1, 0+1 0+1 0+1\' | 0+1 0+1 0+1, - - -',
  heart: "x' - - - x, - | x - - x, - -",
  low: "r' . . . . r | r . . o . -",
  deep: '@r',
}
// The team, short of breath
const HURRY = {
  tongs: "x - x x - x | x' - x x - x",
  drum: "x' - x x' - x, | x' - x x' x x",
  saw: "r' r r o r r | r' r r q r r",
  brand: "- - - - 0' . | - - - - - -",
}
// It has decided to breathe out after all
const HEAT = {
  sparks: "0' 1 2 3 2 1 | 4' 3 2 1 2 3",
  haze: '@r',
  rolls: "x' - x, x - x | x' - x, x x x'",
}

/** A waltz for wine glasses and one pair of bellows. It breathes in for a bar and out for a bar, and in the third part it only breathes in. */
export const fugurnace: Song = {
  name: 'fugurnace',
  bpm: 152,
  meter: 6,
  level: 0.5,
  room: { seconds: 2.8, dark: 0.45 },
  echo: { beats: 3, feedback: 0.28 },
  motif: { voice: 'glasses', guise: 'tide' },
  voices: {
    glasses: { sound: glass(0.09), gain: 1.5, pan: -0.12, room: 0.5, echo: 0.2 },
    chest: { sound: organ(1500), gain: -8, low: 52, pan: 0.25, room: 0.3, gate: 0.8 },
    air: { sound: gust(), gain: -9, gate: 1, pan: -0.3, room: 0.3 },
    sigh: { sound: surf(), gain: -8, gate: 1, pan: 0.3, room: 0.3 },
    clink: { sound: anvil(0.6), gain: -13, pitch: 83, pan: 0.45, room: 0.5 },
    low: { sound: bass(560), gain: -2, low: 31, room: 0.03, gate: 0.85 },
    deep: { sound: drone(0.5, 1.2), gain: -8.5, low: 28 },
    heart: { sound: taiko(), gain: 0.5, room: 0.22 },
    crash: { sound: crash(), gain: -14, pan: 0.2, room: 0.35 },
    saw: { sound: bowed(1500), gain: 1.5, low: 40, danger: true, room: 0.12, gate: 0.6 },
    drum: { sound: taiko(), gain: 3, danger: true, room: 0.15 },
    tongs: { sound: wood(), gain: -9, pitch: 79, pan: -0.45, danger: true, room: 0.2 },
    brand: { sound: brass(1500), gain: -4, low: 52, danger: true, room: 0.3 },
    choir: { sound: choir('oo', 0.14), gain: 1.5, storm: true, room: 0.5 },
    horns: { sound: brass(2500), gain: -3.5, storm: true, room: 0.4 },
    sparks: { sound: pulse(1800), gain: -12, low: 64, storm: true, room: 0.25 },
    haze: { sound: tremolo(8.4, 1900), gain: -10, low: 76, storm: true, room: 0.4 },
    rolls: { sound: snare(), gain: -11, storm: true, room: 0.25 },
    roar: { sound: heat(), gain: -8, storm: true, gate: 1 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'e minor',
      extra: 'f d#',
      chords: 'Em | D | C | D | Em | F | Am | B',
      parts: {
        ...BELLOWS, ...HURRY, ...HEAT,
        glasses: "e4' . . a4 . b4 | f#4 . . . - - | g4' . . c5 . d5 | a4 . . . - - | b4' . . e5 . d5 | c5 . . a4 . f4 | e4 . a4 c5 . b4 | b4 . . f#4 . d#4",
        choir: 'e4 . . . . . | f#4 . . a4 . . | g4 . . . . . | a4 . . f#4 . . | b4 . . . . . | c5 . . a4 . . | c5 . . a4 . . | b4 . . d#4 . .',
        horns: "- - - - b3 . | d4 . . . . . | - - - - g3 . | f#4 . . . . . | - - - - e4 . | f4 . . c4 . . | e4 . . . c4 . | d#4 . . f#4 . .",
        clink: '- - - - - x | - - - - - - | - - - - - - | - - - x, - -',
        crash: 'x - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - -',
        roar: 'x . . . . . | . . . . . .',
      },
    },
    A2: {
      bars: 8,
      scale: 'e minor',
      extra: 'f d#',
      chords: 'Em | D | C | D | Em | F | B | Em',
      parts: {
        ...BELLOWS, ...HURRY, ...HEAT,
        glasses: "e4' . . a4 . b4 | f#4 . . . a4 . | g4' . . c5 . d5 | a4 . . . d5 . | e5' . . b4 . e5 | f5 . . c5 . a4 | b4 . a4 f#4 . d#4 | e4 . . . . .",
        choir: 'b4 . . . . . | a4 . . f#4 . . | c5 . . . . . | d5 . . a4 . . | b4 . . . . . | c5 . . f4 . . | f#4 . . b4 . . | g4 . . e4 . .',
        horns: "e4' . . . . . | - - - - a3 . | e4' . . . . . | - - - - f#4 . | g4' . . . . . | a4 . . f4 . . | d#4 . . . f#4 . | e4 . . b3 . .",
        clink: '- - - - - x | - - - - - - | - - - - - - | - - - x, - -',
        roar: 'x . . . . . | . . . . . .',
      },
    },
    // in, and in, and in
    B: {
      bars: 8,
      scale: 'e minor',
      extra: 'f d#',
      chords: 'C | D | Em | F | G | Am | B | B',
      parts: {
        ...HURRY, ...HEAT,
        air: 'x . . . . . | . . . . . .',
        sigh: '- - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - - - - | - - - x . .',
        chest: "0+1, - 0+1, - 0+1, - | 0+1 - 0+1 - 0+1 - | 0+1, - 0+1, - 0+1, - | 0+1 - 0+1 - 0+1 - | 0+1 - 0+1 - 0+1 - | 0+1 - 0+1 - 0+1 - | 0+1' - 0+1' - 0+1' - | 0+1' . . . - -",
        heart: "x - - - - - | x - - - - - | x - - x - - | x - - x - - | x - x - x - | x - x - x - | x x x x x x | x' - - - - -",
        low: "r, . . . . . | r, . . . . . | r, . . r, . . | r, . . r, . . | r . r . r . | r . r . r . | r' r' r' r' r' r' | r' . . - - -",
        deep: '@r',
        glasses: "g4 . . . . . | a4 . . . . . | b4 . . . . . | c5 . . . . . | d5 . . . g5 . | e5 . . . a5 . | b5' . . . . . | . . . . - -",
        choir: "e4 . . . . . | f#4 . . . . . | g4 . . . . . | a4 . . . . . | b4 . . . . . | c5 . . . . . | d#5' . . . . . | . . . . - -",
        horns: 'c4 . . . . . | d4 . . . . . | e4 . . . . . | f4 . . . . . | g4 . . . . . | a4 . . . . . | b4 . . . . . | . . . . - -',
        clink: '- - - x, - - | - - - x, - - | - - - x - - | - - - x - - | - x - x - x | - x - x - x | x x x x x x | - - - - - -',
        roar: 'x . . . . . | . . . . . .',
      },
    },
    // and out
    C: {
      bars: 8,
      scale: 'e minor',
      extra: 'f d#',
      chords: 'Em | C | Am | B | Em | F | B | Em',
      parts: {
        ...BELLOWS, ...HURRY, ...HEAT,
        glasses: "e5' . d5 b4 . g4 | c5 . b4 g4 . e4 | a4 . c5 e5 . c5 | b4 . . f#4 . d#4 | e4' . . a4 . b4 | f#4 . f4 . a4 c5 | b4 . a4 f#4 . d#4 | e4 . . . . .",
        choir: "b4' . . g4 . . | e4 . . g4 . . | c5 . . a4 . . | b4 . . d#4 . . | e4' . . a4 . b4 | a4 . . c5 . . | b4 . . f#4 . . | e4 . . . . .",
        horns: "e4' . . b3 . . | g4 . . e4 . . | a4 . . e4 . . | f#4 . . d#4 . . | g4' . . e4 . . | f4 . . a4 . . | f#4 . . d#4 . . | e4 . . . . .",
        clink: "x' - - - - x | - - - - - - | - - - - - x | - - - x, - -",
        crash: 'x - - - - - | - - - - - - | - - - - - - | - - - - - - | x - - - - - | - - - - - - | - - - - - - | - - - - - -',
        roar: 'x . . . . . | . . . . . .',
      },
    },
  },
  form: 'A A2 B C',
}
