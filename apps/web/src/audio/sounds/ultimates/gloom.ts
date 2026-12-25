import { drive, filter, gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { brush, crash, snare, taiko, wood } from '../../engine/drums.ts'
import { bass, brass, celesta, choir, marimba, pad, reed } from '../../engine/instruments.ts'
import { bubbles, clang, hiss, layers, path, run, swell } from '../kit.ts'
import { boom, cry, ease, gale, grow, series, swish, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** A wolf, near or far. `top` is the note it settles on. */
const howl = (next: Random, length: number, top: number, bright = 1) =>
  ease(cry(next, length, (t) => path([0, top * 0.66], [length * 0.22, top], [length * 0.7, top * 1.02], [length, top * 0.7])(t) * (1 + 0.008 * Math.sin(TAU * 5.4 * t)), path([0, 420], [length * 0.3, 900 * bright], [length, 480]), { wave: 'triangle', breath: 0.05 }), 0.09, 0.2)

/** Trombone with a slide. */
const slide = (length: number, from: number, to: number) =>
  ease(filter(osc(seconds(length), 'saw', to, 1, 0, path([0, from / to], [length * 0.42, 1], [length, 1])), 'low', path([0, 700], [length * 0.4, 2300], [length, 1200])), 0.03, 0.12)

export const gloom = {
  // a slow drum, a hymn, and the last chord turns to the light
  playThemHome: {
    rise: {
      length: 0.85, gain: -1, room: 0.35, hall: 1.6,
      make: (next) => [
        [tune(next, taiko(), 'd3 d3 d3', [0, 0.42, 0.6], 0, 0.85, (i) => [1, 0.55, 0.8][i]!), 0.9],
        [tune(next, brush(), 'c4 c4 c4', [0.21, 0.42, 0.74], 0, 0.85), 0.35],
        [grow(tune(next, reed(0.2), 'd3+a3+f4', [0], 0.75, 0.85), 1), 0.7],
      ],
    },
    strike: {
      length: 1.8, gain: -1, room: 0.2, hall: 1.4,
      make: (next) => [
        // slowly to the grave
        [tune(next, reed(0.05), 'd3+f3+a3 c#3+e3+a3', [0, 0.26], 0.2, 0.6), 0.55],
        [tune(next, taiko(), 'd3 d3', [0, 0.26], 0, 0.6), 0.5],
        [series(0.2, [0, 0.05, 0.1], () => run(next, snare(), 'c4', 0, 0, 0.1), (i) => 0.6 + i * 0.2), 0.6, 0.45],
        // and dancing back
        [tune(next, brass(3300), 'd4+f#4+a4 g4+b4 a4+d5 d4+f#4+a4+d5', [0, 0.2, 0.3, 0.6], 0.09, 1.1, (i) => (i === 3 ? 1.2 : 0.95)), 0.62, 0.6, -0.4],
        [tune(next, reed(0.01), 'a5 b5 a5 f#5 a5 b5 c#6 d6', [0.05, 0.12, 0.2, 0.27, 0.37, 0.44, 0.52, 0.6], 0.06, 1.1), 0.42, 0.6, 0.6],
        [slide(0.3, 147, 220), 0.6, 0.92, -0.7],
        [tune(next, bass(700), 'd2 a2 d2 d2', [0, 0.2, 0.4, 0.6], 0.1, 1), 0.85, 0.6],
        [tune(next, snare(), 'c4 c4 c4 c4', [0.1, 0.3, 0.4, 0.5], 0, 0.9), 0.5, 0.6],
        [run(next, crash(), 'c4', 0, 0, 0.6), 0.4, 1.2, 0.4],
      ],
    },
  },

  // a yawn, a lullaby that forgets to go on, and a small snore
  goodNightAll: {
    rise: {
      length: 0.85, gain: -4, room: 0.25,
      make: (next) => [
        [ease(cry(next, 0.85, path([0, 260], [0.35, 420], [0.85, 175]), path([0, 420], [0.4, 1250], [0.85, 360]), { wave: 'triangle', breath: 0.3 }), 0.15, 0.2), 1],
        [tune(next, celesta(1), 'a4', [0.6], 0, 0.85), 0.35],
      ],
    },
    strike: {
      length: 1.8, gain: -5, room: 0.35, hall: 1.7, dark: 0.6,
      make: (next) => [
        [tune(next, celesta(1.2), 'f#5 a5 e5 d5 f#5 a4', [0, 0.17, 0.35, 0.56, 0.82, 1.14], 0, 1.8, (i) => 1 - i * 0.09), 1],
        [tune(next, marimba(0.8), 'd3 a3 d3 a3', [0, 0.35, 0.82, 1.14], 0, 1.8), 0.6],
        [ease(tune(next, choir('oo', 0.4), 'd4+f#4', [0], 0.9, 1.6), 0.3, 0.6), 0.5],
        [gainCurve(swell(hiss(next, 'band', path([0, 320], [0.3, 520]), 0.36, { hold: 0.36, q: 2 }), 0.26, 1, 1), (t) => 0.4 + 0.6 * Math.sin(TAU * 13 * t) ** 2), 0.75, 1.02, 0.5],
        [ease(osc(seconds(0.22), 'sine', 480, 1, 0, path([0, 1], [0.22, 0.6])), 0.06, 0.1), 0.12, 1.42, 0.5],
      ],
    },
  },

  // such a pretty little light
  comeCloser: {
    rise: {
      length: 0.9, gain: -3, room: 0.6, hall: 2.6, dark: 0.5,
      make: (next) => [
        [tune(next, celesta(0.9), 'e6 f6 e6 b5', [0, 0.22, 0.44, 0.66], 0, 0.9), 0.75, 0, across(0.9, 0.8, 0)],
        [grow(osc(seconds(0.9), 'sine', 58, 1, 0, path([0, 0.8], [0.9, 1.1])), 1.6), 0.9],
        [bubbles(next, 4, 0.8, 700, 1300), 0.2],
      ],
    },
    strike: {
      length: 1.75, gain: 0.3, room: 0.35, hall: 2.4, dark: 0.7,
      make: (next) => [
        [ease(grow(swish(next, 0.28, 260, 1700, 0.97, 1.2), 1.4), 0.01, 0.01), 2.2],
        [layers(0.4,
          [clang(820, [[1, 0.8, 0.2], [1.37, 0.8, 0.16], [2.21, 0.6, 0.12], [3.4, 0.4, 0.07]], 0.3), 1.1],
          [clang(610, [[1, 0.8, 0.2], [1.53, 0.8, 0.14], [2.6, 0.5, 0.08]], 0.3), 0.9, 0.022],
          [hiss(next, 'high', 2200, 0.04, { attack: 0.0008 }), 1.4]), 1, BEATS.comeCloser.blows[0]],
        [boom(next, 0.9, { from: 230, to: 40, grit: 4, tone: 1300 }), 1.4, BEATS.comeCloser.blows[0]],
        [bubbles(next, 11, 1, 95, 260), 1, 0.45],
        [ease(filter(gale(next, 1.2, path([0, 260], [1.2, 110]), 4), 'low', 420), 0.1, 0.5), 1.2, 0.4],
        [tune(next, celesta(0.9), 'e6 f6', [0, 0.2], 0, 0.6), 0.3, 1.2, 0.7],
      ],
    },
  },

  // one calls, one bites, and the others are not as dead as you thought
  oldPack: {
    rise: {
      length: 0.85, room: 0.7, hall: 2.6,
      make: (next) => [
        [howl(next, 0.8, 392, 0.8), 1, 0, 0.6],
        [grow(gale(next, 0.85, path([0, 300], [0.85, 500]), 8), 0.7), 0.6],
        [series(0.85, [0.52, 0.64, 0.7], () => run(next, wood(), 'e4', 0, 0, 0.12)), 0.35, 0, -0.5],
      ],
    },
    strike: {
      length: 1.8, room: 0.45, hall: 2.4,
      make: (next) => [
        [layers(0.4, [boom(next, 0.4, { from: 230, to: 66, grit: 3, tone: 1900 }), 1], [drive(ease(cry(next, 0.26, path([0, 150], [0.26, 96]), path([0, 900], [0.26, 500]), { rough: 0.7, rate: 36, breath: 0.4 }), 0.01, 0.08), 4), 0.7]), 1.2],
        [series(0.4, [0.05, 0.1, 0.17], () => run(next, wood(), 'c5', 0, 0, 0.1)), 0.5],
        ...[[293.7, 0.24, -0.9], [440, 0.4, 0.9], [349.2, 0.56, -0.4], [587.3, 0.74, 0.4]].map(([note, at, side], i) => [howl(next, 1.55 - at!, note!, 1 + i * 0.12), 0.72, at, side] as const),
        [ease(run(next, pad(520, 0.3), 'd2+a2', 0, 1, 1.6), 0.3, 0.5), 0.35, 0.2],
      ],
    },
  },
} satisfies Record<string, Ultimate>

