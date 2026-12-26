import { drive, gainCurve, type Random } from '../../engine/dsp.ts'
import { snare, wood } from '../../engine/drums.ts'
import { anvil, bowed, choir, glass, pluck } from '../../engine/instruments.ts'
import type { TEMPEST_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { arc, boom, creak, cry, ease, gale, grow, hum, pace, rain, rubble, series, shing, sizzle, smash, swish, thunder, tune, wander } from '../foley.ts'
import { clang, hiss, layers, path, reversed, run, scatter, swell, thud } from '../kit.ts'
import { giant, relief, under } from './shared.ts'

/** When it calls: short, short, short, long. */
const CALL = [0, 0.24, 0.48, 0.76] as const
const LONG = 3
const call = (length: number, make: (long: boolean, i: number) => Float32Array) => series(length, CALL, (i) => make(i === LONG, i))

/** An old weathervane that has to look the other way. */
const vane = (next: Random, length: number, from: number, to: number) => creak(next, length, path([0, 34], [length, 13]), path([0, from], [length, to]), 0.04)

/** A string as long as a street, let go. */
const wire = (length: number, from: number, to: number) =>
  ease(drive(hum(length, path([0, from], [length * 0.2, to], [length, to * 0.94]), 0.5), 2), 0.004, length * 0.8)

export const tempest: Record<(typeof TEMPEST_SOUNDS)[number], Recipe> = {
  // a cloud that turns over in its sleep
  tempestStirs: {
    gain: -2, room: 0.4,
    make: (next) => layers(1.9,
      [ease(gale(next, 1.8, path([0, 130], [0.9, 420], [1.8, 170]), 4), 0.5, 0.6), 1.1],
      [under(1.8, path([0, 33], [0.9, 46], [1.8, 34]), 0.7), 0.7],
      [thunder(next, 1.3, { crack: 0, deep: 90 }), 0.45, 0.3],
      [vane(next, 0.5, 940, 1220), 0.12, 0.9],
      [scatter(next, 16, 1.4, 2400, 6200, 0.02), 0.25, 0.3]),
  },
  // wind first, then whatever is behind it
  tempestRoar: {
    gain: 5, room: 0.45,
    make: (next) => layers(2.2,
      [giant(next, 2, 0.86), 0.9],
      [ease(cry(next, 1.8, path([0, 150], [0.3, 320], [1.8, 118]), path([0, 700], [0.4, 1900], [1.8, 600]), { wave: 'pulse', breath: 0.5, rough: 0.35, rate: 17 }), 0.1, 0.8), 0.7],
      [ease(gale(next, 2, path([0, 300], [0.5, 1500], [2, 380]), 3), 0.2, 0.9), 0.8],
      [arc(next, 0.9, { rate: 31 }), 0.14, 0.15],
      [thunder(next, 1.7, { crack: 0.3, deep: 80 }), 0.5, 0.4]),
  },
  // three short, one long, and no answer
  tempestCalls: {
    gain: -2, room: 0.2,
    make: (next) => layers(1.9,
      [call(1.7, (long) => ease(drive(hum(long ? 0.72 : 0.1, () => 164.8, 0.6), 2.2), 0.005, long ? 0.45 : 0.03)), 0.7],
      [call(1.7, (long) => ease(drive(hum(long ? 0.72 : 0.1, () => 82.4, 0.3), 1.6), 0.005, long ? 0.45 : 0.03)), 0.5],
      [call(1.7, (long) => ease(arc(next, long ? 0.6 : 0.09, { rate: long ? 38 : 60 }), 0.003, 0.03)), 0.35],
      [tune(next, glass(0.02), 'e5 e5 e5 b5', CALL, 0.1, 1.9, (i) => (i === LONG ? 1 : 0.7)), 0.8]),
  },
  // it has the whole sky in its coils, and pulls it tight
  tempestGathers: {
    gain: 2, room: 0.4,
    make: (next) => layers(2,
      [grow(gale(next, 1.9, path([0, 160], [1.9, 1350]), 4), 1.5), 0.9],
      [creak(next, 1.8, path([0, 7], [1.8, 44]), path([0, 92], [1.8, 230]), 0.1), 0.75],
      [ease(tune(next, bowed(900), 'e2+b2 f2+c3 f#2+c#3', [0, 0.6, 1.15], 0.6, 1.9), 0.08, 0.3), 0.8],
      [grow(arc(next, 1.9, { rate: 52 }), 2.4), 0.5],
      [under(1.9, path([0, 27], [1.9, 62]), 0.1), 0.8]),
  },
  // and lets go
  tempestSkyFalls: {
    gain: 6, room: 0.4,
    make: (next) => layers(2.6,
      [swish(next, 0.5, 2600, 260, 0.9, 1), 1],
      [series(2.4, pace(5, 0.11, 1.35, 0.4), () => thunder(next, 1.2, { crack: 1, deep: 100 }), (i) => 1 - i * 0.13), 1.1],
      [boom(next, 1.4, { from: 150, to: 30, dirt: 1, grit: 3 }), 1.3, 0.44],
      [under(1.9, path([0, 52], [1.9, 25]), 1.1), 0.8, 0.45],
      [rain(next, 1.5, 90, { share: (t) => 1 - t / 1.5 }), 0.3, 0.8]),
  },
  // up, and up, and there is still some of it down here
  tempestUp: {
    gain: 3, room: 0.35,
    make: (next) => layers(2,
      [ease(gale(next, 1.9, path([0, 190], [1.9, 1700]), 3), 0.15, 0.5), 1],
      [series(1.7, pace(11, 0.13, 0.98, 0.05), (i) => layers(0.2, [thud(130 + i * 11, 60 + i * 6, 0.16), 1], [hiss(next, 'band', 700 + i * 160, 0.12, { attack: 0.03 }), 1]), (i) => 0.9 - i * 0.03), 0.7],
      [ease(cry(next, 1.7, path([0, 58], [1.7, 128]), path([0, 260], [1.7, 1100]), { breath: 0.4, rough: 0.4, rate: 14 }), 0.1, 0.6), 0.7],
      [vane(next, 0.6, 820, 1500), 0.16, 0.8]),
  },
  // it goes quiet. that is not better
  tempestHush: {
    gain: 0, room: 0.6,
    make: (next) => layers(2.7,
      [reversed(ease(gale(next, 0.8, path([0, 500], [0.8, 1800]), 3), 0.01, 0.7)), 1.1],
      [tune(next, glass(0.12), 'e4+b4 f#6', [0.72, 1.3], 0.9, 2.6, (i) => (i ? 0.35 : 0.8)), 0.8],
      [ease(tune(next, choir('oo', 0.4), 'b3+f#4', [0.8], 1, 2.6), 0.2, 0.6), 0.4],
      [vane(next, 0.45, 1050, 1380), 0.13, 1.15],
      [vane(next, 0.35, 1380, 1100), 0.09, 1.75]),
  },
  // the other end of it, from the other side
  tempestTail: {
    gain: 4, room: 0.25,
    make: (next) => layers(1.1,
      [swish(next, 0.2, 420, 3600, 0.85, 1.6), 1],
      [run(next, snare(), 'c4', 0, 0, 0.2), 1.1, 0.17],
      [hiss(next, 'high', 2400, 0.05, { attack: 0.0008 }), 1.4, 0.17],
      [boom(next, 0.6, { from: 170, to: 48 }), 0.8, 0.18],
      [arc(next, 0.4, { rate: 58 }), 0.35, 0.19],
      [rubble(next, 0.6, 9, { low: 180, high: 800 }), 0.35, 0.25]),
  },
  // sleet, sideways
  tempestBreath: {
    gain: 0, room: 0.3,
    make: (next) => layers(1.4,
      [ease(cry(next, 1, path([0, 70], [1, 48]), path([0, 500], [1, 260]), { breath: 0.9, rough: 0.2, rate: 11 }), 0.05, 0.4), 0.7],
      [swell(hiss(next, 'band', path([0, 900], [0.35, 3400], [1.2, 1500]), 1.25, { attack: 0.3, q: 0.9 }), 0.35), 1.2],
      [scatter(next, 64, 1.2, 2600, 7600, 0.05), 0.32, 0.08],
      [shing(next, 1960, 0.7), 0.2, 0.32]),
  },
  tempestBolt: {
    gain: 5, room: 0.35,
    make: (next) => layers(1.6,
      [hiss(next, 'high', 1900, 0.06, { attack: 0.0006 }), 1.9],
      [arc(next, 0.26, { low: 0.4, high: 2.6, rate: 71 }), 0.7],
      [wire(0.8, 420, 98), 0.5],
      [thunder(next, 1.5, { crack: 1.2, deep: 110 }), 1.2, 0.02],
      [boom(next, 0.7, { from: 190, to: 42 }), 0.8, 0.02]),
  },
  // one turn further on
  tempestMoves: {
    gain: -3, room: 0.3,
    make: (next) => layers(0.8,
      [ease(gale(next, 0.42, path([0, 500], [0.42, 1500]), 4), 0.08, 0.2), 0.8],
      [arc(next, 0.12, { rate: 60 }), 0.35, 0.28],
      [tune(next, glass(0.01), 'e5 b5', [0.05, 0.3], 0.12, 0.8), 0.6],
      [vane(next, 0.2, 900, 1300), 0.14, 0.1]),
  },
  // a moment in which it can see what is about to happen
  tempestFound: {
    gain: 3.5, room: 0.35,
    make: (next) => layers(1.5,
      [series(1.1, [0, 0.13, 0.27], () => hiss(next, 'high', 1700, 0.07, { attack: 0.0006 })), 1.7],
      [ease(arc(next, 0.95, { low: 0.3, high: 2.4, rate: 44 }), 0.002, 0.2), 0.75],
      [thunder(next, 1.2, { crack: 1.1, deep: 120 }), 0.9],
      [ease(cry(next, 0.9, path([0, 210], [0.2, 540], [0.9, 380]), path([0, 900], [0.9, 2300]), { wave: 'pulse', rough: 0.7, rate: 41 }), 0.02, 0.15), 0.55, 0.12],
      [gainCurve(swish(next, 0.6, 1800, 300, 0.95, 2.4), wander(next, 14, 0.6, 1)), 0.7, 0.86]),
  },
  // eighty-eight keys, all at once, and one that takes its time
  tempestPiano: {
    gain: 7, room: 0.45,
    make: (next) => {
      const strings = pluck({ bright: 0.78, fade: 2.4, release: 0.6 })
      const keys = ['c2+c#2+g2', 'f#1+g1', 'a2+a#2+e3', 'd3+d#3', 'g3+g#3+c#4', 'b3+c4', 'e4+f4+b4', 'a4+a#4', 'd5+d#5', 'g5+c#6']
      return layers(2.9,
        [boom(next, 0.8, { from: 210, to: 56, grit: 3, dirt: 1.1 }), 0.75],
        [drive(tune(next, strings, keys.join(' '), pace(10, 0.007, 1.3), 2, 2.7, (i) => 1 - i * 0.04), 2), 2.1],
        // the lid, and then the lid again
        [series(0.7, [0, 0.21, 0.36], (i) => layers(0.24, [run(next, wood(), ['g2', 'c3', 'e3'][i]!, 0, 0, 0.2), 1], [thud(210, 84, 0.16), 0.9]), (i) => 1 - i * 0.32), 1, 0.05],
        [clang(61.7, [[1, 1, 1.9], [1.008, 0.9, 1.8], [2.02, 0.6, 1.4], [3.05, 0.4, 1], [4.12, 0.25, 0.7]], 2.2), 0.5, 0.02],
        [smash(next, 0.5, { low: 1300, high: 5200, count: 22 }), 0.35, 0.08],
        [rubble(next, 1, 18, { low: 110, high: 620 }), 0.5, 0.2],
        [relief(next), 0.8, 0.72],
        [tune(next, strings, 'e6', [1.72], 0.4, 2.9), 0.9])
    },
  },
  // three times around, and then it only rumbles
  tempestSleeps: {
    gain: 0, room: 0.5,
    make: (next) => layers(2.8,
      [series(2, [0, 0.62, 1.24], (i) => ease(gale(next, 0.7, path([0, 520 - i * 120], [0.7, 210 - i * 30]), 3), 0.2, 0.4), (i) => 1 - i * 0.22), 1],
      [creak(next, 1.8, path([0, 19], [1.8, 4]), path([0, 150], [1.8, 72]), 0.14), 0.5],
      [ease(cry(next, 1.5, path([0, 66], [1.5, 34]), path([0, 420], [1.5, 170]), { breath: 0.7, rough: 0.4, rate: 11 }), 0.3, 0.7), 0.8, 1],
      [thunder(next, 1.3, { crack: 0, deep: 70 }), 0.4, 1.35],
      [sizzle(next, 0.9, 5200), 0.12, 0.1],
      [run(next, anvil(0.4), 'b5', 0, 0.1, 0.6), 0.08, 1.75]),
  },
}
