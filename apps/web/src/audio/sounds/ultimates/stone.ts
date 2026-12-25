import { gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { taiko, wood } from '../../engine/drums.ts'
import { choir, drone, flute, glass, handBell, slate, towerBell } from '../../engine/instruments.ts'
import { clang, hiss, layers, path, reversed, run, swell, thud } from '../kit.ts'
import { boom, clicks, creak, ease, gale, grow, pace, rubble, series, shing, swish, tune, wander } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** A slab dragged over a slab. */
const grind = (next: Random, length: number, tone = 340) =>
  gainCurve(layers(length,
    [hiss(next, 'band', tone, length, { hold: length, q: 1.2, attack: 0.05 }), 1.4],
    [creak(next, length, () => 34, (t) => tone * (0.5 + 0.1 * Math.sin(TAU * 1.3 * t)), 0.1), 0.9]), wander(next, 17, 0.35, 1))

/** One roof slate meeting another. */
const tile = (next: Random, freq: number) => clang(freq * (0.96 + next() * 0.08), [[1, 1, 0.12], [2.53, 0.7, 0.07], [4.7, 0.4, 0.03]], 0.15)

export const stone = {
  // it gives, it stands open, and the dark breathes out
  theDoorOpens: {
    rise: {
      length: 0.85, room: 0.3,
      make: (next) => [
        // three pulls
        ...[0, 0.27, 0.52].map((at, i) => [ease(grind(next, 0.17 + i * 0.07, 340 + i * 90), 0.02, 0.03), 1 + i * 0.25, at] as const),
        [series(0.85, [0, 0.27, 0.52], () => thud(120, 58, 0.14)), 1],
        [tune(next, glass(0.05), 'd5 a5', [0.44, 0.62], 0.15, 0.85), 0.35],
      ],
    },
    strike: {
      length: 1.8, room: 0.35, hall: 3, dark: 0.5,
      make: (next) => [
        [boom(next, 0.4, { from: 120, to: 40, grit: 3, dirt: 1, tone: 900 }), 1.3],
        [run(next, slate(0.7), 'd3+a3', 0, 0, 0.4), 0.7],
        // what was behind it breathes out
        [swell(layers(1.35, [tune(next, choir('ah', 0.25), 'd4+a4+e5', [0], 0.95, 1.35), 1], [gale(next, 1.35, path([0, 700], [0.7, 1500], [1.35, 600]), 5), 0.7]), 0.7, 1.6, 1), 1.5, 0.4],
        [rubble(next, 0.5, 8, { low: 700, high: 2200, bias: 1 }), 0.35, 0.2, 0.5],
      ],
    },
  },

  // stones that ring, and an old flute that knows the tune
  oldStones: {
    rise: {
      length: 0.85, gain: -2, room: 0.4, hall: 1.8,
      make: (next) => [
        [grow(run(next, drone(0.3, 0.3), 'd3', 0, 0.6, 0.85), 0.8), 1],
        [grow(gale(next, 0.85, path([0, 500], [0.5, 760], [0.85, 600]), 11), 0.6), 0.6, 0, across(0.85)],
        [run(next, slate(0.8), 'a3', 0, 0, 0.6), 0.5, 0.45],
      ],
    },
    strike: {
      length: 1.8, gain: -2, room: 0.4, hall: 2.2,
      make: (next) => [
        [tune(next, slate(1.5), 'd4 a3 f4 g4 a4 d4 c5 a4', [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 0.98], 0, 1.8), 0.9, 0, (t) => Math.sin(t * 5) * 0.7],
        [tune(next, flute(0.4), 'd5 f5 e5 c5 d5', [0.5, 0.72, 0.84, 0.96, 1.1], 0.16, 1.75, (i) => (i === 4 ? 1.1 : 0.85)), 0.6],
        [run(next, taiko(), 'd3', 0, 0, 0.7), 0.6],
        [run(next, taiko(), 'd3', 0, 0, 0.7), 0.45, 0.56],
        [ease(run(next, drone(0.2, 0.6), 'd3+a3', 0, 0.9, 1.5), 0.1, 0.5), 0.5],
      ],
    },
  },

  // two taps too many
  caveIn: {
    rise: {
      length: 0.7, room: 0.35,
      make: (next) => [
        [series(0.7, [0, 0.19], () => clang(1480, [[1, 0.8, 0.16], [1.52, 0.6, 0.1], [2.4, 0.4, 0.06]], 0.2)), 0.6, 0, 0.3],
        [creak(next, 0.4, path([0, 12], [0.4, 70]), path([0, 420], [0.4, 230]), 0.08), 1, 0.28],
        [rubble(next, 0.6, 18, { low: 500, high: 2000, bias: 0.6 }), 0.6, 0.1, -0.4],
      ],
    },
    strike: {
      length: 1.75, gain: 0.5, room: 0.14, hall: 1.5, dark: 0.6,
      make: (next) => [
        ...BEATS.caveIn.blows.map((at, i) => [layers(0.6,
          [boom(next, 0.26 + i * 0.14, { from: 170 - i * 26, to: 60 - i * 10, grit: 3.6, dirt: 1.4, tone: 1500 }), 1],
          [rubble(next, 0.22, 16, { low: 200, high: 1300, bias: 1.4 }), 1.3, 0.02]), 0.8 + i * 0.25, at, [-0.8, 0.8, 0][i]] as const),
        [series(0.3, [0.1], () => layers(0.12, [run(next, wood(), 'g3', 0, 0, 0.12), 1], [hiss(next, 'band', 1700, 0.03, { attack: 0.001 }), 1.6])), 1, 0.12],
        [ease(hiss(next, 'low', path([0, 900], [0.5, 260]), 0.5, { hold: 0.4 }), 0.01, 0.3), 1.2, 0.52],
        // a trickle, and one last pebble
        [rubble(next, 0.6, 26, { low: 900, high: 3200, bias: 0.7 }), 0.55, 0.9, across(0.6, -0.5, 0.6)],
        [clicks(next, 0.3, [0, 0.13, 0.19], 1100), 0.5, 1.42, 0.6],
      ],
    },
  },

  // a phrase walks up to the glass, and its image walks back
  hallOfMirrors: {
    rise: {
      length: 0.75, gain: -3, room: 0.45, hall: 1.8,
      make: (next) => [
        [grow(run(next, glass(0.35), 'a5', 0, 0.6, 0.75), 1), 1, 0, across(0.75, -0.9, 0)],
        [grow(run(next, glass(0.35), 'a5+e6', 0, 0.6, 0.75), 1.4), 0.7, 0.04, across(0.7, 0.9, 0)],
      ],
    },
    strike: {
      length: 1.8, gain: -2, room: 0.35, hall: 1.6, dark: 0.15,
      make: (next) => {
        const phrase = tune(next, handBell(0.45), 'd5 a5 g5 d6 e6 a6', [0, 0.1, 0.2, 0.3, 0.4, 0.5], 0, 0.62)
        return [
          [phrase, 1, 0, across(0.6, -0.95, 0)],
          [shing(next, 1760, 0.5), 0.5, 0.58],
          [run(next, glass(0.02), 'd4+a4+d5', 0, 0.35, 1), 0.7, 0.58],
          [reversed(phrase), 1, 0.68, across(0.6, 0, 0.95)],
          [reversed(run(next, handBell(0.4), 'd5', 0, 0, 0.3)), 0.7, 1.24, 0.95],
        ]
      },
    },
  },

  // it rolls, and the slates go like ninepins
  rockslide: {
    rise: {
      length: 0.7, room: 0.12,
      make: (next) => [
        [series(0.7, [0, 0.21, 0.34], (i) => tile(next, 900 + i * 160), (i) => 0.6 + i * 0.2), 1, 0, -0.9],
        [grow(gainCurve(layers(0.7, [hiss(next, 'low', path([0, 300], [0.7, 800]), 0.7, { hold: 0.7 }), 1.6], [creak(next, 0.7, path([0, 20], [0.7, 60]), 240, 0.08), 0.7]), (t) => 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * (5 * t + 9 * t * t)))), 1.6), 1.4, 0, across(0.7, -1, -0.8)],
      ],
    },
    strike: {
      length: 1.75, room: 0.16, hall: 1,
      make: (next) => [
        [ease(gainCurve(layers(0.55, [hiss(next, 'low', 460, 0.55, { hold: 0.55 }), 2], [osc(seconds(0.55), 'triangle', 74, 1), 1.2], [creak(next, 0.55, () => 46, 260, 0.08), 0.5]), (t) => 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * (9 * t + 7 * t * t)))), 0.02, 0.03), 1.1, 0, across(0.5, -0.9, 0.3)],
        ...BEATS.rockslide.blows.map((at, i) => [boom(next, 0.4, { from: 210 - i * 20, to: 72 - i * 8, tone: 1700 }), 1 - i * 0.12, at, 0.2 + i * 0.3] as const),
        [series(0.7, Array.from({ length: 24 }, () => next() ** 1.7 * 0.55), () => tile(next, 640 + next() * 1100), () => 0.4 + next() * 0.6), 1, 0.5, 0.2],
        [series(0.7, Array.from({ length: 24 }, () => next() ** 1.7 * 0.55), () => tile(next, 700 + next() * 1300), () => 0.4 + next() * 0.6), 0.9, 0.53, 0.8],
        [series(0.7, pace(13, 0.1, 0.84), () => tile(next, 880), (i) => 0.9 * 0.9 ** i), 0.7, 1.02, 0.6],
        [swish(next, 0.4, 700, 300, 0.4), 0.3, 0.6],
      ],
    },
  },
} satisfies Record<string, Ultimate>

export const lastBell: Ultimate = {
  // a rope takes the weight, the bell swings out and back
  rise: {
    length: 0.85, room: 0.3,
    make: (next) => [
      [creak(next, 0.8, path([0, 9], [0.4, 26], [0.8, 12]), path([0, 260], [0.4, 330], [0.8, 240]), 0.09), 0.9, 0, 0.5],
      [swish(next, 0.4, 240, 420, 0.55, 1), 0.9, 0, across(0.4, 0.4, -0.7)],
      [swish(next, 0.46, 300, 640, 0.9, 1), 1.4, 0.39, across(0.45, -0.7, 0)],
    ],
  },
  strike: {
    length: 1.8, gain: 0.5, room: 0.12, hall: 3.4, dark: 0.3,
    make: (next) => [
      [run(next, towerBell(2.6), 'd3', 0, 0, 1.8), 1.3],
      // two halves of a cracked rim beat against each other
      [clang(146.8, [[1, 1, 2], [1.008, 1, 2], [2.39, 0.8, 1.4], [2.403, 0.8, 1.4], [4.02, 0.6, 1], [5.93, 0.5, 0.7], [8.2, 0.35, 0.4], [10.9, 0.25, 0.25]], 1.8), 1.2],
      [hiss(next, 'band', 1500, 0.03, { attack: 0.0008 }), 1],
    ],
  },
}
