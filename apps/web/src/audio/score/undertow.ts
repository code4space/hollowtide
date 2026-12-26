import { drop, taiko, wood } from '../engine/drums.ts'
import { choir, drone, glass, pad, reed, towerBell } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'

// The rope pays out, and something breathes in time
const DOWN = { winch: 'x, - x, x, - - x, -', breath: "x - x, - | - - - -", sheet: '@' }

/** Going down slowly. Somebody very large hums in their sleep, and once the squeezebox of the Harrow answers. */
export const undertow: Song = {
  name: 'undertow',
  bpm: 60,
  meter: 4,
  level: -1.5,
  room: { seconds: 4.4, dark: 0.6 },
  echo: { beats: 1.5, feedback: 0.45 },
  motif: { voice: 'sleeper', guise: 'returning' },
  voices: {
    sleeper: { sound: choir('oo', 0.7), gain: -2, pan: -0.15, room: 0.7, echo: 0.1 },
    box: { sound: reed(0.2), gain: -12, pan: 0.35, room: 0.9, echo: 0.35 },
    sheet: { sound: pad(620, 1.6), gain: -8, low: 50, room: 0.45, wide: true, gate: 1 },
    deep: { sound: drone(1.6, 2.6), gain: -4, low: 26, room: 0.1 },
    light: { sound: glass(0.6), gain: -9, low: 74, pan: 0.3, room: 0.7, echo: 0.4 },
    drops: { sound: drop(), gain: -7, low: 81, pan: -0.5, room: 0.6, echo: 0.6 },
    winch: { sound: wood(), gain: -17, pitch: 62, pan: 0.5, room: 0.3 },
    breath: { sound: taiko(), gain: -5, room: 0.4 },
    bell: { sound: towerBell(1.4), gain: -12, pan: 0.1, room: 0.9 },
  },
  sections: {
    A: {
      bars: 8,
      scale: 'd minor',
      chords: 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | Gm7 | Dm | C6 | Am7',
      parts: {
        ...DOWN,
        sleeper: 'd4 . g4 . | . . f4 . | c4 . . . | . . - - | d4 . f4 . | a4 . . g4 | . . e4 . | . . - -',
        light: '- - - - | - - - - | - - 2, . | 4, . . . | - - - - | - - - - | - - 3, . | 1, . . .',
        deep: 'r . . . | . . . . | r . . . | . . . . | r . . . | r . . . | r . . . | r . . .',
        drops: '- - - - - 2, - - | - - 0, - - - - -',
        bell: "d4' . . . | - - - - | - - - - | - - - - | - - - - | - - - - | - - - - | - - - -",
      },
    },
    B: {
      bars: 8,
      scale: 'd minor',
      chords: 'Bbmaj7 | C | Dm | Dm | Gm7 | Am7 | Bbmaj7 | Asus4',
      parts: {
        ...DOWN,
        sleeper: 'f4 . d4 . | e4 . . g4 | . . a4 . | . . . . | bb4 . g4 . | a4 . e4 . | f4 . d4 . | e4 . . .',
        box: '- - - - | - - - - | d4 . g4 . | a4 . . . | e4 . f4 . | d4 . . . | - - - - | - - - -',
        light: '4, . . . | . . 3, . | - - - - | - - 5, . | . . . . | - - - - | 2, . 4, . | . . . .',
        deep: 'r . . . | r . . . | r . . . | . . . . | r . . . | r . . . | r . . . | r . . .',
        drops: '- 1, - - - - - - | - - - - - - 2, -',
      },
    },
  },
  form: 'A B',
}
