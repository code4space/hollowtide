import { filter, gainCurve, type Random } from '../engine/dsp.ts'
import { drop, wood } from '../engine/drums.ts'
import { anvil, choir, glass, handBell, marimba } from '../engine/instruments.ts'
import type { MILL } from '../names.ts'
import type { Recipe } from './cook.ts'
import { creak, cry, ease, pace, series, tune } from './foley.ts'
import { bubbles, clang, hiss, layers, path, run, sweep, thud } from './kit.ts'

/** Damp planks under small feet. */
const footfall = (next: Random) => layers(0.09, [run(next, wood(), 'a4', 0, 0, 0.09), 0.5], [hiss(next, 'band', 1100, 0.03), 0.4])

const feet = (next: Random, length: number, times: readonly number[], loud: (i: number) => number) => series(length, times, () => footfall(next), loud)

/** Old oak that takes the weight, and a paddle that dips. */
const spoke = (next: Random, length: number, from: number, to: number, rate: number) =>
  layers(length + 0.5,
    [ease(creak(next, length, () => rate, path([0, from], [length * 0.6, to], [length, from * 0.92]), 0.05), length * 0.3, length * 0.4), 1],
    [hiss(next, 'low', path([0, 420], [0.2, 900], [0.6, 320]), 0.6, { attack: 0.18 }), 0.5, length * 0.55])

const hammer = (next: Random) =>
  layers(0.3, [thud(240, 105, 0.12), 1], [run(next, wood(), 'd4', 0, 0, 0.14), 1], [filter(run(next, anvil(0.3), 'a4', 0, 0, 0.25), 'low', 2200), 0.3])

/** Somebody speaks, and no word of it can be made out. */
function mumble(next: Random, length: number, words: readonly (readonly [at: number, long: number, hz: number])[], mouth: number) {
  return layers(length, ...words.map(([at, long, hz]) => {
    const line = path([0, hz * 0.96], [long * 0.4, hz * 1.08], [long, hz * 0.86])
    const open = mouth * (0.85 + next() * 0.4)
    return [ease(cry(next, long, line, path([0, open * 0.7], [long * 0.5, open], [long, open * 0.6]), { breath: 0.12 }), long * 0.25, long * 0.45), 0.8 + next() * 0.3, at] as const
  }))
}

const tin = (freq: number) => clang(freq, [[1, 1, 0.045], [1.71, 0.7, 0.03], [2.63, 0.35, 0.02]], 0.07)

export const mill: Record<(typeof MILL)[number], Recipe> = {
  // two spokes, silent at both ends, so it can loop
  millWheel: {
    gain: -19,
    make: (next) => filter(layers(3.4,
      [spoke(next, 0.95, 255, 330, 15), 1, 0.15],
      [spoke(next, 0.8, 225, 285, 13), 0.8, 1.85],
      [drop().play({ freq: 640, gate: 0, random: next }), 0.22, 1.35],
      [drop().play({ freq: 520, gate: 0, random: next }), 0.18, 3.02]), 'low', 1700),
  },
  millRest: {
    gain: -14, room: 0.12,
    make: (next) => layers(2.5,
      [ease(creak(next, 2, path([0, 17], [1.2, 9], [2, 4]), path([0, 300], [0.5, 340], [2, 165]), 0.07), 0.2, 0.3), 1],
      [sweep('triangle', 150, 82, 1.8, 0.6), 0.35, 0.1],
      [drop().play({ freq: 560, gate: 0, random: next }), 0.35, 2.15]),
  },
  millOff: {
    gain: -9, room: 0.2,
    make: (next) => layers(1.35,
      [feet(next, 1.2, pace(8, 0.125, 0.97), (i) => 0.9 - i * 0.1), 0.8],
      [tune(next, handBell(0.8), 'd5 g5 d6', [0.14, 0.27, 0.5], 0, 1.2, (i) => 0.75 + i * 0.12), 0.7]),
  },
  millHome: {
    gain: -7, room: 0.25,
    make: (next) => layers(1.7,
      [feet(next, 0.95, pace(7, 0.125, 1), (i) => 0.35 + i * 0.11), 0.8],
      [tune(next, handBell(1), 'd5 g5 b4+d5+g5', [0.3, 0.44, 0.8], 0, 1.7, (i) => 0.8 + i * 0.1), 0.65],
      [tune(next, marimba(1), 'd4 g4 g3+b3+d4', [0.3, 0.44, 0.8], 0, 1.7), 0.75]),
  },
  millCount: { gain: -19, make: (next) => layers(0.13, [run(next, wood(), 'd5', 0, 0, 0.12), 0.8], [run(next, marimba(0.25), 'd5', 0, 0, 0.13), 0.5]) },
  millMended: {
    gain: -5, room: 0.2,
    make: (next) => layers(2.7,
      ...[0, 0.33, 0.66].map((at, i) => [hammer(next), 0.8 + i * 0.12, at] as const),
      [thud(140, 62, 0.22), 0.7, 1.12],
      [ease(creak(next, 0.85, path([0, 7], [0.85, 24]), path([0, 190], [0.85, 340]), 0.05), 0.04, 0.3), 0.55, 1.14],
      [hiss(next, 'low', path([0, 380], [0.4, 1300], [1, 420]), 1, { attack: 0.4 }), 0.5, 1.35],
      [tune(next, marimba(1), 'd4 g4 b4 g3+d4+g4+d5', [1.5, 1.63, 1.76, 1.94], 0, 2.7), 0.6]),
  },
  // its paper has been under water
  pageDamp: {
    gain: -13,
    make: (next) => layers(0.5,
      [hiss(next, 'band', path([0, 620], [0.2, 1500], [0.42, 760]), 0.42, { attack: 0.14 }), 1],
      [hiss(next, 'band', 2300, 0.05, { attack: 0.01 }), 0.25, 0.06],
      [thud(150, 85, 0.09), 0.45, 0.36]),
  },
  murmur: {
    gain: -16, room: 0.1,
    make: (next) => filter(mumble(next, 2, [[0, 0.2, 118], [0.21, 0.15, 126], [0.37, 0.3, 112], [0.8, 0.16, 122], [0.97, 0.17, 132], [1.15, 0.18, 120], [1.34, 0.42, 101]], 470), 'low', 1500),
  },
  // the tide, as old as the beam
  beamHum: {
    gain: -13, room: 0.35,
    make: (next) => layers(2.7, [tune(next, choir('oo', 0.1), 'd4 g4 a4 e4', [0, 0.44, 0.88, 1.32], 0.4, 2.7, (i) => 0.8 + (i % 3) * 0.1), 1], [tune(next, choir('oo', 0.2), 'g3 g3 a3 e3', [0, 0.44, 0.88, 1.32], 0.4, 2.7), 0.3]),
  },
  oilCan: { gain: -20, make: () => layers(0.32, [tin(1150), 1], [tin(930), 0.8, 0.19]) },
  grumble: {
    gain: -15.5,
    make: (next) => gainCurve(filter(mumble(next, 1.15, [[0, 0.24, 104], [0.25, 0.16, 112], [0.45, 0.2, 98], [0.68, 0.42, 84]], 330), 'low', 720), (t) => 1 - 0.25 * t),
  },
  // one calls, and one far away answers lower
  echoIn: {
    gain: -9, hall: 1.9, room: 0.4,
    make: (next) => layers(1.55,
      [tune(next, glass(0.06), 'd5 a5', [0, 0.14], 0.16, 0.9), 0.55],
      [filter(tune(next, choir('ah', 0.1), 'a4 g4 d4', [0.42, 0.68, 0.94], 0.3, 1.55, (i) => 1 - i * 0.15), 'low', 1500), 0.9],
      [bubbles(next, 2, 0.4, 500, 700), 0.08, 0.3]),
  },
}
