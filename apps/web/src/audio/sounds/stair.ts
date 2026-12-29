import { filter, type Random } from '../engine/dsp.ts'
import { drop, wood } from '../engine/drums.ts'
import { celesta, choir, glass, slate, towerBell } from '../engine/instruments.ts'
import type { STAIR } from '../names.ts'
import type { Recipe } from './cook.ts'
import { boom, creak, ease, plop, rubble, series, tune } from './foley.ts'
import { bubbles, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from './kit.ts'

/** Heard from above the water. */
const sunk = (sound: Float32Array, light: number) => filter(sound, 'low', light, 0.6)

/** A wick that takes the flame. */
const kindle = (next: Random) => swell(hiss(next, 'low', path([0, 300], [0.08, 1300], [0.3, 480]), 0.32, { hold: 0.32 }), 0.08, 1, 1.6)

/** One stone turns on another, far down. */
const millstone = (next: Random, length: number, weight = 1) =>
  layers(length,
    [ease(creak(next, length, () => 24 * weight, path([0, 88 * weight], [length, 104 * weight]), 0.04), length * 0.3, length * 0.4), 0.9],
    [swell(hiss(next, 'band', path([0, 240], [length * 0.5, 420], [length, 260]), length, { hold: length, q: 1.2 }), length * 0.45, 1.4), 1])

const bell = (next: Random, note: string, length: number, light = 900) => sunk(run(next, towerBell(0.9), note, 0, 0.1, length), light)

/** What is heard at the Sunken Stair. All of it lies under one low ceiling of water. */
export const stair: Record<(typeof STAIR)[number], Recipe> = {
  // a lamp is set on the water, and sinks until 1.5
  stairCall: {
    gain: -6.5, room: 0.3,
    make: (next) => layers(1.55,
      [kindle(next), 0.7],
      [run(next, wood(), 'd4', 0, 0, 0.1), 0.35, 0.28],
      [plop(380, 0.22), 1, 0.3],
      [ease(sunk(run(next, glass(0.05), 'a4+d5', 0, 0.7, 1.2), 1500), 0.05, 0.7), 0.7, 0.32],
      [bubbles(next, 9, 0.95, 260, 620), 0.5, 0.45]),
  },
  // the next lamp answers. Its pitch says how deep it hangs
  stairLamp: {
    gain: -10.5, room: 0.42,
    make: (next) => layers(0.8,
      [kindle(next), 0.6],
      [run(next, glass(0.08), 'd5', 0, 0.3, 0.7), 1, 0.05]),
  },
  // the drum of the stair comes up by one step
  stairStep: {
    gain: -7, room: 0.32,
    make: (next) => layers(0.9,
      [thud(150, 62, 0.2), 0.9],
      [ease(millstone(next, 0.3, 1.5), 0.01, 0.1), 0.6],
      [run(next, slate(1.2), 'd4+a4', 0, 0, 0.8), 0.9, 0.02],
      [run(next, celesta(0.9), 'd5+a5', 0, 0.1, 0.85), 0.7, 0.05],
      [plop(700, 0.12), 0.3, 0.12]),
  },

  // the drops stop, and two notes come up from below
  stairRare: {
    gain: -11.5, room: 0.45,
    make: (next) => layers(1.35,
      [run(next, drop(), 'd6', 0, 0, 0.2), 0.5],
      [sunk(tune(next, celesta(1), 'a4 e5', [0.32, 0.62], 0.1, 1.3), 1700), 1],
      [ease(sunk(run(next, choir('oo', 0.2), 'a3+e4', 0, 0.6, 1), 700), 0.1, 0.3), 0.6, 0.3],
      [bubbles(next, 5, 0.5, 420, 900), 0.4, 0.55]),
  },
  // the stone begins to turn
  stairEpic: {
    gain: -9.5, room: 0.42,
    make: (next) => layers(1.95,
      [millstone(next, 1), 0.8],
      [bell(next, 'd4', 1.5, 1500), 0.8, 0.4],
      [bell(next, 'a4', 1, 1900), 0.6, 0.95],
      [tune(next, celesta(0.8), 'd5 a5 e6', [0.95, 1.12, 1.3], 0.1, 1.9), 0.6]),
  },
  // the water leaves the stair, and a bell rings that was never dry
  stairLegend: {
    gain: -8, room: 0.45,
    make: (next) => layers(2.4,
      [reversed(swell(hiss(next, 'low', path([0, 300], [0.7, 1900], [1.5, 520]), 1.5, { hold: 1.5 }), 0.5, 1.2, 1.6)), 1.6],
      [bubbles(next, 22, 1.3, 130, 460), 0.6, 0.1],
      [boom(next, 0.8, { from: 88, to: 40, grit: 1.4, dirt: 0.15 }), 0.7, 1.25],
      [run(next, towerBell(1), 'd3+d4', 0, 0.1, 1.1), 0.8, 1.25],
      [ease(run(next, choir('oo', 0.1), 'd3+a3+d4', 0, 0.8, 1.1), 0.05, 0.3), 0.7, 1.25]),
  },
  // three knocks, from under the lowest step
  stairLast: {
    gain: -5, room: 0.5, hall: 1.4,
    make: (next) => layers(2,
      [plop(1040, 0.12), 0.3],
      [series(1.8, [0.45, 0.85, 1.25], (i) => layers(0.5, [boom(next, 0.4, { from: 96 - i * 6, to: 44, grit: 1.8, dirt: 0.25, tone: 420 }), 1], [run(next, slate(0.7), 'd3', 0, 0, 0.4), 0.7], [rubble(next, 0.3, 5, { low: 220, high: 620 }), 0.35, 0.04]), (i) => 0.7 + i * 0.18), 1],
      [ease(sunk(run(next, choir('oo', 0.05), 'd3+a3+eb4', 0, 0.3, 0.7), 620), 0.3, 0.1), 0.5, 1.25]),
  },

  // every lamp, from the deepest to the first
  stairLit: {
    gain: -8, room: 0.36,
    make: (next) => layers(1.6,
      [series(0.7, [0, 0.09, 0.18, 0.27, 0.36, 0.45], () => kindle(next), (i) => 0.4 + i * 0.12), 0.7],
      [tune(next, glass(0.03), 'd4 a4 d5 e5 a5 d6', [0.02, 0.11, 0.2, 0.29, 0.38, 0.47], 0.5, 1.6), 0.8],
      [tune(next, celesta(0.8), 'd4 a4 d5 e5 a5 d6', [0.02, 0.11, 0.2, 0.29, 0.38, 0.47], 0.1, 1.6), 0.5],
      [plop(520, 0.2), 0.5, 0.56],
      [scatter(next, 8, 0.6, 2600, 4800, 0.05), 0.1, 0.5]),
  },
  // it sinks, and its lamp gets small
  stairGone: {
    gain: -5.5, room: 0.38,
    make: (next) => layers(1.5,
      [layers(0.4, [thud(190, 80, 0.14), 0.8], [hiss(next, 'low', path([0, 2200], [0.3, 420]), 0.34), 0.9]), 0.9],
      [sunk(tune(next, celesta(0.8), 'a4 e4 d4', [0.22, 0.46, 0.76], 0.1, 1.5, (i) => 1 - i * 0.24), 1300), 0.9],
      [reversed(ease(bubbles(next, 9, 0.9, 170, 560), 0.02, 0.3)), 0.6, 0.18],
      [ease(sweep('sine', 294, 110, 0.9, 0.2), 0.2, 0.4), 0.25, 0.2]),
  },
}
