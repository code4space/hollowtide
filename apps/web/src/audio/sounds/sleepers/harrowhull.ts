import { drive } from '../../engine/dsp.ts'
import { wood } from '../../engine/drums.ts'
import { brass } from '../../engine/instruments.ts'
import type { HARROW_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { boom, breaker, chain, creak, cry, ease, gale, grow, pace, plop, rubble, series, squelch, swish, thunder, tune } from '../foley.ts'
import { clang, hiss, layers, path, reversed, run, swell, thud } from '../kit.ts'
import { giant, relief, under } from './shared.ts'

/** The anchor of a real ship, struck. */
const iron = (freq: number, length: number) =>
  clang(freq, [[1, 1, length], [1.52, 0.5, length * 0.9], [2.74, 0.7, length * 0.7], [5.4, 0.45, length * 0.4], [8.9, 0.25, length * 0.2]], length)

export const harrow: Record<(typeof HARROW_SOUNDS)[number], Recipe> = {
  // timber takes the weight of something that breathes in
  harrowStirs: {
    gain: -1, room: 0.35,
    make: (next) => layers(2.2,
      [creak(next, 2, path([0, 5], [1.2, 17], [2, 6]), path([0, 118], [1.2, 178], [2, 96]), 0.13), 0.9],
      [ease(cry(next, 2.1, path([0, 36], [1.1, 55], [2.1, 40]), path([0, 150], [1.1, 460], [2.1, 190]), { breath: 0.4, rough: 0.5, rate: 15 }), 0.5, 0.6), 0.9],
      [under(2.1, path([0, 30], [1.1, 44], [2.1, 31]), 0.8), 0.6],
      [chain(next, 0.9, pace(6, 0.1, 1.25)), 0.22, 1.1]),
  },
  harrowRoar: { gain: 5, room: 0.4, make: (next) => layers(2.2, [giant(next, 2.1), 1], [creak(next, 1.2, () => 22, 210, 0.1), 0.3, 0.1]) },
  // a whole deck, plank by plank
  harrowBreaks: {
    gain: 5, room: 0.3,
    make: (next) => layers(2.2,
      [boom(next, 1.1, { from: 170, to: 38, dirt: 1 }), 1.1],
      [series(1.6, pace(10, 0.05, 1.24), (i) => layers(0.18, [run(next, wood(), ['c4', 'e4', 'a3', 'd4'][i % 4]!, 0, 0, 0.15), 1], [hiss(next, 'band', 1700 - i * 70, 0.06, { attack: 0.001 }), 1.4]), (i) => 1 - i * 0.06), 1],
      [creak(next, 0.9, path([0, 44], [0.9, 12]), path([0, 320], [0.9, 140])), 0.7, 0.2],
      [rubble(next, 1.4, 22, { low: 150, high: 850 }), 0.6, 0.35]),
  },
  // link after link, a long way up
  harrowAnchorUp: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.6,
      [chain(next, 1.4, pace(17, 0.115, 0.95)), 0.75],
      [creak(next, 1.3, path([0, 9], [1.3, 30]), path([0, 110], [1.3, 205]), 0.09), 0.6],
      [ease(tune(next, brass(640), 'd2+a2 d#2+a2', [0, 0.62], 0.7, 1.6), 0.08, 0.5), 1],
      [thud(92, 40, 0.3), 0.8, 0.05], [thud(92, 40, 0.3), 1, 0.75]),
  },
  harrowAnchorFalls: {
    gain: 5, room: 0.3,
    make: (next) => layers(1.7,
      [swish(next, 0.26, 2600, 320, 0.85, 1.4), 0.9],
      [chain(next, 0.26, pace(8, 0.03, 1)), 0.4],
      [boom(next, 1.1, { from: 165, to: 33, grit: 3, dirt: 1 }), 1.3, 0.24],
      [iron(98, 1.2), 0.6, 0.24],
      [rubble(next, 0.8, 16, { low: 110, high: 480 }), 0.5, 0.3]),
  },
  // deep into the sand beside whoever kept still
  harrowAnchorSticks: {
    gain: 3, room: 0.3,
    make: (next) => layers(1.6,
      [drive(thud(125, 44, 0.45), 1.6), 1],
      [hiss(next, 'low', path([0, 2200], [0.5, 260]), 0.55), 1],
      [iron(147, 1.2), 0.35, 0.03],
      [chain(next, 0.7, pace(7, 0.05, 1.25)), 0.25, 0.1],
      [relief(next), 1, 0.22]),
  },
  // suckers let go of wood, one after another
  harrowGropes: {
    gain: 0, room: 0.2,
    make: (next) => layers(1.5,
      [series(1.3, pace(9, 0.19, 0.93), (i) => plop(300 + ((i * 137) % 260), 0.09), (i) => 0.6 + (i % 3) * 0.2), 1],
      [creak(next, 1.1, path([0, 14], [1.1, 24]), path([0, 240], [1.1, 165]), 0.07), 0.5],
      [squelch(next, 0.4, 700, 210), 0.7, 0.35], [squelch(next, 0.45, 820, 190), 0.8, 0.9],
      [under(1.4, path([0, 34], [1.4, 47]), 0.3), 0.6]),
  },
  harrowGrips: {
    gain: 3, room: 0.15,
    make: (next) => layers(1,
      [swish(next, 0.16, 500, 1700, 0.7), 0.7],
      [squelch(next, 0.5, 1100, 170), 1.3, 0.12],
      [drive(thud(150, 52, 0.35), 1.8), 1, 0.13],
      [creak(next, 0.7, path([0, 34], [0.7, 12]), path([0, 150], [0.7, 210]), 0.06), 0.6, 0.25]),
  },
  // the water runs out from under everybody
  harrowPulls: {
    gain: 2, room: 0.35,
    make: (next) => layers(2,
      [reversed(breaker(next, 1.8, 0.5, 0.9)), 1],
      [rubble(next, 1.6, 30, { low: 420, high: 1900, bias: 0.8 }), 0.35],
      [grow(gale(next, 1.9, path([0, 160], [1.9, 620]), 3), 1.6), 0.6],
      [under(1.9, path([0, 28], [1.9, 58]), 0.12), 0.8],
      [ease(tune(next, brass(640), 'd2+a2 d#2+a2 e2+a#2', [0, 0.6, 1.15], 0.6, 1.9), 0.08, 0.3), 0.8]),
  },
  harrowSeaReturns: {
    gain: 5, room: 0.3,
    make: (next) => layers(2.5, [breaker(next, 2.5, 0.85, 1.3), 1.1], [thunder(next, 1.7, { crack: 0.6, deep: 90 }), 0.6, 0.75], [under(2.2, path([0, 34], [0.9, 52], [2.2, 28]), 1), 0.8]),
  },
  // all hands folded, and a bell that means nothing by it
  harrowSleeps: {
    gain: 1, room: 0.45,
    make: (next) => layers(2.6,
      [rubble(next, 1.3, 18, { low: 80, high: 380 }), 0.6],
      [creak(next, 1.6, path([0, 24], [1.6, 4]), path([0, 170], [1.6, 84]), 0.14), 0.7],
      [ease(cry(next, 2, path([0, 62], [2, 33]), path([0, 420], [2, 160]), { breath: 0.7, rough: 0.35, rate: 12 }), 0.25, 0.9), 0.9, 0.3],
      [swell(hiss(next, 'low', path([0, 300], [1, 700], [2.2, 200]), 2.2, { attack: 0.8 }), 0.9), 0.5, 0.2],
      [iron(146.8, 1.1), 0.16, 1.45]),
  },
}
