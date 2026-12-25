import { drive, envelope, filter, gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { taiko } from '../../engine/drums.ts'
import { celesta, glass, lead, marimba, pulse } from '../../engine/instruments.ts'
import { clang, hiss, layers, path, run, scatter, swell, sweep, thud } from '../kit.ts'
import { arc, boom, buzz, clicks, creak, ease, grow, hum, pace, plop, rubble, series, sizzle, swish, thunder, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** A rocket on its way, a little drunk. */
const rocket = (next: Random, length: number, from: number, to: number) =>
  layers(length,
    [ease(osc(seconds(length), 'sine', to, 1, 0, (t) => path([0, from / to], [length, 1])(t) * (1 + 0.025 * Math.sin(TAU * 19 * t))), 0.03, 0.03), 0.8],
    [ease(hiss(next, 'band', path([0, from * 1.5], [length, to * 1.6]), length, { hold: length, q: 1.4 }), 0.03, 0.03), 0.9])

export const spark = {
  // four flashes. The sound is still on its way
  beforeTheThunder: {
    rise: {
      length: 0.6, room: 0.05,
      make: (next) => [
        [grow(ease(scatter(next, 60, 0.52, 3000, 8000, 0.012), 0.01, 0.02), 1), 1],
        [grow(ease(hum(0.52, path([0, 100], [0.52, 118]), 0.7), 0.05, 0.01), 1.6), 0.5],
        [series(0.5, [0, 0.07, 0.3, 0.37], () => thud(170, 100, 0.06)), 0.6],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.12, hall: 1.8,
      make: (next) => [
        ...BEATS.beforeTheThunder.blows.map((at, i) => [layers(0.16,
          [hiss(next, 'high', 2400, 0.05, { attack: 0.0008 }), 1.6],
          [arc(next, 0.13, { low: 0.8, high: 3.2 }), 0.7],
          [run(next, pulse(5200), ['a5', 'c6', 'eb6', 'a6'][i]!, 0, 0.04, 0.14), 0.7],
          [thud(320, 130, 0.06), 0.8]), 0.95, at, [-0.9, 0.9, -0.3, 0.4][i]] as const),
        [thunder(next, 1.15, { crack: 0.35, deep: 70 }), 1.5, 0.64, across(1.1, -0.5, 0.5)],
        [boom(next, 1, { from: 88, to: 34, dirt: 0.4, tone: 500 }), 1.1, 0.66],
      ],
    },
  },

  // the fuse is short, and everything is on it
  burnItAll: {
    rise: {
      length: 0.8, room: 0.05,
      make: (next) => [
        [grow(gainCurve(hiss(next, 'band', path([0, 2000], [0.8, 7000]), 0.8, { hold: 0.8, q: 1.4 }), (t) => 0.6 + 0.4 * Math.sin(TAU * 31 * t)), 0.8), 1.2, 0, across(0.8, -0.9, 0)],
        [clicks(next, 0.8, pace(9, 0.17, 0.8), 1900), 0.8],
        [grow(tune(next, pulse(2600), 'd4 eb4 e4 f4', [0, 0.2, 0.4, 0.6], 0.12, 0.8), 0.8), 0.4],
      ],
    },
    strike: {
      length: 1.8, gain: 1.2, room: 0.25, hall: 1.6, dark: 0.6,
      make: (next) => [
        [drive(filter(hiss(next, 'low', path([0, 9000], [0.15, 3200], [1.3, 180]), 1.4, { attack: 0.001 }), 'low', path([0, 9000], [1.4, 400])), 8), 1],
        [boom(next, 1.5, { from: 190, to: 30, grit: 6, dirt: 1 }), 1.4],
        [boom(next, 0.9, { from: 120, to: 41, grit: 5, dirt: 1.2 }), 0.9, 0.09],
        [drive(envelope(osc(osc(seconds(0.7), 'saw', 73.4, 1), 'saw', 103.8, 0.9), 0.25, { attack: 0.002, release: 0.4 }), 5), 0.4],
        // ears still ringing
        [ease(osc(seconds(1.5), 'sine', 2960, 1), 0.4, 1), 0.07, 0.25],
        [rubble(next, 1, 22, { low: 700, high: 2600, bias: 0.8 }), 0.4, 0.7, across(1, -0.8, 0.8)],
      ],
    },
  },

  // one bulb, one bee, and then the family
  swarmSeason: {
    rise: {
      length: 0.75, gain: -1, room: 0.08,
      make: (next) => [
        [run(next, glass(0.01), 'd6', 0, 0.05, 0.4), 0.4],
        [ease(buzz(next, 0.5, path([0, 260], [0.2, 330], [0.5, 290]), 1), 0.05, 0.05), 0.6, 0.02, across(0.5, -1, 0.6)],
        [grow(buzz(next, 0.6, path([0, 190], [0.6, 300]), 6), 1.8), 1.5, 0.15],
      ],
    },
    strike: {
      length: 1.8, gain: -1.5, room: 0.12, hall: 0.9,
      make: (next) => [
        [ease(buzz(next, 1.7, path([0, 300], [0.3, 294], [1.7, 290]), 7), 0.03, 0.5), 1.2, 0, (t) => Math.sin(TAU * 0.9 * t)],
        [ease(buzz(next, 1.7, path([0, 450], [0.3, 440], [1.2, 440], [1.7, 500]), 6), 0.03, 0.5), 0.9, 0, (t) => -Math.sin(TAU * 0.7 * t)],
        [tune(next, lead(3400), 'd5 e5 eb5 e5 g5 f#5 a5 g#5 a5 b5 d6', [0, 0.07, 0.14, 0.21, 0.3, 0.37, 0.46, 0.53, 0.6, 0.69, 0.78], 0.05, 1.3), 0.42],
        [tune(next, marimba(0.6), 'd3 a3 d4 a3 d3 a3 d4', [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9], 0, 1.6), 0.7],
        [tune(next, celesta(0.8), 'f#5 a5 d6', [0.92, 1.02, 1.12], 0, 1.8), 0.5],
        [series(1.4, [0.3, 0.6, 1.25], () => sweep('saw', 1700, 500, 0.06), () => 1), 0.18, 0, 0.6],
      ],
    },
  },

  // coil after coil comes up to charge, and all of it lets go
  groundZero: {
    rise: {
      length: 0.85, room: 0.1,
      make: (next) => [
        [grow(hum(0.85, (t) => [55, 73.4, 98, 130.8, 174.6, 233][Math.min(5, Math.floor(t / 0.142))]!, 0.7), 0.5), 0.9],
        [grow(osc(seconds(0.85), 'sine', 5200, 1, 0, path([0, 0.08], [0.85, 1])), 1.4), 0.22],
        [grow(arc(next, 0.85, { rate: 19 }).reverse(), 1), 0.35],
        [clicks(next, 0.85, [0, 0.142, 0.284, 0.426, 0.568, 0.71], 700), 0.6],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.1, hall: 0.9,
      make: (next) => [
        [filter(drive(ease(osc(osc(seconds(0.5), 'saw', 170, 1, 0, path([0, 1.6], [0.5, 0.24])), 'square', 171, 0.6, 0, path([0, 1.6], [0.5, 0.24])), 0.002, 0.06), 5), 'low', path([0, 5200], [0.5, 700])), 1.2],
        [boom(next, 0.45, { from: 190, to: 40 }), 1.2],
        ...[-0.8, 0.8, 0].map((side, i) => [arc(next, 0.4 + i * 0.05, { rate: 31 + i * 9 }), 0.4, i * 0.05, side] as const),
        // the magnet wakes and pulls
        [grow(gainCurve(ease(hum(0.72, path([0, 55], [0.72, 392]), 0.8), 0.02, 0.01), (t) => 0.25 + 0.75 * Math.max(0, Math.sin(TAU * (6 * t + 9 * t * t))) ** 0.6), 1), 1.1, 0.68],
        [grow(ease(osc(seconds(0.72), 'sine', 3136, 1, 0, path([0, 0.12], [0.72, 1])), 0.02, 0.01), 1.6), 0.3, 0.68],
        [layers(0.35, [clang(392, [[1, 0.9, 0.22], [1.52, 0.8, 0.18], [2.71, 0.6, 0.12], [4.4, 0.4, 0.06]], 0.3), 1.2], [thud(170, 80, 0.12), 1]), 1, 1.4],
      ],
    },
  },

  // up, open, and the glitter comes down. And then one more
  lastOneTruly: {
    rise: {
      length: 0.8, room: 0.1,
      make: (next) => [
        [swell(hiss(next, 'high', 2600, 0.2, { hold: 0.2 }), 0.06), 1],
        [grow(rocket(next, 0.66, 480, 2700), 0.5), 1, 0.13, across(0.66, -0.3, 0.2)],
      ],
    },
    strike: {
      length: 1.8, room: 0.25, hall: 1.9,
      make: (next) => [
        [boom(next, 0.6, { from: 240, to: 62, grit: 3, dirt: 1.4, tone: 3000 }), 1.2],
        [run(next, taiko(), 'd3', 0, 0, 0.6), 0.35, 0.3, 0.8],
        [ease(gainCurve(layers(1.15, [scatter(next, 170, 1.15, 2600, 7600, 0.022), 1], [scatter(next, 90, 1.15, 1500, 4200, 0.03), 0.8]), (t) => 1.2 - t * 0.8), 0.05, 0.3), 0.75, 0.06, across(1.1, -0.6, 0.6)],
        [tune(next, celesta(0.9), 'a6 f#6 d6 b5 a5 f#5 d5', [0.05, 0.14, 0.24, 0.35, 0.47, 0.6, 0.74], 0, 1.4, (i) => 1 - i * 0.09), 0.6],
        [sizzle(next, 0.9, 5200), 0.3, 0.1],
        [rocket(next, 0.2, 900, 2300), 0.3, 1.18, 0.5],
        [layers(0.14, [plop(1500, 0.08), 0.8], [thud(260, 130, 0.08), 0.8], [hiss(next, 'high', 3000, 0.04), 0.7]), 0.6, 1.42, 0.55],
        [creak(next, 0.2, () => 60, 1900, 0.02), 0.14, 1.46, 0.55],
        [swish(next, 0.3, 1200, 500), 0.2],
      ],
    },
  },
} satisfies Record<string, Ultimate>
