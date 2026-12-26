import { drop, taiko, wood } from '../engine/drums.ts'
import { bass, bowed, brass, celesta, choir, drone, glass, musicBox, pad, towerBell, tremolo } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// A cradle, pushed by something in no hurry
const CRADLE = {
  rock: '0, 2, 1, 3 1, 2,',
  low: 'r . . | r . q,',
  creaks: 'x, - - | - - x,',
}
// Its heart is slower than yours
const HEART = { heart: "x' x, - - - -", shiver: '@r' }
// Everybody it ever sang to
const CHOIR = { drum: "x' - x, | x' x, x,", knell: "d3' . . | - - - | - - - | - - -", deep: '@r' }

/**
 * A lullaby on a music box. It says its line twice, and the second time one note is too low.
 * In the second layer somebody paler says it back a bar late, in the third all its sleepers sing it.
 * The last line stops before the last note, so whoever listens has to hum it.
 */
export const axolullaby: Song = {
  name: 'axolullaby',
  bpm: 88,
  meter: 3,
  room: { seconds: 3.2, dark: 0.55 },
  echo: { beats: 3, feedback: 0.28 },
  motif: { voice: 'box', guise: 'tide' },
  voices: {
    box: { sound: musicBox(), gain: 2, pan: -0.1, room: 0.3, echo: 0.14 },
    rock: { sound: celesta(0.7), gain: -4, low: 57, pan: 0.28, room: 0.3 },
    hum: { sound: choir('oo', 0.3), gain: -5, low: 50, room: 0.45, gate: 1 },
    bed: { sound: pad(620, 0.9), gain: -12, low: 54, wide: true, room: 0.4, gate: 1 },
    low: { sound: bass(360), gain: -2, low: 31, room: 0.06 },
    creaks: { sound: wood(), gain: -8, pitch: 52, pan: -0.5, room: 0.4 },
    drip: { sound: drop(), gain: -5, pitch: 83, pan: 0.5, room: 0.6, echo: 0.4 },
    echoes: { sound: glass(0.08), gain: -11, pan: 0.45, danger: true, room: 0.6, echo: 0.2 },
    heart: { sound: taiko(), gain: 3, danger: true, room: 0.2 },
    shiver: { sound: tremolo(7.3, 1300), gain: -8, low: 62, danger: true, room: 0.4, gate: 1 },
    sleepers: { sound: choir('ah', 0.14), gain: -6, storm: true, room: 0.5 },
    waltz: { sound: bowed(1300), gain: -8, low: 50, storm: true, room: 0.25, gate: 0.7 },
    horns: { sound: brass(1500), gain: -8, storm: true, room: 0.4 },
    drum: { sound: taiko(), gain: 3, storm: true, room: 0.25 },
    knell: { sound: towerBell(0.9), gain: -7, storm: true, room: 0.6 },
    deep: { sound: drone(0.5, 1.2), gain: -5, low: 26, storm: true },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd major',
      extra: 'bb',
      chords: 'D | G | D | A | D | Gm | A | D',
      parts: {
        ...CRADLE, ...HEART, ...CHOIR,
        box: "a4 . d5 | e5' . b4 | a4 . f#4 | e4 . . | a4 . d5 | e5' . bb4 | a4 . c#5 | d5 . .",
        drip: '- - - | - - - | - - - | - x, - | - - - | - - - | - - - | - - x,',
        bed: '@',
        echoes: '- - - | a4 . d5 | e5 . b4 | a4 . e4 | f#4 . . | g4 . d5 | e5 . a4 | f#4 . .',
        sleepers: "d4+a4' . f#4+d5 | g4+e5' . d4+b4 | d4+a4 . d4+f#4 | c#4+e4 . . | d4+a4' . f#4+d5 | g4+e5' . d4+bb4 | c#4+a4 . e4+c#5 | d4+d5 . .",
        waltz: '- * *',
        horns: 'd3 . . | b3 . . | a3 . . | c#4 . . | d4 . . | bb3 . . | a3 . . | f#3 . .',
      },
    },
    A2: {
      bars: 8,
      scale: 'd major',
      extra: 'bb',
      chords: 'D | G | D | A | D | Gm | A | D',
      parts: {
        ...CRADLE, ...HEART, ...CHOIR,
        box: "a5 . d6 | e6' . b5 | a5 . f#5 | e5 . . | a5 . d6 | e6' . bb5 | a5 . c#6 | d6 . .",
        hum: 'a3 . d4 | e4 . b3 | a3 . f#3 | e3 . . | a3 . d4 | e4 . bb3 | a3 . c#4 | d4 . .',
        bed: '@',
        echoes: '- - - | a5 . d6 | e6 . b5 | a5 . e5 | f#5 . . | g5 . d6 | e6 . a5 | f#5 . .',
        sleepers: "d4+a4' . f#4+d5 | g4+e5' . d4+b4 | d4+a4 . d4+f#4 | c#4+e4 . . | d4+a4' . f#4+d5 | g4+e5' . d4+bb4 | c#4+a4 . e4+c#5 | d4+d5 . .",
        waltz: '- * *',
        horns: "f#3 . a3 | g3 . b3 | a3 . . | a3 . c#4 | d4' . a3 | bb3 . d4 | c#4 . e4 | d4 . .",
      },
    },
    B: {
      bars: 8,
      scale: 'd major',
      extra: 'bb',
      chords: 'G | D | Em | Bm | G | D | Gm | A',
      parts: {
        ...CRADLE, ...HEART, ...CHOIR,
        box: "g5' . f#5 | f#5 e5 d5 | e5 . d5 | b4 . . | g5' . f#5 | a5 . d5 | e5' . bb4 | a4 . .",
        hum: 'b3 . . | a3 . . | g3 . . | f#3 . . | b3 . . | d4 . . | bb3 . . | c#4 . .',
        bed: '@',
        echoes: '- - - | a4 . f#4 | g4 . b4 | d5 . b4 | b4 . d5 | f#5 . a4 | g4 . d5 | e5 . c#5',
        sleepers: "d5+g5' . d5+f#5 | a4+f#5 a4+e5 a4+d5 | b4+e5 . b4+d5 | f#4+b4 . . | d5+g5' . d5+f#5 | f#4+a4' . a4+d5 | bb4+d5' . g4+bb4 | e4+a4 . .",
        waltz: '- * *',
        horns: "b3 . d4 | d4 . a3 | b3 . g3 | f#3 . b3 | d4' . b3 | a3 . d4 | bb3 . g3 | a3 . c#4",
      },
    },
    // The spring runs down
    C: {
      bars: 8,
      scale: 'd major',
      extra: 'bb',
      chords: 'D | G | D | A | D | Gm | A | A',
      parts: {
        ...HEART, ...CHOIR,
        rock: '0, - - 3, - - | 0, - - 2, - - | 0, - - 3, - - | 0, - - 2, - - | 0, - - 3, - - | 0, - - - - - | 1, - - - - - | - - - - - -',
        low: 'r . .',
        creaks: '- - - | - - x, | - - - | - - x,',
        drip: '- - - | - - - | - - x, | - - - | - - - | - - - | - - - | - x, -',
        box: "a4 . d5 | e5' . b4 | a4 . f#4 | e4 . . | a4, . d5, | e5 . bb4, | a4, . c#5, | . . .",
        hum: 'f#4 . . | g4 . . | f#4 . . | c#4 . . | d4 . . | d4 . . | e4 . . | . . .',
        echoes: '- - - | a4 . d5 | e5 . b4 | a4 . e4 | f#4 . . | g4 . d5 | e5 . a4 | c#5 . .',
        sleepers: "d4+a4' . f#4+d5 | g4+e5' . d4+b4 | d4+a4 . d4+f#4 | c#4+e4 . . | d4+a4' . f#4+d5 | g4+e5' . d4+bb4 | c#4+a4' . e4+c#5 | . . .",
        waltz: '- * * | - * * | - * * | - * * | - * * | - * * | - * * | - - -',
        horns: 'd3 . . | b3 . . | a3 . . | c#4 . . | d4 . . | bb3 . . | a3 . . | . . .',
        drum: "x' - x, | x' x, x, | x' - x, | x' x, x, | x' - x, | x' x, x, | x' - - | - - -",
      },
    },
  },
  form: 'A A2 B C',
}
