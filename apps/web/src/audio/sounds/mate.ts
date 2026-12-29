import { wood } from '../engine/drums.ts'
import { flute, handBell, marimba, pluck } from '../engine/instruments.ts'
import type { MATE } from '../names.ts'
import type { Recipe } from './cook.ts'
import { ease, series, swish, tune } from './foley.ts'
import { hiss, layers, run, thud } from './kit.ts'

const rope = () => pluck({ bright: 0.3, fade: 0.7, release: 0.2 })

/** The first mate. Short, dry, and never above a voice. */
export const mate: Record<(typeof MATE)[number], Recipe> = {
  // two spokes, and a firm grip: aye
  mateTakes: {
    gain: -9.5, room: 0.12,
    make: (next) => layers(0.7,
      [series(0.3, [0, 0.08, 0.18], (i) => run(next, wood(), ['a4', 'b4', 'd5'][i]!, 0, 0, 0.09), (i) => 0.6 + i * 0.2), 0.7],
      [thud(170, 92, 0.12), 0.7, 0.18],
      [tune(next, marimba(0.8), 'd4 a4', [0.18, 0.3], 0, 0.7), 1]),
  },
  // it is yours again
  mateGives: {
    gain: -10, room: 0.12,
    make: (next) => layers(0.75,
      [tune(next, marimba(0.7), 'a4 d4', [0, 0.13], 0, 0.6), 0.9],
      [run(next, rope(), 'd4', 0, 0.2, 0.5), 0.5, 0.13],
      [series(0.4, [0, 0.07, 0.17, 0.3], () => run(next, wood(), 'g4', 0, 0, 0.08), (i) => 0.8 - i * 0.2), 0.45, 0.2]),
  },
  // a pipe over the water
  mateCalls: {
    gain: -12.5, room: 0.34,
    make: (next) => layers(0.95,
      [ease(tune(next, flute(0.18), 'a5 d6 a5', [0, 0.2, 0.56], 0.2, 0.95), 0.02, 0.2), 1],
      [ease(run(next, flute(0.18), 'd6', 0, 0.26, 0.4), 0.02, 0.1), 0.4, 0.24],
      [swish(next, 0.2, 1600, 2600, 0.5, 2), 0.2]),
  },
  // twice on the rail. Look!
  mateNotices: {
    gain: -9, room: 0.22,
    make: (next) => layers(0.9,
      [series(0.3, [0, 0.11], () => layers(0.12, [run(next, wood(), 'd4', 0, 0, 0.1), 1], [thud(230, 120, 0.06), 0.6])), 0.9],
      [tune(next, handBell(0.6), 'd5 a5 d6', [0.26, 0.36, 0.5], 0.05, 0.9), 0.75],
      [hiss(next, 'band', 1900, 0.12, { attack: 0.05, q: 1.6 }), 0.25, 0.2]),
  },
}
