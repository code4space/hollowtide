import { envelope, filter, gainCurve, noise, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { crash, taiko, wood } from '../engine/drums.ts'
import { bowed, brass, celesta, choir, chime, glass, handBell, marimba, musicBox, towerBell } from '../engine/instruments.ts'
import type { CATCHING } from '../names.ts'
import type { Recipe } from './cook.ts'
import { boom, ease, plop, rain, series, swish, tune, wander } from './foley.ts'
import { clang, harp, hiss, layers, path, reversed, run, scatter, swell, sweep, thud } from './kit.ts'

/** Breath over a held chord, silent at both ends. */
const hum = (next: Random, notes: string, length: number, crest: number) => swell(run(next, choir('oo', 0.4), notes, 0, length * 0.8, length), length * crest, 1.4, 1.2)

/** Light that draws itself together. */
const gathers = (next: Random, notes: string, length: number) => layers(length,
  [reversed(run(next, harp(), notes, 0.02, 0.2, length)), 1],
  [swell(hiss(next, 'band', path([0, 700], [length, 5200]), length, { q: 1.1, hold: length }), length * 0.94, 2.4, 0.6), 0.5])

/** Water that comes back from very far away. */
const surge = (next: Random, length: number, crest: number) => {
  const lumps = wander(next, 9, 0.7, 1)
  return gainCurve(swell(filter(noise(seconds(length), 1, next), 'low', path([0, 180], [crest, 2400], [length, 340]), 0.7), crest, 2.2, 1.1), lumps)
}

/** The sounds of a catch: hands, doubt, and somebody new. All of them in D, whatever plays below. */
export const catching: Record<(typeof CATCHING)[number], Recipe> = {
  // sung for as long as the finger stays down
  ringHold: {
    gain: -10, room: 0.18,
    make: (next) => {
      const shake = wander(next, 6, 0.86, 1)
      return gainCurve(layers(2.6,
        [run(next, glass(0.05), 'd5+a5', 0, 2.4, 2.6), 1],
        [run(next, choir('oo', 0.06), 'd4+d5', 0, 2.3, 2.6), 0.7],
        [run(next, marimba(0.6), 'd5', 0, 0, 0.5), 0.8]), (t) => shake(t) * Math.min(1, (2.6 - t) / 0.4))
    },
  },
  // a wrong stitch, taken back
  ringMend: {
    gain: -7.5, room: 0.26,
    make: (next) => layers(0.8,
      [reversed(run(next, celesta(0.4), 'a5', 0, 0.02, 0.2)), 0.6],
      [tune(next, musicBox(), 'a4 d5 f#5 a5', [0.16, 0.24, 0.31, 0.4], 0.1, 0.8), 0.9],
      [scatter(next, 9, 0.4, 3200, 6400, 0.04), 0.14, 0.3]),
  },
  // the whole tune, home at last
  ringWhole: {
    gain: -5.5, room: 0.34,
    make: (next) => layers(1.35,
      [run(next, handBell(0.8), 'd5+f#5+a5+d6', 0, 0.3, 1.35), 0.55],
      [tune(next, harp(), 'd4 a4 d5 f#5 a5 d6 f#6', [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3], 0.2, 1.3), 0.7],
      [scatter(next, 14, 0.7, 3400, 7000, 0.06), 0.13, 0.16]),
  },
  versePause: {
    gain: -10, room: 0.4,
    make: (next) => layers(2.1,
      [hum(next, 'd4+a4+e5', 2.1, 0.45), 1],
      [swell(hiss(next, 'band', path([0, 500], [0.9, 1500], [2.1, 400]), 2.1, { hold: 2.1 }), 0.95, 1.5), 0.5],
      [tune(next, celesta(0.8), 'e6 a5', [0.9, 1.25], 0.2, 2), 0.3]),
  },

  // nobody has decided anything yet
  waiting: {
    gain: -14, room: 0.3,
    make: (next) => {
      const nerves = wander(next, 5, 0.6, 1)
      return gainCurve(swell(run(next, bowed(1300), 'd4+a4+b4', 0, 2.6, 2.9), 2.2, 1.2, 0.8), (t) => nerves(t) * (0.72 + 0.28 * Math.sin(TAU * 7.5 * t)))
    },
  },
  sniffs: { gain: -13, make: (next) => layers(0.46, [series(0.44, [0, 0.13, 0.29], () => swish(next, 0.09, 1500, 3200, 0.7, 1.2), (i) => 1 - i * 0.12), 1]) },
  grassStep: {
    gain: -12.5,
    make: (next) => layers(0.3, [thud(130, 74, 0.09), 1], [swish(next, 0.16, 2600, 1100, 0.3), 0.9, 0.01], [scatter(next, 6, 0.18, 1800, 3600, 0.014), 0.5, 0.03]),
  },

  // the crickets stop, and something small answers from the water
  hintRare: {
    gain: -11, room: 0.35,
    make: (next) => layers(1.3, [scatter(next, 9, 0.24, 4200, 5200, 0.02), 0.4], [tune(next, glass(0.02), 'a5 e6', [0.5, 0.74], 0.12, 1.3), 0.9], [plop(520, 0.18), 0.4, 0.5]),
  },
  hintEpic: {
    gain: -9, room: 0.4,
    make: (next) => layers(1.9,
      [swell(run(next, bowed(700), 'd3+a3', 0, 1.6, 1.9), 1.2, 1.6), 0.9],
      [tune(next, chime(0.8), 'a5 d6 e6', [0.55, 0.86, 1.02], 0.1, 1.9), 0.45],
      [series(1.6, [0.1, 0.62, 1.14], () => thud(110, 62, 0.12)), 0.9]),
  },
  // the tide goes out, all at once
  hintLegend: {
    gain: -8, room: 0.45,
    make: (next) => layers(2.4,
      [reversed(surge(next, 1.7, 0.5)), 0.9],
      [gainCurve(sweep('sine', 98, 147, 1.6, 0.5), (t) => Math.sin(Math.PI * Math.min(1, t / 1.6))), 0.9, 0.6],
      [run(next, towerBell(0.8), 'd4', 0, 0.1, 1.2), 0.5, 1.2]),
  },
  // even the wind
  hintLast: {
    gain: -9, room: 0.4, hall: 1.2,
    make: (next) => layers(2,
      [reversed(ease(run(next, choir('oo', 0.1), 'd4+eb4+a4', 0, 0.8, 1), 0.02, 0.1)), 0.7],
      [boom(next, 1, { from: 70, to: 30, grit: 1.4, dirt: 0.1 }), 0.8, 1],
      [plop(880, 0.14), 0.35, 1.35]),
  },

  joinRise: { gain: -8, room: 0.2, make: (next) => gathers(next, 'd4 a4 d5 f#5 a5 d6', 0.9) },
  // hello, you two
  joinSmall: {
    gain: -5.5, room: 0.2,
    make: (next) => layers(0.8, [tune(next, marimba(0.9), 'd5 a4 d5 f#5+a5', [0, 0.09, 0.18, 0.3], 0, 0.8), 1], [run(next, wood(), 'd6 a6', 0.18, 0, 0.3), 0.3], [scatter(next, 6, 0.3, 3000, 5000, 0.04), 0.12, 0.3]),
  },
  joinFine: {
    gain: -5, room: 0.28,
    make: (next) => layers(1.35,
      [tune(next, harp(), 'd4 a4 d5 f#5 a5 d6', [0, 0.07, 0.14, 0.21, 0.28, 0.42], 0.2, 1.35), 0.9],
      [tune(next, marimba(1), 'd4+d5 a4+f#5 d5+a5', [0, 0.21, 0.42], 0, 1.2), 0.8],
      [scatter(next, 14, 0.7, 3200, 6000, 0.05), 0.13, 0.42]),
  },
  joinBright: {
    gain: -4.5, room: 0.3,
    make: (next) => layers(1.9,
      [run(next, crash(), 'c4', 0, 0, 1.2), 0.14, 0.3],
      [tune(next, brass(1900), 'a4 d5+f#4 f#5+a4', [0, 0.15, 0.3], 0.55, 1.6), 0.55],
      [tune(next, harp(), 'd4 a4 d5 f#5 a5 d6 f#6', [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6], 0.2, 1.9), 0.7],
      [run(next, taiko(), 'd3', 0, 0, 0.6), 0.5, 0.3]),
  },
  joinRare: {
    gain: -4, room: 0.36,
    make: (next) => layers(2.7,
      [boom(next, 0.8, { from: 120, to: 44, grit: 1.6, dirt: 0.3 }), 0.5, 0.45],
      [tune(next, brass(2300), 'd4+a4 g4+b4 a4+d5 d5+f#5+a4', [0, 0.16, 0.31, 0.46], 0.9, 2.3), 0.5],
      [run(next, choir('ah', 0.08), 'd4+a4+d5+f#5', 0, 1.3, 2.2), 0.45, 0.45],
      [tune(next, handBell(1), 'd6 a5 f#6 d6 a6', [0.46, 0.62, 0.78, 0.94, 1.18], 0.2, 2.7), 0.35],
      [scatter(next, 26, 1.4, 3400, 7200, 0.06), 0.12, 0.46]),
  },
  joinBurst: {
    gain: -4.5, room: 0.25,
    make: (next) => layers(1.1, [boom(next, 0.7, { from: 170, to: 48, grit: 2, dirt: 0.5 }), 0.8], [run(next, crash(), 'c4', 0, 0, 1.1), 0.35], [scatter(next, 22, 0.8, 2600, 6800, 0.05), 0.2, 0.02]),
  },
  // one star finds its place in the night
  starFall: {
    gain: -8, room: 0.32,
    make: (next) => layers(0.9, [sweep('sine', 2349, 1175, 0.16, 0.05), 0.12], [tune(next, celesta(1), 'd5+a5', [0.14], 0.1, 0.9), 1], [scatter(next, 5, 0.2, 4000, 7000, 0.04), 0.15, 0.15]),
  },
  moonRise: {
    gain: -7, room: 0.4,
    make: (next) => layers(2.9,
      [swell(run(next, bowed(900), 'd3+a3+d4', 0, 2.7, 2.9), 2.5, 1.7, 0.6), 1],
      [hum(next, 'a4+d5', 2.9, 0.8), 0.6],
      [rain(next, 2.6, 24, { low: 2400, high: 5200 }), 0.08, 0.2]),
  },
  moonBreak: {
    gain: -3.5, room: 0.42,
    make: (next) => layers(2.2,
      [boom(next, 1, { from: 140, to: 36, grit: 2, dirt: 0.5 }), 0.8],
      [clang(1175, [[1, 0.8, 1.2], [1.51, 0.5, 0.9], [2.27, 0.5, 0.7], [3.1, 0.3, 0.4]], 1.6), 0.35],
      [scatter(next, 46, 1.6, 1900, 7400, 0.07), 0.3],
      [run(next, towerBell(1), 'd4+d5', 0, 0.1, 2.2), 0.4]),
  },
  // something looks back
  eyesOpen: {
    gain: -4, room: 0.4, hall: 1.2,
    make: (next) => layers(1.7,
      [reversed(ease(run(next, choir('ah', 0.05), 'd3+a3+eb4', 0, 0.5, 0.7), 0.01, 0.2)), 0.6],
      [boom(next, 1, { from: 90, to: 28, grit: 1.8, dirt: 0.25 }), 1, 0.68],
      [run(next, towerBell(0.9, 1.19), 'd3', 0, 0.1, 1), 0.5, 0.68]),
  },
  tideReturn: {
    gain: -3.5, room: 0.3,
    make: (next) => layers(2.9, [surge(next, 2.9, 1.4), 1], [boom(next, 1.2, { from: 110, to: 34, grit: 1.8, dirt: 0.4 }), 0.7, 1.45], [scatter(next, 30, 1.2, 2200, 5600, 0.05), 0.14, 1.5]),
  },

  // four small notes, and the same four from somebody who has grown into them
  grownUp: {
    gain: -4.5, room: 0.4,
    make: (next) => layers(2.7,
      [tune(next, musicBox(), 'd6 g6 a6 e6', [0, 0.13, 0.26, 0.4], 0.1, 0.9), 0.4],
      [tune(next, brass(1500), 'd4 g4 a4', [0.6, 0.8, 1], 0.17, 1.3), 0.75],
      [ease(run(next, brass(1700), 'a3+e4+a4', 0, 0.8, 1.4), 0.02, 0.4), 0.7, 1.22],
      [tune(next, towerBell(0.8), 'd4 g4 a4 e4', [0.6, 0.8, 1, 1.22], 0.1, 2.7), 0.5],
      [ease(run(next, choir('ah', 0.05), 'a4+e5', 0, 0.8, 1.4), 0.02, 0.5), 0.5, 1.22],
      [boom(next, 0.8, { from: 120, to: 46, grit: 1.4, dirt: 0.2 }), 0.6, 1.22]),
  },

  plateDown: { gain: -8, room: 0.1, make: (next) => layers(0.4, [thud(170, 84, 0.18), 1], [run(next, wood(), 'd4 a3', 0.06, 0, 0.3), 0.6], [hiss(next, 'band', 1300, 0.06), 0.5]) },
  // cut from stone, one after the other
  starSet: {
    gain: -9, room: 0.22,
    make: (next) => layers(0.55, [clang(587.3, [[1, 1, 0.4], [2.01, 0.5, 0.25], [2.76, 0.35, 0.12], [5.4, 0.2, 0.05]], 0.5), 0.8], [thud(260, 140, 0.05), 0.8], [scatter(next, 4, 0.12, 3400, 6000, 0.03), 0.14]),
  },
  stampNew: { gain: -6, room: 0.12, make: (next) => layers(0.4, [thud(230, 70, 0.16), 1.2], [hiss(next, 'low', 1500, 0.07), 1], [run(next, celesta(0.4), 'd6+a6', 0, 0.05, 0.35), 0.3, 0.05]) },
  // go well
  partSoft: {
    gain: -9, room: 0.42,
    make: (next) => layers(2.9,
      [tune(next, musicBox(), 'f#5 e5 d5 a4 b4 d5', [0, 0.34, 0.68, 1.1, 1.52, 2.02], 0.3, 2.9, (i) => 1 - i * 0.07), 1],
      [envelope(osc(seconds(2.9), 'triangle', 146.8, 0.5), 2.2, { attack: 0.5, release: 0.8 }), 0.16],
      [hum(next, 'd4+a4', 2.9, 0.5), 0.35]),
  },
}
