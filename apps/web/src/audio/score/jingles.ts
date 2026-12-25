import { crash, kick, snare, taiko } from '../engine/drums.ts'
import { bass, brass, choir, glass, handBell, lead, musicBox, pad, pluck, towerBell } from '../engine/instruments.ts'
import type { Song } from '../engine/notation.ts'
import type { JingleName } from '../names.ts'

export const jingles: Record<JingleName, Song> = {
  // the tide finally comes home
  victory: {
    name: 'victory',
    bpm: 132,
    meter: 4,
    level: 1,
    room: { seconds: 1.8, dark: 0.35 },
    motif: { voice: 'horn', guise: 'tide' },
    voices: {
      horn: { sound: brass(2600), gain: 0, room: 0.3 },
      lead: { sound: lead(3200), gain: -5, pan: 0.2, room: 0.25 },
      harmony: { sound: brass(1800), gain: -6, pan: -0.3, room: 0.3 },
      bells: { sound: handBell(1), gain: -8, pan: 0.35, room: 0.4 },
      low: { sound: bass(900), gain: -3, low: 38 },
      drum: { sound: taiko(), gain: -4, room: 0.15 },
      snare: { sound: snare(), gain: -9, room: 0.2 },
      crash: { sound: crash(), gain: -13, room: 0.2 },
    },
    sections: {
      A: {
        bars: 3,
        scale: 'd major',
        chords: 'D G | A | D',
        parts: {
          horn: "d4 - d4 g4 . a4' . . | e4 . . a4 . . c#5 . | d5' . . . . . - -",
          lead: "d5 - d5 g5 . a5' . . | e5 . . a5 . . c#6 . | d6' . . . . . - -",
          harmony: 'a3 - a3 d4 . d4 . . | c#4 . . e4 . . e4 . | f#4 . . . . . - -',
          bells: '- - - - | - - - - | d5 f#5 a5 d6 f#6, - - -',
          low: 'r . | r . r r | r .',
          drum: "x' - - x - x - - | x' - - x - - x x | x' - - - - - - -",
          snare: '- - - - | - - - - x, x x x | x - - -',
          crash: '- - - - | - - - - | x - - -',
        },
      },
    },
    form: 'A',
  },
  defeat: {
    name: 'defeat',
    bpm: 76,
    meter: 4,
    level: -2,
    room: { seconds: 2.6, dark: 0.55 },
    motif: { voice: 'box', guise: 'mirrored' },
    voices: {
      box: { sound: musicBox(), gain: 0, room: 0.5 },
      pad: { sound: pad(800, 0.4), gain: -8, low: 50, room: 0.4, wide: true },
      low: { sound: pluck({ bright: 0.2, fade: 3, release: 0.6 }), gain: -4, low: 38, room: 0.2 },
      bell: { sound: towerBell(0.7), gain: -13, room: 0.8 },
    },
    sections: {
      A: {
        bars: 2,
        scale: 'd minor',
        chords: 'Dm Gm | Dm',
        parts: {
          box: 'd5 . a4 . g4 . c5 . | a4 . . f4 d4 . . .',
          pad: '@',
          low: '@r',
          bell: '- - - - | - - d3 .',
        },
      },
    },
    form: 'A',
  },
  caught: {
    name: 'caught',
    bpm: 138,
    meter: 4,
    room: { seconds: 1.5, dark: 0.35 },
    motif: { voice: 'box', guise: 'tide' },
    voices: {
      box: { sound: musicBox(), gain: 0, room: 0.3 },
      harp: { sound: pluck({ bright: 0.5, fade: 1.4, release: 0.4 }), gain: -5, low: 55, pan: -0.3, room: 0.3 },
      bells: { sound: handBell(0.8), gain: -7, pan: 0.3, room: 0.4 },
      low: { sound: pluck({ bright: 0.25, fade: 2, release: 0.3 }), gain: -3, low: 43 },
      thud: { sound: kick(), gain: -8 },
    },
    sections: {
      A: {
        bars: 2,
        scale: 'g major',
        chords: 'G D | G',
        parts: {
          box: "g5 c6 d6' . a5 . b5 d6 | g6' . . . . - - -",
          harp: '0 1 2 3 0 1 2 3 | 0 1 2 3 4 5 6 -',
          bells: '- - - - | - - b5 d6 g6 - - -',
          low: '@r',
          thud: 'x - x - | x - - -',
        },
      },
    },
    form: 'A',
  },
  evolved: {
    name: 'evolved',
    bpm: 120,
    meter: 4,
    level: 0.5,
    room: { seconds: 2.4, dark: 0.3 },
    motif: { voice: 'bells', guise: 'tide' },
    voices: {
      bells: { sound: handBell(1.1), gain: 0, room: 0.4 },
      choir: { sound: choir('ah', 0.2), gain: -5, low: 57, room: 0.5, wide: true },
      glass: { sound: glass(0.15), gain: -7, pan: 0.25, room: 0.5 },
      harp: { sound: pluck({ bright: 0.65, fade: 1.4, release: 0.4 }), gain: -6, low: 50, pan: -0.25, room: 0.3 },
      low: { sound: bass(700), gain: -4, low: 38 },
      drum: { sound: taiko(), gain: -4, room: 0.2 },
      crash: { sound: crash(), gain: -14, room: 0.3 },
    },
    sections: {
      A: {
        bars: 3,
        scale: 'd major',
        chords: 'G A | D | D',
        parts: {
          bells: "d5 . g5 . a5' . e5 . | f#5' . a5 . d6 . . . | . . - -",
          choir: '- - * . | * . . . | . . - -',
          glass: '- - - - | a5 . . . | . . - -',
          harp: '0 1 2 3 4 5 6 7 1 2 3 4 5 6 7 8 | 0 1 2 3 4 5 6 7 8 9 8 7 6 5 4 3 | 0 - - -',
          low: 'r r | r . | . -',
          drum: "x - x - x x x x | x' - - - - - - - | - - - - - - - -",
          crash: '- - - - | x - - - | - - - -',
        },
      },
    },
    form: 'A',
  },
  rankUp: {
    name: 'rankUp',
    bpm: 132,
    meter: 4,
    level: 0.5,
    room: { seconds: 1.8, dark: 0.35 },
    motif: { voice: 'lead', guise: 'tide' },
    voices: {
      lead: { sound: lead(3000), gain: -2, room: 0.25 },
      horn: { sound: brass(2000), gain: -5, pan: -0.25, room: 0.3 },
      bells: { sound: handBell(1), gain: -7, pan: 0.3, room: 0.4 },
      low: { sound: bass(850), gain: -4, low: 38 },
      drum: { sound: taiko(), gain: -6, room: 0.15 },
    },
    sections: {
      A: {
        bars: 2,
        scale: 'd major',
        chords: 'G A | D',
        parts: {
          lead: "d4 . g4 a4' . e4 a4 c#5 | d5' . . . . - - -",
          horn: 'b3 . b3 c#4 . c#4 c#4 e4 | f#4 . . . . - - -',
          bells: '- - - - | d5 f#5 a5 d6 f#6, - - -',
          low: 'r r r r | r . . -',
          drum: "x' - x - x - x x | x' - - - - - - -",
        },
      },
    },
    form: 'A',
  },
  unlocked: {
    name: 'unlocked',
    bpm: 112,
    meter: 4,
    room: { seconds: 2.2, dark: 0.3 },
    motif: { voice: 'box', guise: 'tide' },
    voices: {
      box: { sound: musicBox(), gain: 0, room: 0.35 },
      harp: { sound: pluck({ bright: 0.55, fade: 1.4, release: 0.4 }), gain: -5, low: 55, pan: -0.3, room: 0.3 },
      glass: { sound: glass(0.14), gain: -9, pan: 0.25, room: 0.5 },
      low: { sound: pluck({ bright: 0.25, fade: 2.2, release: 0.3 }), gain: -4, low: 43 },
    },
    sections: {
      A: {
        bars: 2,
        scale: 'g major',
        chords: 'C D | G',
        parts: {
          box: "g4 . c5 . d5' . a4 . | b4 d5 g5' . . . - -",
          harp: '- - 0 1 - - 0 1 | 0 1 2 3 4 5 6 7',
          glass: '- - - - | g5 . . -',
          low: '@r',
        },
      },
    },
    form: 'A',
  },
}
