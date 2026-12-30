import { drive, envelope, filter, gainCurve, osc, seconds, TAU } from '../../engine/dsp.ts'
import { crash, frog, kick, shaker, snare, wood } from '../../engine/drums.ts'
import { bass, bowed, brass, celesta, choir, flute, marimba, pad, pluck, reed, slate, tremolo } from '../../engine/instruments.ts'
import { bubbles, clang, harp, hiss, layers, path, run, scatter, sweep, swell, thud } from '../kit.ts'
import { applause, boom, clicks, creak, cry, ease, gale, gulp, grow, pace, plop, rain, series, squelch, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

const leaves = (length: number, next: () => number, tone = 3600) =>
  gainCurve(hiss(next, 'band', tone, length, { hold: length, q: 0.9 }), (t) => Math.abs(Math.sin(TAU * (6 * t + 2 * t * t))) ** 3 * Math.sin((Math.PI * t) / length))

const tweet = (from: number, to: number, length = 0.09) =>
  ease(osc(seconds(length), 'sine', to, 1, 0, path([0, from / to], [length * 0.5, 1.12], [length, 1])), 0.01, 0.03)

/** One small burst of dry powder. */
const puff = (next: () => number, tone: number) => swell(hiss(next, 'band', path([0, tone * 1.6], [0.16, tone * 0.6]), 0.16, { hold: 0.16 }), 0.025, 1, 1.5)

export const bloom = {
  // buds one by one, then every petal at once
  fullBloom: {
    rise: {
      length: 0.8, gain: -2, room: 0.25,
      make: (next) => [
        [tune(next, pluck({ bright: 0.35, fade: 0.5, release: 0.12 }), 'd4 e4 f#4 a4 b4 d5 e5', pace(7, 0.17, 0.84), 0.05, 0.8, (i) => 0.6 + i * 0.08), 1],
        [creak(next, 0.75, path([0, 9], [0.75, 34]), path([0, 420], [0.75, 980]), 0.04), 0.3],
        [grow(leaves(0.8, next), 1), 0.5],
      ],
    },
    strike: {
      length: 1.8, gain: -2, room: 0.38, hall: 1.8,
      make: (next) => [
        [run(next, harp(), 'd3 a3 d4 f#4 a4 b4 d5 f#5 a5 b5 d6', 0.034, 0.7, 1.4), 1],
        [tune(next, flute(0.1), 'a5 b5 f#5', [0.36, 0.72, 0.9], 0.3, 1.7, (i) => (i === 2 ? 1.1 : 0.9)), 0.55],
        [ease(tune(next, choir('ah', 0.2), 'd4+f#4+b4', [0], 0.65, 1.35), 0.15, 0.4), 0.7, 0.34],
        [ease(tune(next, pad(1300, 0.12), 'd3+a3+f#4', [0], 0.7, 1.4), 0.1, 0.5), 0.5, 0.34],
        [leaves(1.2, next), 0.5, 0.3, across(1.2, -0.8, 0.8)],
        [series(0.5, [0, 0.11, 0.3], (i) => tweet(2600 + i * 200, 3300)), 0.13, 1.05, 0.7],
      ],
    },
  },

  // something grows towards you. Then the lock falls shut
  roseCage: {
    rise: {
      length: 0.7, room: 0.12,
      make: (next) => [
        [grow(creak(next, 0.7, path([0, 14], [0.7, 85]), path([0, 170], [0.7, 640]), 0.05), 1), 1.2, 0, across(0.7, -0.8, 0)],
        [grow(creak(next, 0.7, path([0, 19], [0.7, 70]), path([0, 210], [0.7, 520]), 0.05), 1), 1, 0, across(0.7, 0.8, 0)],
        [grow(tune(next, bowed(1500), 'd3+eb3', [0], 0.6, 0.7), 2), 0.6],
      ],
    },
    strike: {
      length: 1.55, room: 0.15, hall: 0.9,
      make: (next) => [
        ...[0, 0.11, 0.22, 0.32, 0.41].map((at, i) => [layers(0.3,
          [drive(sweep('saw', 190 + i * 40, 1500 + i * 180, 0.075, 0.002), 2), 0.7],
          [run(next, bowed(3400), ['d4+eb4', 'f4+gb4', 'a4+bb4', 'c5+db5', 'eb5+e5'][i]!, 0, 0.05, 0.25), 0.8, 0.045],
          [thud(230, 95, 0.12), 0.7]), 1, at, [-0.8, 0.8, -0.4, 0.4, 0][i]] as const),
        [clicks(next, 0.2, [0, 0.045, 0.09], 780), 0.9, 0.56],
        [layers(0.5, [thud(140, 55, 0.35), 1.2], [clang(196, [[1, 1, 0.3], [2.6, 0.8, 0.16], [4.3, 0.5, 0.08]], 0.4), 0.8]), 1, 0.7],
        [ease(tune(next, tremolo(15, 1300), 'd3+ab3', [0], 0.5, 0.8), 0.02, 0.4), 0.5, 0.72],
        [leaves(0.6, next, 2500), 0.4, 0.8],
      ],
    },
  },

  // caps swell, burst like corks, and it rains spores
  mushroomWeather: {
    rise: {
      length: 0.75, room: 0.15,
      make: (next) => [
        [series(0.75, pace(7, 0.18, 0.76), (i) => puff(next, 700 + i * 210), (i) => 0.5 + i * 0.1), 1.3, 0, (t) => Math.sin(t * 14) * 0.6],
        [grow(osc(seconds(0.75), 'triangle', 220, 1, 0, (t) => 1 + 0.9 * t + 0.07 * Math.sin(TAU * 7 * t)), 1.2), 0.5],
      ],
    },
    strike: {
      length: 1.75, room: 0.22, hall: 1,
      make: (next) => [
        ...pace(12, 0.085, 0.92).map((at, i) => [layers(0.14, [plop(340 * 1.12 ** i, 0.1), 1.1], [hiss(next, 'band', 1200 + i * 130, 0.02), 0.9]), 0.9, at, Math.sin(i * 2.4) * 0.8] as const),
        [squelch(next, 0.4, 1500, 260), 1, 0.62],
        [boom(next, 0.6, { from: 160, to: 58, dirt: 1.4, tone: 1900 }), 0.95, 0.62],
        [tune(next, reed(0.02), 'c4 e4 f#4 g#4 bb4 g#4 f#4 bb3', [0.62, 0.71, 0.8, 0.9, 1, 1.1, 1.2, 1.32], 0.07, 1.6, (i) => 1 - i * 0.07), 0.5],
        [rain(next, 1.05, 150, { low: 900, high: 3400, share: (t) => 1 - t }), 0.5, 0.66],
        [puff(next, 900), 0.6, 1.3, 0.5],
      ],
    },
  },

  // the wood turns over in its sleep, three times
  groveRemembers: {
    rise: {
      length: 0.85, room: 0.4, hall: 1.6,
      make: (next) => [
        [creak(next, 0.8, path([0, 7], [0.8, 17]), path([0, 118], [0.5, 150], [0.8, 96]), 0.17), 1.2],
        [series(0.85, [0.18, 0.5], (i) => ease(osc(seconds(0.24), 'sine', 349, 1, 0, path([0, 0.95], [0.08, 1], [0.24, 0.94 - i * 0.03])), 0.04, 0.09)), 0.4, 0, 0.5],
        [grow(tune(next, choir('oo', 0.4), 'd3', [0], 0.6, 0.85), 1.4), 0.6],
      ],
    },
    strike: {
      length: 1.8, room: 0.15, hall: 1.4, dark: 0.5,
      make: (next) => [
        ...BEATS.groveRemembers.blows.map((at, i) => [layers(0.34,
          [run(next, wood(), ['d3', 'f3', 'a2'][i]!, 0, 0, 0.2), 1.6],
          [run(next, marimba(1.1), ['d3+d4', 'f3+c4', 'a2+a3'][i]!, 0, 0, 0.3), 1.1],
          [thud(170, 62, 0.18), 1.2]), 0.8 + i * 0.15, at, [-0.7, 0.7, 0][i]] as const),
        ...BEATS.groveRemembers.blows.slice(0, 2).map((at, i) => [creak(next, 0.2, path([0, 26], [0.2, 70]), path([0, 300 + i * 90], [0.2, 520 + i * 150]), 0.08), 0.8, at + 0.15, [-0.7, 0.7][i]] as const),
        // the oldest one leans over and looks
        [ease(creak(next, 0.85, path([0, 58], [0.85, 7]), path([0, 640], [0.85, 130]), 0.14), 0.02, 0.15), 1.7, 0.86],
        [series(0.7, [0, 0.24], (i) => ease(osc(seconds(0.26), 'sine', 440, 1, 0, path([0, 0.92], [0.08, 1], [0.26, 0.9 - i * 0.04])), 0.04, 0.1)), 0.55, 1, 0.5],
        [leaves(0.8, next, 3400), 0.6, 0.95, across(0.8, 0.8, -0.8)],
      ],
    },
  },

  // the band comes round the corner
  grandParade: {
    rise: {
      length: 0.7, room: 0.15,
      make: (next) => [
        [grow(series(0.7, Array.from({ length: 22 }, (_, i) => i * 0.031), () => run(next, snare(), 'c4', 0, 0, 0.12), (i) => (i % 2 ? 0.7 : 1)), 1.3), 0.8],
        [grow(applause(next, 0.7, 26), 0.6), 0.6, 0, 0.6],
        [tune(next, brass(2600), 'a4', [0.54], 0.08, 0.7), 0.4],
      ],
    },
    strike: {
      length: 1.8, room: 0.2, hall: 1.1,
      make: (next) => [
        [tune(next, brass(3300), 'd5 d5 d5 f#5 a5 f#5 a5', [0, 0.15, 0.225, 0.3, 0.6, 0.9, 1.05], 0.1, 1.6), 0.62, 0, 0.2],
        [tune(next, brass(3300), 'd4+a4 d4 d4 a4 d5 a4 d5+f#5', [0, 0.15, 0.225, 0.3, 0.6, 0.9, 1.05], 0.13, 1.6), 0.5, 0, -0.3],
        [tune(next, bass(700), 'd2 a2 d2 a2 d2', [0, 0.3, 0.6, 0.9, 1.2], 0.12, 1.5), 0.95],
        [tune(next, kick(), 'c3 c3 c3', [0, 0.6, 1.2], 0, 1.6), 0.9],
        [tune(next, snare(), 'c4 c4 c4 c4 c4', [0.3, 0.45, 0.525, 0.9, 1.05], 0, 1.5), 0.42],
        [run(next, crash(), 'c4', 0, 0, 1.7), 0.35, 0, 0.5],
        [run(next, crash(), 'c4', 0, 0, 0.6), 0.45, 1.2, -0.5],
        [drive(cry(next, 0.5, path([0, 330], [0.12, 620], [0.3, 700], [0.5, 460]), path([0, 900], [0.2, 2200], [0.5, 1200]), { rough: 0.5, rate: 31 }), 3), 0.4, 1.12, -0.6],
      ],
    },
  },

  // sleigh bells, a small tune, and a snowman who sits down
  letItSnow: {
    rise: {
      length: 0.8, gain: -3, room: 0.3,
      make: (next) => [
        [series(0.8, [0, 0.2, 0.4, 0.6], () => scatter(next, 16, 0.18, 3200, 6800, 0.07), (i) => 0.5 + i * 0.15), 0.9],
        [grow(gale(next, 0.8, path([0, 700], [0.8, 1200]), 7), 1), 0.7],
      ],
    },
    strike: {
      length: 1.8, gain: -2.5, room: 0.4, hall: 1.9, dark: 0.2,
      make: (next) => [
        [tune(next, celesta(1), 'a5 f#5 d5 g5 e5 c#5 d5', [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95], 0, 1.8), 1],
        [tune(next, celesta(1), 'd4 a4 a4+f#4', [0.05, 0.5, 0.95], 0, 1.8), 0.5],
        [series(1.5, [0.05, 0.35, 0.65, 0.95, 1.25], () => scatter(next, 14, 0.18, 3200, 6800, 0.06), (i) => 0.7 * 0.85 ** i), 0.42, 0, 0.5],
        [swell(hiss(next, 'high', 4600, 1.7, { hold: 1.7 }), 0.6, 1, 1), 0.2],
        [layers(0.5, [swell(hiss(next, 'low', path([0, 1500], [0.4, 300]), 0.4, { hold: 0.4 }), 0.05, 1, 1.6), 1.6], [thud(130, 58, 0.25), 1.1]), 0.95, 0.95],
        [layers(0.15, [plop(880, 0.12), 1], [run(next, wood(), 'd6', 0, 0, 0.1), 0.5]), 0.45, 1.3, 0.3],
        [run(next, shaker(), 'c4', 0, 0, 0.1), 0.15, 1.42],
      ],
    },
  },
} satisfies Record<string, Ultimate>

export const lowWater: Ultimate = {
  // the frogs notice first
  rise: {
    length: 0.8, room: 0.25,
    make: (next) => [
      [run(next, frog(5), 'g4', 0, 0, 0.35), 1, 0, -0.7],
      [run(next, frog(4), 'd4', 0, 0, 0.35), 0.8, 0.24, 0.7],
      [run(next, frog(2), 'bb3', 0, 0, 0.35), 0.6, 0.5, -0.2],
      [bubbles(next, 7, 0.8, 130, 330), 0.8],
      [grow(hiss(next, 'low', path([0, 500], [0.8, 180]), 0.8, { hold: 0.8 }), 1), 1.2],
    ],
  },
  strike: {
    length: 1.8, room: 0.2, hall: 1.2, dark: 0.6,
    make: (next) => [
      [squelch(next, 0.4, 900, 180), 1.1, 0.08],
      [boom(next, 0.7, { from: 110, to: 46, dirt: 0.9, tone: 600 }), 0.9, 0.08],
      [gainCurve(filter(hiss(next, 'band', path([0, 1100], [1.15, 170]), 1.2, { hold: 1.2, q: 6, attack: 0.1 }), 'band', path([0, 1100], [1.15, 170]), 3), (t) => 0.35 + 0.65 * Math.sin(TAU * (5 * t + 5.5 * t * t)) ** 2), 2.4, 0.12, (t) => Math.sin(TAU * (0.8 * t + 1.1 * t * t)) * 0.8],
      ...pace(6, 0.13, 1.16, 0.3).map((at, i) => [plop(250 - i * 26, 0.24), 0.8, at, i % 2 ? 0.4 : -0.4] as const),
      [gulp(next, 0.34, 240, 62), 1.1, 1.12],
      [tune(next, slate(0.5), 'd5 f5 ab5 d6', [0.9, 0.98, 1.06, 1.14], 0, 1.6), 0.35],
      [run(next, frog(6), 'd3', 0, 0, 0.35), 0.5, 1.45],
      [envelope(osc(seconds(1.3), 'sine', 98, 1, 0, path([0, 1], [1.3, 0.45])), 0.8, { attack: 0.1, release: 0.5 }), 0.6, 0.1],
    ],
  },
}
