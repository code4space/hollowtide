import { wood } from '../engine/drums.ts'
import { handBell, marimba } from '../engine/instruments.ts'
import type { INTERFACE } from '../names.ts'
import type { Recipe } from './cook.ts'
import { clicks, series, swish, tune } from './foley.ts'
import { clang, hiss, layers, run, thud } from './kit.ts'

/** Short and dry. They are heard a thousand times. */
export const controls: Record<(typeof INTERFACE)[number], Recipe> = {
  hover: { gain: -22, make: (next) => layers(0.04, [run(next, wood(), 'a5', 0, 0, 0.035), 1], [hiss(next, 'band', 1900, 0.012), 0.25]) },
  press: { gain: -13, make: (next) => layers(0.09, [run(next, wood(), 'd5', 0, 0, 0.06), 0.9], [thud(200, 110, 0.06), 0.8]) },
  open: { gain: -15, make: (next) => layers(0.2, [swish(next, 0.16, 800, 2100, 0.6, 1.1), 1], [run(next, wood(), 'a5', 0, 0, 0.05), 0.6, 0.12]) },
  shut: { gain: -16, make: (next) => layers(0.18, [swish(next, 0.12, 1900, 800, 0.3, 1.1), 0.9], [thud(170, 95, 0.07), 0.9, 0.09], [run(next, wood(), 'd5', 0, 0, 0.05), 0.5, 0.09]) },
  // the key turns, the bolt gives, light behind the door
  unlock: {
    gain: -3.5, room: 0.28,
    make: (next) => layers(1,
      [clicks(next, 0.2, [0, 0.05, 0.1], 1600), 0.7],
      [layers(0.16, [clang(330, [[1, 1, 0.1], [2.3, 0.6, 0.06]], 0.14), 1], [thud(180, 80, 0.12), 1]), 0.9, 0.18],
      [tune(next, handBell(0.8), 'd5 a5 d6', [0.28, 0.35, 0.42], 0, 1), 0.8]),
  },
  teamIn: { gain: -9, make: (next) => layers(0.28, [tune(next, marimba(0.5), 'd5 a5', [0, 0.055], 0, 0.28), 1], [thud(190, 100, 0.06), 0.5, 0.055]) },
  teamOut: { gain: -12, make: (next) => layers(0.28, [tune(next, marimba(0.4), 'a5 d5', [0, 0.055], 0, 0.28), 1], [hiss(next, 'band', 1200, 0.05, { attack: 0.02 }), 0.3, 0.05]) },
  // cards under a thumb
  sortTurn: { gain: -14, make: (next) => series(0.2, [0, 0.028, 0.054, 0.078, 0.1], (i) => layers(0.05, [hiss(next, 'band', 1300, 0.016), 0.8], [run(next, wood(), ['d5', 'e5', 'g5', 'a5', 'd6'][i]!, 0, 0, 0.03), 0.9]), (i) => 0.6 + i * 0.1) },
}
