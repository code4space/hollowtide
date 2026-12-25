import { envelope, gainCurve, osc, seconds, TAU, type Curve, type Random } from '../../engine/dsp.ts'
import { frog, wood } from '../../engine/drums.ts'
import { brass, celesta, handBell, marimba, musicBox, pad, pluck, reed, tremolo } from '../../engine/instruments.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, swell, thud } from '../kit.ts'
import { arc, boom, breaker, cannon, creak, cry, ease, grow, hoof, pace, plop, series, shing, smash, swish, tune, wander } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** One trained voice on an open vowel. */
function soprano(next: Random, length: number, pitch: Curve, shake = 0.012) {
  const sway: Curve = (t) => pitch(t) * (1 + shake * Math.min(1, t / 0.35) * Math.sin(TAU * 5.9 * t))
  return cry(next, length, sway, (t) => Math.max(820, sway(t) * 1.02), { wave: 'triangle', breath: 0.04 })
}

const splash = (next: Random, length = 0.35) => hiss(next, 'low', path([0, 3600], [0.08, 2200], [length, 500]), length, { attack: 0.01 })
const buoyBell = (freq: number, length = 0.7) =>
  clang(freq, [[1, 0.8, 0.7], [2.41, 0.6, 0.5], [3.9, 0.4, 0.3], [5.3, 0.2, 0.15]], length, 0.002)

export const tide = {
  // a shell is planted, and three horns swear on it
  underOath: {
    rise: {
      length: 0.75, room: 0.25,
      make: (next) => [
        [series(0.75, [0, 0.2], () => layers(0.3, [clang(392, [[1, 0.8, 0.2], [2.3, 0.6, 0.12], [3.7, 0.3, 0.06]], 0.28), 1], [thud(180, 100, 0.1), 0.8])), 0.7],
        [shing(next, 880, 0.4), 0.8, 0.36],
        [grow(hiss(next, 'low', path([0, 260], [0.75, 1300]), 0.75, { hold: 0.75 }), 1.6), 1.1],
        [grow(tune(next, brass(900), 'd2+a2', [0], 0.7, 0.75), 1.4), 0.7],
      ],
    },
    strike: {
      length: 1.75, room: 0.3, hall: 1.8,
      make: (next) => [
        [boom(next, 0.9, { from: 170, to: 52, tone: 1600 }), 1.1],
        [clang(146.8, [[1, 0.8, 1.6], [1.5, 0.5, 1.5], [2.74, 0.7, 1], [4.1, 0.4, 0.6], [5.6, 0.25, 0.3]], 1.6), 0.55],
        [tune(next, brass(2300), 'd3+a3+d4 g3+d4+g4 a3+e4+a4', [0.03, 0.42, 0.63], 0.17, 0.9), 0.5],
        [tune(next, brass(2600), 'd3+a3+d4+a4', [0.84], 0.5, 0.9), 0.5],
        [swish(next, 0.9, 700, 4200, 0.6, 2.2), 0.55, 0.1, across(0.9, 0, -1)],
        [swish(next, 0.9, 760, 4400, 0.6, 2.2), 0.55, 0.1, across(0.9, 0, 1)],
      ],
    },
  },

  // gunports, a bosun's pipe, then seven guns to a shanty
  fullBroadside: {
    rise: {
      length: 0.7, room: 0.12,
      make: (next) => [
        [series(0.7, pace(6, 0.17, 0.72), () => layers(0.12, [run(next, wood(), 'd4', 0, 0, 0.12)], [thud(190, 90, 0.08), 0.9])), 1, 0, across(0.6)],
        [creak(next, 0.6, path([0, 20], [0.6, 46]), path([0, 190], [0.6, 260])), 0.5, 0.05],
        [ease(osc(seconds(0.42), 'sine', 2000, 1, 0, path([0, 0.55], [0.12, 0.6], [0.17, 1], [0.34, 1.02], [0.42, 0.8])), 0.03, 0.05), 0.4, 0.28],
      ],
    },
    strike: {
      length: 1.8, room: 0.22, hall: 1.6,
      make: (next) => {
        const { blows } = BEATS.fullBroadside
        const sizes = [1, 0.8, 1.05, 0.75, 0.95, 1.15, 1.5]
        const sides = [-0.7, 0.55, -0.25, 0.8, -0.85, 0.3, 0]
        return [
          ...blows.map((at, i) => [cannon(next, sizes[i], i === 6 ? 0.8 : 0.42), i === 6 ? 1.25 : 0.85, at, sides[i]] as const),
          ...blows.map((at, i) => [splash(next, 0.4), 0.42, at + 0.14, -sides[i]!] as const),
          [tune(next, reed(0.012), 'd4 d4 f4 g4 a4 g4 d4+a4+d5', blows, 0.09, 1.7, (i) => (i === 6 ? 1.3 : 0.8)), 0.42],
        ]
      },
    },
  },

  // she climbs to it, holds it, and something in the room breaks
  highC: {
    rise: {
      length: 0.75, gain: -2, room: 0.3,
      make: (next) => [
        [swell(hiss(next, 'band', path([0, 900], [0.22, 2200]), 0.24, { hold: 0.24 }), 0.18), 0.8],
        [soprano(next, 0.53, path([0, 523], [0.15, 523], [0.17, 659], [0.32, 659], [0.34, 784], [0.5, 800], [0.53, 1000]), 0.006), 1, 0.22],
        [grow(run(next, harp(), 'c4 e4 g4', 0.16, 0.2, 0.55), 1), 0.35, 0.2],
      ],
    },
    strike: {
      length: 1.8, gain: -1, room: 0.35, hall: 1.7,
      make: (next) => [
        [gainCurve(soprano(next, 1.45, path([0, 1000], [0.06, 1046.5], [1.45, 1046.5]), 0.016), (t) => (t < 0.42 ? 0.55 + t : t < 0.8 ? 0.97 : Math.max(0, 0.97 - (t - 0.8) * 1.4))), 0.8],
        [smash(next, 0.8, { low: 2093, high: 8400, count: 46 }), 0.85, 0.42],
        [smash(next, 0.5, { low: 2637, high: 8000, count: 20 }), 0.5, 0.5, -0.8],
        [smash(next, 0.5, { low: 3136, high: 8000, count: 20 }), 0.5, 0.57, 0.8],
        [run(next, harp(), 'c3 g3 c4 e4 g4 c5 e5', 0.055, 0.6, 1.2), 0.55, 0.5],
        [ease(tune(next, pad(1000, 0.2), 'c3+g3+e4', [0], 0.7, 1.25), 0.2, 0.5), 0.35, 0.5],
        [bubbles(next, 6, 0.8, 500, 1300), 0.2, 0.75],
      ],
    },
  },

  // first the blow, then the hooves that brought it
  alreadyLanded: {
    rise: {
      length: 0.6, room: 0.1,
      make: (next) => [
        [reversed(layers(0.6, [splash(next, 0.5), 1], [run(next, harp(), 'd5+a5', 0, 0.3, 0.6), 0.9], [boom(next, 0.5), 0.5])), 1],
      ],
    },
    strike: {
      length: 1.6, room: 0.25, hall: 1.3,
      make: (next) => [
        [boom(next, 0.35, { from: 260, to: 70, tone: 2600 }), 1],
        [splash(next, 0.3), 1.2],
        [run(next, marimba(0.8), 'd3+a3+d4', 0, 0, 0.6), 0.9],
        ...pace(11, 0.082, 1.06, 0.2).map((at, i) => [hoof(next, 1 - (i % 3) * 0.12), 0.85 * 0.87 ** i, at, -0.7 + i * 0.16] as const),
        [envelope(osc(seconds(1.1), 'triangle', 220, 1, 0, path([0, 1], [1.1, 0.3])), 0.3, { attack: 0.2, release: 1.2 }), 0.5, 0.22],
        [tune(next, celesta(0.8), 'a5 e5 d5 a4', [0, 0.17, 0.36, 0.58], 0, 1.2, (i) => 0.8 ** i), 0.35, 0.22, across(0.7, -0.4, 0.7)],
      ],
    },
  },

  // a drawn string, three arrows, a bicycle bell and a contented frog
  everyLetter: {
    rise: {
      length: 0.7, room: 0.15,
      make: (next) => [
        [creak(next, 0.68, path([0, 24], [0.68, 90]), path([0, 330], [0.68, 760]), 0.05), 0.9],
        [series(0.7, [0, 0.13, 0.36, 0.49], (i) => thud(i % 2 ? 130 : 150, 70, 0.12), (i) => (i % 2 ? 0.7 : 1)), 0.9],
        [grow(tune(next, tremolo(14, 1500), 'a3+f#4', [0], 0.6, 0.7)), 0.5],
      ],
    },
    strike: {
      length: 1.75, gain: -1.5, room: 0.3, hall: 1.2,
      make: (next) => {
        const twang = pluck({ bright: 0.9, fade: 0.7, release: 0.25 })
        const bell = (length: number) => gainCurve(clang(2350, [[1, 0.9, 0.5], [1.007, 0.6, 0.5], [2.1, 0.4, 0.2]], length), (t) => 0.55 + 0.45 * Math.sin(TAU * 21 * t))
        return [
          ...['a4', 'd5', 'f#5'].map((note, i) => [
            layers(0.4, [run(next, twang, note, 0, 0.1, 0.4), 1], [swish(next, 0.12, 3400, 1200, 0.3), 1], [run(next, wood(), 'a4', 0, 0, 0.1), 0.6, 0.08]),
            1, BEATS.everyLetter.blows[i], -0.7 + i * 0.7,
          ] as const),
          [tune(next, musicBox(), 'd4+a4+d5+f#5 a5 d6 f#6', [0, 0.12, 0.22, 0.32], 0.3, 1.1), 0.8, 0.55],
          [tune(next, tremolo(6, 1700), 'd4+f#4+a4', [0], 0.5, 1), 0.4, 0.5],
          [bell(0.24), 0.32, 0.86, 0.5],
          [bell(0.4), 0.32, 1.08, 0.5],
          [run(next, frog(5), 'e4', 0, 0, 0.35), 0.4, 1.36, -0.3],
        ]
      },
    },
  },

  // a buoy rocks awake, then every bell of the harbour in changes
  nobodySinks: {
    rise: {
      length: 0.8, room: 0.2,
      make: (next) => [
        [series(0.8, [0, 0.33, 0.57], (i) => buoyBell(i % 2 ? 494 : 440, 0.4), (i) => 0.5 + i * 0.25), 0.9, 0, (t) => Math.sin(t * 9) * 0.5],
        [grow(tune(next, brass(700), 'd2+a2', [0], 0.72, 0.8), 1.5), 1],
        [grow(hiss(next, 'low', 700, 0.8, { hold: 0.8 }), 1), 0.7],
      ],
    },
    strike: {
      length: 1.8, room: 0.3, hall: 1.6,
      make: (next) => {
        const changes = 'd6 c#6 b5 a5 g5 f#5 c#6 d6 a5 b5 f#5 g5 c#6 a5 d6'.split(' ')
        return [
          ...changes.map((note, i) => [run(next, handBell(0.7), note, 0, 0, 0.7), 0.55 * 0.96 ** i, i * 0.1, Math.sin(i * 2.1) * 0.8] as const),
          [buoyBell(293.7, 1.5), 0.6],
          [tune(next, brass(1300), 'd2+d3+a3', [0], 0.95, 1.3), 0.75],
          ...BEATS.nobodySinks.blows.map((at, i) => [layers(0.3, [arc(next, 0.22), 0.4], [thud(200, 70, 0.2), 1], [hiss(next, 'high', 3000, 0.06), 0.6]), 0.9, at, i * 0.7 - 0.7] as const),
        ]
      },
    },
  },
} satisfies Record<string, Ultimate>

export const tideComesHome: Ultimate = {
  // the shore is sucked bare, then the old motif arrives with the wave
  rise: {
    length: 0.9, room: 0.15,
    make: (next) => [
      [gainCurve(hiss(next, 'band', path([0, 3400], [0.9, 500]), 0.9, { hold: 0.9, attack: 0.08 }), wander(next, 30, 0.2, 1)), 1.1, 0, across(0.9, 0.7, -0.6)],
      [series(0.9, Array.from({ length: 34 }, (_, i) => i * 0.022 + next() * 0.02), () => clang(1300 + next() * 1600, [[1, 1, 0.03], [1.7, 0.5, 0.02]], 0.04), () => next() ** 2), 0.7, 0, across(0.9, 0.8, -0.8)],
      [grow(osc(seconds(0.9), 'sine', 52, 1, 0, path([0, 0.8], [0.9, 1.1])), 2.5), 1.1],
    ],
  },
  strike: {
    length: 1.8, gain: 0.5, room: 0.35, hall: 2.6,
    make: (next) => {
      const times = [0.18, 0.46, 0.74, 1.02]
      return [
        [breaker(next, 1.8, 0.2, 1.4), 1.1],
        [swish(next, 1.2, 1500, 500, 0.3, 0.7), 0.7, 0.3, across(1.2, -1, 1)],
        [boom(next, 1.2, { from: 120, to: 34 }), 0.9, 0.18],
        [tune(next, brass(2400), 'd3+d4 g3+g4 a3+a4 e3+e4', times, 0.26, 1.7, (i) => (i === 3 ? 1.2 : 1)), 0.75],
        [tune(next, handBell(1), 'd5 g5 a5 e5', times, 0, 1.8), 0.4],
        [plop(300, 0.2), 0.2, 1.5],
      ]
    },
  },
}
