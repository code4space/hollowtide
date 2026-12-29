import { filter, gainCurve, osc, seconds, TAU } from '../engine/dsp.ts'
import { shaker, wood } from '../engine/drums.ts'
import { celesta, glass, handBell, marimba, musicBox } from '../engine/instruments.ts'
import type { SHORE } from '../names.ts'
import type { Recipe } from './cook.ts'
import { clicks, ease, pace, plop, series, swish, tune } from './foley.ts'
import { bubbles, hiss, layers, path, run, scatter, sweep, thud } from './kit.ts'

export const shore: Record<(typeof SHORE)[number], Recipe> = {
  // the reel sings, the bait lands, a ring runs out
  baitDown: {
    gain: -5, room: 0.12,
    make: (next) => layers(0.75,
      [clicks(next, 0.24, pace(9, 0.017, 1.09), 2300), 0.35],
      [layers(0.3, [plop(430, 0.18), 1.2], [hiss(next, 'low', 1800, 0.08), 0.7]), 1, 0.26],
      [plop(760, 0.12), 0.4, 0.4], [plop(980, 0.1), 0.2, 0.52]),
  },
  // round, warm, never sharp: it is heard very often
  ringPerfect: {
    gain: -5, room: 0.22,
    make: (next) => layers(0.6,
      // one clear note, so a run of them is a tune
      [run(next, celesta(0.9), 'd5+d6', 0, 0.12, 0.6), 1],
      [run(next, marimba(0.8), 'd4+d5', 0, 0, 0.6), 1],
      [ease(run(next, glass(0.03), 'd5', 0, 0.18, 0.5), 0.02, 0.25), 0.4, 0.02],
      [scatter(next, 8, 0.25, 3000, 5600, 0.05), 0.12, 0.07]),
  },
  ringGood: { gain: -4.5, room: 0.1, make: (next) => layers(0.35, [run(next, marimba(0.6), 'a4+d5', 0, 0.05, 0.35), 1], [run(next, wood(), 'a5', 0, 0, 0.05), 0.25]) },
  // a pillow. Try again
  ringMiss: { gain: -7, make: (next) => layers(0.26, [thud(150, 88, 0.16), 1], [hiss(next, 'low', 520, 0.12, { attack: 0.01 }), 0.9], [tune(next, marimba(0.3), 'd4 c4', [0, 0.08], 0, 0.26), 0.5]) },
  // before its time: dry, short, and it asks
  ringEarly: { gain: -8.5, room: 0.06, make: (next) => layers(0.26, [tune(next, wood(), 'a4 b4', [0, 0.075], 0, 0.24), 1], [tune(next, marimba(0.25), 'a4 b4', [0, 0.075], 0, 0.24), 0.9], [thud(190, 120, 0.06), 0.5]) },
  // it has gone by: soft, and it sinks
  ringLate: { gain: -9.5, room: 0.16, make: (next) => layers(0.42, [filter(ease(tune(next, glass(0.03), 'e4 d4', [0, 0.1], 0.12, 0.42), 0.02, 0.15), 'low', 800), 1], [hiss(next, 'low', path([0, 700], [0.3, 260]), 0.32, { attack: 0.05 }), 0.8]) },
  // well waited
  ringPatient: { gain: -12.5, room: 0.4, make: (next) => layers(0.6, [swish(next, 0.32, 900, 1900, 0.4, 1.4), 0.6], [run(next, celesta(0.5), 'a5+e6', 0, 0.05, 0.5), 0.6, 0.09]) },
  // it saw you
  ringStartle: {
    gain: -4.5, room: 0.06,
    make: (next) => layers(0.5,
      [ease(osc(seconds(0.13), 'pulse', 1500, 1, 0, path([0, 0.55], [0.05, 1.1], [0.13, 0.95])), 0.003, 0.04), 0.5],
      [run(next, wood(), 'g6 c7', 0.04, 0, 0.12), 0.7],
      [series(0.4, pace(8, 0.036, 1.12), () => swish(next, 0.05, 1500, 2900, 0.3)), 1, 0.12],
      [thud(260, 130, 0.08), 0.9]),
  },
  // a little bell on the line: come and see
  lure: {
    gain: -11.5, room: 0.18,
    make: (next) => layers(0.8,
      [tune(next, shaker(), 'c5 c5 c5 c5', [0, 0.09, 0.3, 0.39], 0, 0.6), 0.5],
      [tune(next, handBell(0.35), 'a5 d6 a5 d6', [0, 0.09, 0.3, 0.39], 0, 0.8, (i) => 1 - i * 0.12), 0.7],
      [bubbles(next, 5, 0.6, 420, 1000), 0.6, 0.12]),
  },
  // a flick of the tail, and three rings on the water
  slipAway: {
    gain: -5.5, room: 0.18,
    make: (next) => layers(0.8,
      [swish(next, 0.24, 1100, 2600, 0.35), 1.2],
      [layers(0.3, [thud(210, 90, 0.12), 0.9], [hiss(next, 'low', path([0, 2800], [0.25, 700]), 0.26), 1]), 0.9, 0.12],
      [tune(next, marimba(0.5), 'a5 g5 d5', [0.2, 0.32, 0.47], 0, 0.8, (i) => 1 - i * 0.25), 0.6],
      [series(0.4, [0, 0.12, 0.26], (i) => plop(620 + i * 170, 0.1), (i) => 0.6 - i * 0.16), 0.8, 0.34]),
  },
  // two steps, a sniff, and a question
  trailFound: {
    gain: -8, room: 0.22,
    make: (next) => layers(0.95,
      [series(0.3, [0, 0.13], () => layers(0.09, [hiss(next, 'band', 1000, 0.07, { attack: 0.01 }), 1], [thud(140, 80, 0.06), 0.6])), 0.7],
      [tune(next, musicBox(), 'd5 g5 d5 a5', [0.26, 0.34, 0.42, 0.53], 0.1, 0.95), 0.9],
      [gainCurve(sweep('sine', 440, 620, 0.2, 0.04), (t) => 0.6 + 0.4 * Math.sin(TAU * 9 * t)), 0.18, 0.53]),
  },
}
