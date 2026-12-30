import { filter, gainCurve, type Random } from '../../engine/dsp.ts'
import { snare, taiko, wood } from '../../engine/drums.ts'
import { bowed, brass, choir, flute, glass, handBell, pluck, reed, tremolo } from '../../engine/instruments.ts'
import { clang, harp, hiss, layers, path, reversed, run, scatter, swell, thud } from '../kit.ts'
import { boom, clicks, creak, cry, ease, gale, grow, hoof, pace, plop, series, shing, smash, swish, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** Hammered tin around a yak's neck. */
const cowbell = (freq: number, length = 0.35) =>
  clang(freq, [[1, 0.9, 0.3], [1.48, 0.8, 0.22], [2.63, 0.4, 0.12], [4.1, 0.25, 0.06]], length)

const low = (next: Random, length: number, pitch: number) =>
  ease(cry(next, length, path([0, pitch * 0.82], [length * 0.3, pitch], [length * 0.75, pitch], [length, pitch * 0.8]), path([0, 300], [length * 0.4, 720], [length, 340]), { breath: 0.1 }), 0.08, 0.2)

const whistle = (next: Random, notes: string, length: number) =>
  ease(layers(length + 0.05, [tune(next, reed(0.02), notes, [0], length, length + 0.05), 1], [tune(next, flute(0.4), notes, [0], length, length + 0.05), 0.7], [hiss(next, 'high', 2500, length, { hold: length }), 0.35]), 0.02, 0.04)

export const frost = {
  // three knocks of a staff, a fanfare, and nobody dares to breathe
  royalDecree: {
    rise: {
      length: 0.8, room: 0.55, hall: 1.8,
      make: (next) => [
        [series(0.8, [0, 0.26, 0.52], () => layers(0.2, [run(next, wood(), 'c4', 0, 0, 0.14), 1], [thud(200, 84, 0.16), 1.2]), (i) => 0.7 + i * 0.2), 1.1],
        [grow(tune(next, snare(), 'c4 c4 c4 c4 c4', [0.55, 0.6, 0.65, 0.7, 0.75], 0, 0.8), 1), 0.4],
      ],
    },
    strike: {
      length: 1.8, gain: -1, room: 0.45, hall: 2.2, dark: 0.2,
      make: (next) => [
        [tune(next, brass(3600), 'a4+d5 a4+d5 a4+d5 d5+a5', [0, 0.16, 0.24, 0.32], 0.05, 0.75, (i) => (i === 3 ? 1.2 : 0.9)), 0.8],
        [tune(next, brass(3600), 'd5+a5', [0.32], 0.26, 0.75), 0.6],
        [tune(next, taiko(), 'd3 d3', [0, 0.32], 0, 1), 0.7],
        [gainCurve(hiss(next, 'high', path([0, 3000], [0.35, 6200]), 0.5, { hold: 0.35, attack: 0.03 }), (t) => 1 - t), 0.9, 0.62],
        [scatter(next, 40, 0.45, 2600, 8000, 0.05), 0.55, 0.62],
        [clang(1174, [[1, 0.5, 1.2], [1.503, 0.4, 1.1], [2.01, 0.3, 0.9], [2.99, 0.2, 0.7]], 1.15, 0.02), 0.5, 0.64],
        [ease(run(next, glass(0.1), 'd6+a6', 0, 0.6, 1.1), 0.1, 0.4), 0.22, 0.66],
      ],
    },
  },

  // a tango step, one thrust, and the velvet comes down
  curtainFalls: {
    rise: {
      length: 0.75, room: 0.2,
      make: (next) => [
        [tune(next, pluck({ bright: 0.4, fade: 0.6, release: 0.1 }), 'a2+a3 g#2+g#3 g2+g3 a2+a3', [0, 0.19, 0.38, 0.57], 0.08, 0.75), 1.1],
        [grow(tune(next, tremolo(16, 2600), 'c5+e5', [0], 0.65, 0.75), 1.5), 0.8],
      ],
    },
    strike: {
      length: 1.6, room: 0.3, hall: 1.4,
      make: (next) => [
        [shing(next, 1480, 0.55), 1.2, 0, 0.3],
        [swish(next, 0.12, 5200, 1600, 0.2), 1.2],
        [tune(next, bowed(3200), 'a3+c4+e4+a4', [0], 0.08, 0.3), 0.9],
        [layers(0.4, [thud(240, 80, 0.12), 1], [run(next, wood(), 'd4', 0, 0, 0.12), 0.5]), 1.1],
        [gainCurve(filter(hiss(next, 'low', path([0, 1700], [0.55, 420]), 0.55, { hold: 0.55 }), 'low', 1500), (t) => (0.5 + 0.5 * Math.abs(Math.sin(t * 34))) * (0.4 + t * 1.4)), 1.7, 0.42],
        [clicks(next, 0.5, pace(13, 0.05, 0.93), 1100), 0.35, 0.42, 0.8],
        [layers(0.45, [thud(105, 48, 0.4), 1.2], [hiss(next, 'low', 600, 0.3), 1]), 1.4, 0.95],
        [tune(next, pluck({ bright: 0.3, fade: 0.7, release: 0.2 }), 'e2+e3 a2+a3', [1.12, 1.28], 0.1, 1.6), 0.7],
      ],
    },
  },

  // one bell, then all of them, shoulder to shoulder
  wholeHerd: {
    rise: {
      length: 0.8, room: 0.2,
      make: (next) => [
        [cowbell(560), 0.6, 0, -0.5],
        [cowbell(560), 0.45, 0.42, -0.4],
        [low(next, 0.72, 147), 1.2, 0.08, 0.3],
      ],
    },
    strike: {
      length: 1.8, gain: -1.5, room: 0.14, hall: 1.1, dark: 0.5,
      make: (next) => [
        // one after the other, all have an opinion
        [low(next, 0.5, 146.8), 1, 0, -0.8],
        [low(next, 0.46, 196), 0.95, 0.4, 0.8],
        [low(next, 0.4, 246.9), 0.8, 0.74, -0.3],
        [low(next, 0.75, 146.8), 1, 1.02, 0.4],
        [low(next, 0.72, 220), 0.8, 1.05, -0.6],
        ...Array.from({ length: 15 }, (_, i) => [cowbell([523, 698, 440, 830, 587][i % 5]!, 0.26), 0.55 + next() * 0.35, i * 0.093 + next() * 0.04, next() * 1.8 - 0.9] as const),
        [series(1.2, [0.05, 0.2, 0.44, 0.58, 0.82, 0.95], () => hoof(next, 1.7)), 0.8],
      ],
    },
  },

  // a star, a held breath, a cut, and the long night again
  polarNight: {
    rise: {
      length: 0.8, gain: -3, room: 0.7, hall: 2.8, dark: 0.15,
      make: (next) => [
        [tune(next, glass(0.01), 'a6 a6', [0, 0.42], 0.03, 0.8), 0.6, 0, 0.5],
        [grow(gale(next, 0.8, path([0, 900], [0.8, 420]), 9), 0.7), 0.5],
        [grow(run(next, bowed(700), 'd2', 0, 0.7, 0.8), 1.5), 0.6],
      ],
    },
    strike: {
      length: 1.75, room: 0.45, hall: 3, dark: 0.1,
      make: (next) => [
        [reversed(layers(0.22, [shing(next, 1320, 0.2), 1], [swish(next, 0.22, 6000, 1800, 0.1), 1.3])), 0.9, 0, across(0.2, -0.9, 0)],
        [smash(next, 0.5, { low: 980, high: 5600, count: 26 }), 1.3, BEATS.polarNight.blows[0]],
        [layers(0.3, [thud(420, 90, 0.2), 1.2], [hiss(next, 'high', 2000, 0.04, { attack: 0.0008 }), 1.4]), 1.3, BEATS.polarNight.blows[0]],
        [clang(740, [[1, 0.8, 1.2], [1.34, 0.6, 1], [2.13, 0.5, 0.8], [3.31, 0.35, 0.5]], 1.2), 0.42, 0.22, across(1, 0, 0.8)],
        [ease(tune(next, glass(0.3), 'd4+a4+e5', [0], 0.7, 1.35), 0.3, 0.6), 0.45, 0.4],
        [run(next, glass(0.01), 'a6', 0, 0.03, 0.8), 0.35, 0.95, 0.6],
      ],
    },
  },

  // two pairs of bells, a whistle, and many small feet on the plank
  comeAboard: {
    rise: {
      length: 0.75, room: 0.25,
      make: (next) => [
        [tune(next, handBell(0.7), 'a5 a5 a5 a5', [0, 0.13, 0.42, 0.55], 0, 0.75), 0.9],
        [swell(hiss(next, 'low', path([0, 500], [0.4, 1100], [0.75, 500]), 0.75, { hold: 0.75 }), 0.4), 0.7],
        [creak(next, 0.3, path([0, 26], [0.3, 12]), 1050, 0.07), 0.35, 0.3, -0.6],
      ],
    },
    strike: {
      length: 1.8, gain: -1.5, room: 0.22, hall: 1.2,
      make: (next) => [
        [whistle(next, 'f#4+a4+d5', 0.13), 0.7, 0, -0.3],
        [whistle(next, 'f#4+a4+d5', 0.36), 0.8, 0.2, -0.3],
        ...pace(17, 0.062, 1.01, 0.12).map((at, i) => [layers(0.08, [run(next, wood(), ['g4', 'a4', 'f4', 'bb4'][i % 4]!, 0, 0, 0.08), 0.8], [hiss(next, 'band', 1900, 0.025), 1]), 0.6, at, -0.9 + i * 0.1] as const),
        [layers(0.7, [boom(next, 0.4, { from: 170, to: 64, dirt: 0.8 }), 1], [hiss(next, 'low', path([0, 3000], [0.5, 500]), 0.55), 1.2], [creak(next, 0.25, path([0, 50], [0.25, 14]), 900, 0.08), 0.6]), 0.95, 0.7],
        [tune(next, reed(0.012), 'd5 e5 f#5 a5 f#5 a5 d4+d6', [0.84, 0.94, 1.04, 1.14, 1.24, 1.34, 1.46], 0.07, 1.8), 0.6],
        [tune(next, harp(), 'd3 a3 d3 a3', [0.84, 1.04, 1.24, 1.46], 0.1, 1.8), 0.6],
        [plop(700, 0.12), 0.3, 1.05, 0.7],
        [ease(run(next, choir('oo', 0.3), 'd4', 0, 0.3, 0.8), 0.2, 0.3), 0.2, 0.72],
        [swell(hiss(next, 'band', 1400, 0.3, { hold: 0.3 }), 0.05, 1, 1.5), 0.3, 0.74, 0.5],
      ],
    },
  },
} satisfies Record<string, Ultimate>
