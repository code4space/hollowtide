import { osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { wood } from '../engine/drums.ts'
import { bowed, celesta, handBell, musicBox } from '../engine/instruments.ts'
import type { ORRERY } from '../names.ts'
import type { Recipe } from './cook.ts'
import { boom, clicks, ease, gale, pace, series, swish, thunder, tune } from './foley.ts'
import { clang, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from './kit.ts'

/** One of the great hoops, struck by hand. */
const hoop = (freq: number, length: number, fade = 1) =>
  clang(freq, [[1, 1, 1.1 * fade], [1.003, 0.6, 1.3 * fade], [2.41, 0.42, 0.5 * fade], [3.9, 0.2, 0.22 * fade], [5.7, 0.08, 0.09]], length, 0.003)

/** A tooth that falls into its place. */
const tooth = (next: Random, tone = 1150) =>
  layers(0.12, [clang(tone, [[1, 0.8, 0.022], [1.62, 0.5, 0.014]], 0.08), 1], [run(next, wood(), 'e5', 0, 0, 0.06), 0.55])

const teeth = (next: Random, length: number, times: readonly number[], loud?: (i: number) => number) => series(length, times, (i) => tooth(next, i % 2 ? 1310 : 1110), loud)

/** Brass that hums when the wind goes round it. */
const singing = (freq: number, length: number, crest: number) => {
  const out = seconds(length)
  for (const [step, gain, beat] of [[1, 1, 0.9], [1.5, 0.45, 1.3], [2, 0.25, 1.7]] as const) osc(out, 'sine', freq * step, gain, 0, (t) => 1 + 0.003 * Math.sin(TAU * beat * t))
  return swell(out, crest, 1.4, 1.2)
}

const [D4, A4, D5, FIS5] = [293.7, 440, 587.3, 740]

/** What is heard at the Broken Orrery: brass, clockwork, and a music box that has lost some of its teeth. */
export const orrery: Record<(typeof ORRERY)[number], Recipe> = {
  // the works are wound up, and the light goes to look
  orreryCall: {
    gain: -8.5, room: 0.26,
    make: (next) => layers(1.45,
      [teeth(next, 0.75, pace(10, 0.11, 0.88), (i) => 0.5 + i * 0.05), 0.8],
      [singing(A4, 1.4, 0.75), 0.4],
      [swish(next, 1, 500, 2300, 0.7, 2.4), 0.8, 0.15],
      [run(next, musicBox(), 'd6', 0, 0.2, 0.7), 0.4, 0.72]),
  },
  // round and round, for as long as nobody has come
  orreryGear: {
    gain: -11, room: 0.24,
    make: (next) => layers(0.7,
      [teeth(next, 0.4, [0, 0.16], (i) => 1 - i * 0.35), 0.8],
      [run(next, musicBox(), 'd5', 0, 0.1, 0.65), 0.75, 0.01],
      [ease(singing(D4, 0.65, 0.2), 0.05, 0.3), 0.35]),
  },
  // one hoop after the other stands straight
  orreryRing: {
    gain: -5.5, room: 0.34,
    make: (next) => layers(1.1,
      [hoop(D5, 1.05, 0.7), 0.9],
      [thud(170, 84, 0.12), 0.6],
      [run(next, celesta(0.6), 'd6', 0, 0.05, 0.6), 0.35],
      [scatter(next, 6, 0.25, 2800, 5400, 0.02), 0.25, 0.02]),
  },

  // four notes, and one of them is not there any more
  orreryRare: {
    gain: -11, room: 0.42,
    make: (next) => layers(1.4,
      [tune(next, musicBox(), 'd5 a5 e6', [0.12, 0.46, 0.63], 0.2, 1.35), 1],
      [clicks(next, 0.05, [0], 1500), 0.4, 0.29],
      [singing(A4, 1.2, 0.5), 0.35, 0.1]),
  },
  // something large has caught
  orreryEpic: {
    gain: -7.5, room: 0.36,
    make: (next) => layers(1.95,
      [teeth(next, 1.05, pace(11, 0.15, 0.87), (i) => 0.4 + i * 0.06), 0.7],
      [layers(0.5, [thud(150, 66, 0.24), 1.1], [hoop(D4 / 2, 0.5, 0.4), 0.7]), 1, 0.98],
      [singing(D4 / 2, 1.8, 1.1), 0.8],
      [tune(next, musicBox(), 'd5 a5 d6', [1.02, 1.17, 1.32], 0.2, 1.9), 0.55]),
  },
  // all the hoops at once, and the weather hears of it
  orreryLegend: {
    gain: -7.5, room: 0.42,
    make: (next) => layers(2.45,
      [reversed(ease(hoop(D4, 1.1), 0.01, 0.3)), 0.7, 0.05],
      [series(1.1, [0, 0.16, 0.3, 0.43], (i) => hoop([D4, A4, D5, FIS5][i]!, 0.7, 0.8), (i) => 0.5 + i * 0.12), 0.7, 0.72],
      [ease(thunder(next, 1.2, { crack: 0.15, deep: 105 }), 0.12, 0.5), 0.9, 1.15],
      [ease(run(next, bowed(900), 'd3+a3', 0, 1, 1.25), 0.05, 0.3), 0.6, 1.12]),
  },
  // the clockwork stops. It never has
  orreryLast: {
    gain: -5, room: 0.45, hall: 1.4,
    make: (next) => layers(2.05,
      [teeth(next, 1.15, pace(6, 0.12, 1.34), (i) => 1 - i * 0.12), 0.9],
      [reversed(ease(gale(next, 0.9, path([0, 420], [0.9, 240]), 6), 0.02, 0.4)), 0.5, 0.25],
      [hoop(D4 / 2, 0.8, 0.6), 0.5, 1.2],
      [run(next, musicBox(), 'eb6', 0, 0.1, 0.5), 0.5, 1.36],
      [boom(next, 0.8, { from: 82, to: 36, grit: 1.5, dirt: 0.1 }), 0.9, 1.2]),
  },

  // for once the music box has all of its teeth
  orreryWhole: {
    gain: -5.5, room: 0.36,
    make: (next) => layers(1.75,
      [tune(next, musicBox(), 'd5 g5 a5 e5 f#5 d6', [0, 0.12, 0.24, 0.4, 0.52, 0.64], 0.2, 1.7), 0.9],
      [layers(1.1, [hoop(D4, 1.05), 0.8], [hoop(A4, 1.05), 0.6], [hoop(FIS5, 1.05, 0.8), 0.4]), 0.6, 0.64],
      [teeth(next, 0.7, pace(9, 0.075, 1)), 0.25],
      [run(next, handBell(0.7), 'd6+a6', 0, 0.1, 0.9), 0.22, 0.64]),
  },
  // up and out through the crack in the dome
  orreryGone: {
    gain: -10, room: 0.34,
    make: (next) => layers(1.4,
      [swish(next, 0.8, 700, 3000, 0.4, 2.2), 1],
      [tune(next, musicBox(), 'd6 a5 e5', [0.16, 0.34, 0.6], 0.2, 1.4, (i) => 1 - i * 0.22), 0.7],
      [teeth(next, 0.7, pace(6, 0.07, 1.25), (i) => 0.8 - i * 0.12), 0.5, 0.42],
      [ease(sweep('sine', 440, 880, 0.6, 0.1), 0.1, 0.35), 0.12, 0.05]),
  },
  // three clicks, and a glass stands somewhere else
  lensTurn: {
    gain: -10, room: 0.2,
    make: (next) => layers(0.6,
      [teeth(next, 0.3, [0, 0.07, 0.15]), 1],
      [hoop(D5 * 1.5, 0.45, 0.35), 0.4, 0.15],
      [hiss(next, 'band', 1600, 0.16, { attack: 0.06, q: 2 }), 0.35]),
  },
}
