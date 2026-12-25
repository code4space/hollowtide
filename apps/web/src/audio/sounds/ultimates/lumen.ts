import { gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { crash } from '../../engine/drums.ts'
import { brass, celesta, choir, flute, glass, handBell, lead, marimba, organ, pad, pluck, pulse, towerBell } from '../../engine/instruments.ts'
import { clang, harp, hiss, layers, path, reversed, run, swell, thud } from '../kit.ts'
import { boom, breaker, chain, clicks, creak, ease, grow, pace, series, swish, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** Gas catches fire behind glass. */
const fwomp = (next: Random) =>
  layers(0.3, [swell(hiss(next, 'low', path([0, 300], [0.06, 1500], [0.28, 400]), 0.28, { hold: 0.28 }), 0.05, 1, 1.6), 1.6], [thud(170, 80, 0.12), 0.7])

const bird = (from: number, to: number, length = 0.08) =>
  ease(osc(seconds(length), 'sine', to, 1, 0, path([0, from / to], [length * 0.45, 1.15], [length, 1])), 0.01, 0.02)

/** A fist, well placed. */
const punch = (next: Random, weight: number) =>
  layers(0.24, [thud(260, 92 - weight * 14, 0.14 + weight * 0.08), 1.1], [hiss(next, 'band', 1500 - weight * 300, 0.04, { attack: 0.001 }), 1.5])

export const lumen = {
  // flint, flint, and then lamp after lamp up the quay
  allLampsLit: {
    rise: {
      length: 0.7, gain: -2, room: 0.2,
      make: (next) => [
        [series(0.7, [0, 0.16, 0.42], () => layers(0.1, [hiss(next, 'high', 3600, 0.04, { attack: 0.002 }), 1], [clang(2300, [[1, 0.6, 0.03]], 0.05), 0.5])), 1],
        [grow(hiss(next, 'high', 4400, 0.7, { hold: 0.7 }), 0.8), 0.45],
        [grow(run(next, glass(0.3), 'd5', 0, 0.6, 0.7), 1.4), 0.5],
      ],
    },
    strike: {
      length: 1.8, room: 0.35, hall: 1.8, dark: 0.2,
      make: (next) => [
        ...BEATS.allLampsLit.blows.map((at, i) => [layers(0.9, [fwomp(next), 1], [run(next, handBell(0.6), ['d5', 'e5', 'f#5', 'a5', 'b5'][i]!, 0, 0, 0.9), 0.8, 0.02]), 0.8, at, -0.9 + i * 0.4] as const),
        [boom(next, 0.5, { from: 150, to: 60, dirt: 0.6 }), 0.8, 0.68],
        [gainCurve(ease(tune(next, organ(5200), 'd4+a4+d5+f#5', [0], 0.6, 1.1), 0.03, 0.4), (t) => 0.55 + 0.45 * Math.cos(TAU * 2.4 * t)), 0.55, 0.68, (t) => Math.sin(TAU * 1.2 * t) * 0.9],
        [run(next, handBell(0.9), 'd6', 0, 0, 1), 0.6, 0.68],
        [swell(hiss(next, 'high', 3000, 1, { hold: 1 }), 0.3, 1), 0.22, 0.68, (t) => Math.sin(TAU * 1.2 * t) * 0.9],
      ],
    },
  },

  // the horn was a lie, the rocks are not
  neverAHarbour: {
    rise: {
      length: 0.85, room: 0.45, hall: 2.2,
      make: (next) => [
        [ease(tune(next, brass(620), 'd2+a2 c#2+g#2', [0, 0.44], 0.32, 0.85), 0.02, 0.08), 1.3],
        [creak(next, 0.8, path([0, 13], [0.8, 26]), path([0, 270], [0.8, 210]), 0.08), 0.6, 0, 0.6],
        [swell(hiss(next, 'low', 600, 0.85, { hold: 0.85 }), 0.5), 0.5],
      ],
    },
    strike: {
      length: 1.8, gain: 0.4, room: 0.25, hall: 1.7, dark: 0.55,
      make: (next) => [
        [boom(next, 0.9, { from: 165, to: 43, grit: 4, dirt: 1.3, tone: 1300 }), 1.3],
        [creak(next, 0.55, path([0, 140], [0.55, 22]), path([0, 420], [0.55, 170]), 0.09), 1.5, 0.02, across(0.5, -0.6, 0.4)],
        [series(0.7, [0.03, 0.08, 0.17, 0.21, 0.34, 0.47], () => clang(330 + next() * 420, [[1, 1, 0.08], [1.71, 0.7, 0.05], [2.9, 0.4, 0.03]], 0.1)), 1, 0, 0.3],
        [breaker(next, 1.3, 0.3, 0.9), 0.75, 0.15],
        [chain(next, 0.75, pace(26, 0.045, 0.955)), 0.95, 0.5, -0.5],
        [layers(0.4, [thud(150, 62, 0.3), 1.2], [clang(233, [[1, 0.8, 0.5], [1.41, 0.7, 0.4], [2.33, 0.5, 0.2]], 0.4), 0.8]), 1, 1.18, -0.4],
        [run(next, towerBell(0.4), 'd4', 0, 0, 0.7), 0.25, 1.1, 0.8],
      ],
    },
  },

  // a bell for the round, then one colour for each fist
  sevenColours: {
    rise: {
      length: 0.6, room: 0.15,
      make: (next) => [
        [series(0.6, [0, 0.12], () => clang(1318, [[1, 1, 0.5], [2.01, 0.5, 0.3], [3.4, 0.3, 0.15]], 0.45)), 0.8],
        [clicks(next, 0.6, [0.26, 0.33, 0.44, 0.5], 420), 0.8],
        [grow(swish(next, 0.6, 500, 4200, 0.95, 1.5), 1.2), 0.9],
      ],
    },
    strike: {
      length: 1.7, room: 0.2, hall: 1.3, dark: 0.2,
      make: (next) => {
        const colours = [marimba(0.7), pluck({ bright: 0.9, fade: 0.6, release: 0.2 }), pulse(3200), handBell(0.5), brass(3200), lead(4200), celesta(1)]
        const notes = ['d4', 'e4', 'f#4', 'g#4', 'a4', 'b4', 'd5']
        return [
          ...BEATS.sevenColours.blows.map((at, i) => [layers(0.5,
            [punch(next, i / 6), 1], [run(next, colours[i]!, notes[i]!, 0, 0.09, 0.4), 0.9]), 0.7 + i * 0.08, at, i % 2 ? 0.6 : -0.6] as const),
          [boom(next, 0.6, { from: 190, to: 48 }), 1, 0.78],
          [tune(next, brass(3000), 'd4+f#4+a4+d5', [0], 0.25, 0.8), 0.5, 0.78],
          [run(next, celesta(0.8), 'd5 e5 f#5 g#5 a5 b5 c#6 d6 e6 f#6', 0.045, 0, 0.9), 0.75, 0.82, across(0.45, -0.9, 0.9)],
        ]
      },
    },
  },

  // the dark holds one note. One bird knows better
  secondSunrise: {
    rise: {
      length: 0.85, gain: -3, room: 0.4, hall: 1.8,
      make: (next) => [
        [ease(tune(next, pad(420, 0.3), 'd3+a3', [0], 0.6, 0.85), 0.2, 0.3), 0.8],
        [grow(run(next, glass(0.4), 'd5+a5', 0, 0.75, 0.85), 1.8), 0.6],
        [series(0.85, [0.3, 0.41, 0.64, 0.73], (i) => bird(2300, 2900 + i * 150)), 0.4, 0, 0.6],
      ],
    },
    strike: {
      length: 1.8, gain: -0.5, room: 0.4, hall: 2.2, dark: 0.15,
      make: (next) => [
        [reversed(run(next, crash(), 'c4', 0, 0, 0.5)), 0.8],
        [grow(tune(next, brass(1500), 'd3+a3', [0], 0.45, 0.6), 1.3), 0.8],
        [run(next, harp(), 'd3 a3 d4 e4 f#4 a4 d5 e5 f#5 a5', 0.05, 0.5, 1.2), 0.6],
        [tune(next, brass(3000), 'd3+d4+f#4+a4+d5', [0], 0.6, 1.2), 0.75, 0.5],
        [ease(tune(next, choir('ah', 0.1), 'a4+d5+f#5', [0], 0.6, 1.3), 0.05, 0.4), 0.7, 0.5],
        [tune(next, flute(0.08), 'a5 b5 d6', [0.78, 0.92, 1.06], 0.12, 1.5), 0.35],
        [series(0.75, [0, 0.09, 0.2, 0.33, 0.4, 0.55, 0.62], (i) => bird(2200 + (i % 3) * 400, 3000 + (i % 4) * 330)), 0.2, 0.9, 0.7],
        [series(0.7, [0.05, 0.16, 0.3, 0.5], (i) => bird(3600, 2700 + i * 200)), 0.16, 0.95, -0.7],
        [run(next, crash(), 'c4', 0, 0, 1), 0.25, 0.5],
      ],
    },
  },
} satisfies Record<string, Ultimate>

