import { drive } from '../../engine/dsp.ts'
import { wood } from '../../engine/drums.ts'
import { bowed, brass, celesta, handBell, towerBell } from '../../engine/instruments.ts'
import type { HORO_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { boom, breaker, chain, clicks, creak, cry, ease, gale, grow, pace, rubble, series, shing, swish, tune } from '../foley.ts'
import { clang, hiss, layers, path, reversed, run, scatter, swell, sweep, thud } from '../kit.ts'
import type { Random } from '../../engine/dsp.ts'
import { giant, relief, under } from './shared.ts'

/** The bell on its back, and whoever stands next to it. */
const bell = (next: Random, note: string, length: number, loud = 1) =>
  layers(length, [run(next, towerBell(1.3), note, 0, 0.2, length), loud], [thud(140, 60, 0.14), 0.4 * loud], [hiss(next, 'band', 2400, 0.04, { attack: 0.001 }), 0.4 * loud])
/** One tooth, one tick. */
const tick = (next: Random, high = true) => run(next, wood(), high ? 'e6' : 'a5', 0, 0, 0.1)
const ticking = (next: Random, length: number, times: readonly number[], loud: (i: number) => number = () => 1) => series(length, times, (i) => tick(next, i % 2 === 0), loud)
/** Coils that were never meant to be seen. */
const spring = (next: Random, from: number, length: number) =>
  ease(layers(length, [sweep('triangle', from, from * 1.02, length), 0.5], [clang(from, [[1, 1, length], [1.02, 0.8, length * 0.9], [2.76, 0.4, length * 0.5]], length), 0.7], [creak(next, length * 0.7, path([0, 46], [length * 0.7, 13]), from * 1.6, 0.04), 0.7]), 0.002, 0.1)
// The quarter chime. It gets one note further with each round
const CHIME = ['d5', 'g5', 'a5', 'e5']
const chimes = (next: Random, count: number, length: number) =>
  layers(length, [tune(next, handBell(1.3), CHIME.slice(0, count).join(' '), CHIME.slice(0, count).map((_, i) => 0.05 + i * 0.26), 0.3, length), 1], [tune(next, celesta(0.8), CHIME.slice(0, count).join(' '), CHIME.slice(0, count).map((_, i) => 0.05 + i * 0.26), 0.3, length), 0.3])

export const horo: Record<(typeof HORO_SOUNDS)[number], Recipe> = {
  // something under the floor clears its throat
  horoStirs: {
    gain: 0, room: 0.4,
    make: (next) => layers(2,
      [ease(cry(next, 1.7, path([0, 44], [0.7, 62], [1.7, 38]), path([0, 170], [0.8, 420], [1.7, 160]), { breath: 0.6, rough: 0.4, rate: 11 }), 0.3, 0.5), 1],
      [under(1.8, path([0, 30], [0.9, 42], [1.8, 29]), 0.8), 0.6],
      [ticking(next, 1.6, pace(6, 0.34, 0.86, 0.2), (i) => 0.4 + i * 0.12), 0.7],
      [rubble(next, 1.2, 10, { low: 200, high: 900 }), 0.25, 0.3]),
  },
  // and then it strikes one
  horoOne: { gain: 3, room: 0.55, make: (next) => layers(2.4, [bell(next, 'e3', 2.4), 1], [under(1.2, path([0, 44], [1.2, 30]), 0.6), 0.4]) },
  // four notes low, all it ever had to say
  horoRoar: {
    gain: 5, room: 0.45,
    make: (next) => layers(2.4, [giant(next, 2.2, 1.2), 1], [bell(next, 'e3', 2.2), 0.5, 0.05], [ease(tune(next, brass(900), 'e2+b2 g2+d3', [0.1, 0.9], 0.8, 2.2), 0.1, 0.5), 0.6]),
  },
  // plates come up, wheels run free
  horoOpens: {
    gain: 4, room: 0.35,
    make: (next) => layers(2.3,
      [boom(next, 0.9, { from: 150, to: 40, dirt: 0.9 }), 1],
      [series(1.2, pace(7, 0.09, 1.12, 0.05), (i) => shing(next, 700 + ((i * 211) % 500), 0.3), (i) => 0.8 - i * 0.07), 0.45],
      [chain(next, 1.1, pace(12, 0.06, 1.08, 0.2)), 0.35],
      [ticking(next, 1.9, pace(22, 0.13, 0.94, 0.4), (i) => 0.4 + i * 0.025), 0.8],
      [giant(next, 1.6, 1.3), 0.5, 0.3]),
  },
  // what it has held for forty years
  horoLetsGo: {
    gain: 1, room: 0.6,
    make: (next) => layers(2.2,
      [ease(cry(next, 1.2, path([0, 72], [1.2, 40]), path([0, 520], [1.2, 180]), { breath: 0.8, rough: 0.2, rate: 9 }), 0.15, 0.5), 0.7],
      [tune(next, celesta(1.2), 'e5 g5 b5 d6 g6', [0.15, 0.32, 0.47, 0.6, 0.72], 0.5, 2.2), 0.8],
      [ease(tune(next, bowed(1500), 'e4+b4', [0.1], 1.4, 2), 0.4, 0.5), 0.35]),
  },
  horoQuarter1: { gain: -2, room: 0.5, make: (next) => chimes(next, 1, 1.2) },
  horoQuarter2: { gain: -2, room: 0.5, make: (next) => chimes(next, 2, 1.4) },
  horoQuarter3: { gain: -2, room: 0.5, make: (next) => chimes(next, 3, 1.7) },
  // the great hand goes up, and the weights with it
  horoHandUp: {
    gain: 1, room: 0.4,
    make: (next) => layers(1.6,
      [chain(next, 1.2, pace(14, 0.1, 0.94)), 0.55],
      [creak(next, 1.2, path([0, 10], [1.2, 34]), path([0, 120], [1.2, 240]), 0.08), 0.6],
      [ease(tune(next, brass(680), 'e2+b2 f2+b2', [0, 0.6], 0.7, 1.5), 0.08, 0.5), 0.9],
      [ticking(next, 1.5, pace(9, 0.2, 0.92, 0.1), (i) => 0.5 + i * 0.06), 0.7],
      [thud(92, 40, 0.3), 0.8, 0.05], [thud(92, 40, 0.3), 1, 0.7]),
  },
  // the whole chime at last, and the hour under it
  horoStrikes: {
    gain: 5, room: 0.6,
    make: (next) => layers(2.6,
      [bell(next, 'e2', 2.6), 1.2], [bell(next, 'e3', 2.2), 0.7, 0.01],
      [tune(next, handBell(1.2), 'd5+d6 g5+g6 a5+a6 e5+e6', [0.04, 0.17, 0.3, 0.43], 0.4, 2), 0.4],
      [boom(next, 0.6, { from: 130, to: 42, dirt: 0.6 }), 0.7]),
  },
  // everything that was heard, from the end
  horoWhirls: {
    gain: 3, room: 0.2,
    make: (next) => layers(1.35,
      [reversed(bell(next, 'e3', 1.1)), 0.9],
      [reversed(tune(next, handBell(0.9), 'e5 a5 g5 d5', [0.05, 0.3, 0.55, 0.8], 0.2, 1.1)), 0.6],
      [reversed(breaker(next, 1.1, 0.4, 0.6)), 0.7],
      [ticking(next, 1.1, pace(26, 0.075, 0.96), (i) => 0.4 + i * 0.02), 0.9],
      [swish(next, 1.1, 400, 2600, 0.8, 2), 0.7]),
  },
  // and there it is again, the same hour
  horoSets: { gain: 1, room: 0.35, make: (next) => layers(0.9, [clang(620, [[1, 1, 0.3], [2.4, 0.5, 0.2], [5.1, 0.3, 0.1]], 0.4), 0.5], [thud(170, 70, 0.16), 1], [tune(next, handBell(0.8), 'e5+b5', [0.05], 0.2, 0.85), 0.6], [tick(next), 1, 0.02]) },
  // a church bell, held still with both hands
  horoChokes: {
    gain: 6, room: 0.12,
    make: (next) => layers(0.95,
      [ease(bell(next, 'e2', 0.2), 0.001, 0.05), 1.3], [ease(bell(next, 'e3', 0.17), 0.001, 0.04), 0.8],
      [drive(thud(190, 48, 0.3), 2), 1.2, 0.14],
      [creak(next, 0.6, path([0, 60], [0.6, 7]), path([0, 520], [0.6, 170]), 0.05), 1, 0.18],
      [scatter(next, 12, 0.4, 900, 3200, 0.08), 0.5, 0.16]),
  },
  // quiet, apart from whatever has just come off
  horoSprings: {
    gain: 1, room: 0.45,
    make: (next) => layers(1.8,
      [spring(next, 196, 0.8), 0.9, 0.04], [spring(next, 147, 0.9), 0.7, 0.32],
      [series(1.6, pace(6, 0.12, 1.3, 0.55), (i) => clang(1250 + i * 170, [[1, 1, 0.16], [2.3, 0.5, 0.1]], 0.2), (i) => 0.8 - i * 0.12), 0.35],
      [relief(next), 0.8, 0.3],
      [tick(next), 0.5, 1.1], [tick(next, false), 0.25, 1.55]),
  },
  // somebody has to do it, and it is always the same one
  horoWinds: {
    gain: 1, room: 0.25,
    make: (next) => layers(1.3,
      ...[0, 0.32, 0.64].map((at, i) => [layers(0.3, [clicks(next, 0.26, pace(7, 0.032, 1.04), 1500 + i * 220), 1], [creak(next, 0.24, path([0, 24], [0.24, 38]), 240 + i * 50, 0.05), 0.6]), 1, at] as const),
      [spring(next, 262, 0.4), 0.25, 0.85], [tick(next), 1, 0.98], [tick(next, false), 0.9, 1.16]),
  },
  horoHeaves: {
    gain: 0, room: 0.3,
    make: (next) => layers(0.9, [creak(next, 0.6, path([0, 12], [0.6, 26]), path([0, 130], [0.6, 210]), 0.08), 0.7], [grow(gale(next, 0.8, path([0, 180], [0.8, 560]), 3), 1.4), 0.7], [under(0.8, path([0, 32], [0.8, 50]), 0.2), 0.7]),
  },
  // takes its time, and then it has arrived
  horoSlaps: {
    gain: 5, room: 0.25,
    make: (next) => layers(1.5, [swish(next, 0.24, 1800, 300, 0.85, 1.3), 0.8], [boom(next, 0.8, { from: 160, to: 38, dirt: 0.9 }), 1.2, 0.2], [breaker(next, 1.2, 0.12, 0.8), 0.8, 0.18], [rubble(next, 0.6, 10, { low: 120, high: 500 }), 0.3, 0.26]),
  },
  horoGrinds: {
    gain: 2, room: 0.2,
    make: (next) => layers(1.3,
      [series(1.1, pace(15, 0.06, 1.02), (i) => clang(300 + (i % 3) * 46, [[1, 1, 0.12], [1.7, 0.8, 0.1], [3.9, 0.5, 0.06]], 0.14), (i) => 0.5 + (i % 2) * 0.3), 0.8],
      [creak(next, 1.1, path([0, 34], [1.1, 62]), path([0, 380], [1.1, 260]), 0.05), 0.7],
      [hiss(next, 'band', path([0, 900], [1.1, 2100]), 1.1, { attack: 0.2 }), 0.5]),
  },
  // one more of yours
  horoStroke: { gain: -1, room: 0.4, make: (next) => layers(0.9, [run(next, towerBell(0.6), 'b3', 0, 0.1, 0.9), 0.8], [tick(next), 1], [thud(160, 80, 0.08), 0.5]) },
  // time is up, and everybody hears it
  horoTwelfth: {
    gain: 6, room: 0.55,
    make: (next) => layers(2.8,
      [series(1, pace(5, 0.24, 0.82), (i) => bell(next, i % 2 ? 'b2' : 'e3', 0.9), (i) => 0.4 + i * 0.1), 0.7],
      [swell(hiss(next, 'band', path([0, 300], [1, 2400]), 1.05, { attack: 0.6 }), 0.95), 0.6],
      [bell(next, 'e2', 2, 1.2), 1.4, 1], [bell(next, 'b2', 1.8), 0.8, 1.01],
      [boom(next, 1.2, { from: 170, to: 30, grit: 3, dirt: 1 }), 1.3, 1], [giant(next, 1.6, 1.2), 0.4, 1.05]),
  },
  // a quarter past
  horoSleeps: {
    gain: 1, room: 0.5,
    make: (next) => layers(2.8,
      [ticking(next, 1.9, pace(6, 0.2, 1.3), (i) => 0.9 - i * 0.12), 0.9],
      [creak(next, 1.4, path([0, 20], [1.4, 4]), path([0, 190], [1.4, 90]), 0.12), 0.5],
      [ease(cry(next, 1.9, path([0, 60], [1.9, 31]), path([0, 380], [1.9, 150]), { breath: 0.8, rough: 0.25, rate: 9 }), 0.25, 0.9), 0.9, 0.3],
      [tune(next, handBell(1.4), 'd5', [0], 0.4, 1.2), 0.45, 1.6]),
  },
}
