import { drive, gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { frog, shaker } from '../../engine/drums.ts'
import { brass, harpsichord, marimba, musicBox, organ, pad, reed } from '../../engine/instruments.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, swell, thud } from '../kit.ts'
import { boom, clicks, creak, cry, ease, grow, gulp, pace, plop, rain, series, sizzle, squelch, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

const crunch = (next: Random, tone: number) =>
  gainCurve(hiss(next, 'band', path([0, tone * 1.5], [0.12, tone * 0.7]), 0.13, { q: 1 }), (t) => 0.35 + 0.65 * Math.sin(TAU * 52 * t) ** 2)

const cork = (next: Random) =>
  layers(0.2, [plop(820, 0.12), 1.2], [thud(520, 200, 0.05), 1], [hiss(next, 'band', 1900, 0.03, { attack: 0.0008 }), 1.4])

export const venom = {
  // a rattle, two notes, and then you had your chance
  lastWarning: {
    rise: {
      length: 0.75, room: 0.08,
      make: (next) => [
        [grow(series(0.75, pace(27, 0.038, 0.975), () => run(next, shaker(), 'c5', 0, 0, 0.06)), 0.8), 1.1, 0, across(0.75, -0.6, 0.3)],
        [tune(next, reed(0.02), 'd3+d4 eb3+eb4', [0.05, 0.42], 0.26, 0.75), 0.75],
      ],
    },
    strike: {
      length: 1.65, room: 0.2, hall: 1.2,
      make: (next) => [
        [tune(next, brass(3000), 'd3+ab3+d4 d3+ab3+d4 c#3+g3+eb4+a4', [0, 0.15, 0.36], 0.07, 0.6), 0.75],
        [tune(next, brass(2200), 'c#3+g3+eb4+a4', [0.36], 0.45, 0.8), 0.55],
        [boom(next, 0.6, { from: 210, to: 50, grit: 3.4, tone: 1900 }), 1.3, BEATS.lastWarning.blows[0]],
        [squelch(next, 0.35, 2200, 300), 1.1, BEATS.lastWarning.blows[0], -0.3],
        [sizzle(next, 1.1, 2600), 0.75, 0.42, across(1, -0.5, 0.5)],
        [ease(osc(seconds(1), 'triangle', 660, 1, 0, (t) => (1 - 0.55 * t) * (1 + 0.05 * Math.sin(TAU * 8 * t))), 0.05, 0.5), 0.28, 0.5],
        [bubbles(next, 8, 0.9, 240, 700), 0.4, 0.6],
      ],
    },
  },

  // thousands of small builders, and then the organ is finished
  coralCathedral: {
    rise: {
      length: 0.8, room: 0.35, hall: 2,
      make: (next) => [
        [grow(rain(next, 0.8, 240, { low: 1700, high: 3900, share: (t) => 0.1 + t }), 0.6), 0.9],
        [grow(tune(next, organ(1800), 'd2+d3', [0], 0.7, 0.8), 1.4), 0.8],
        [swell(hiss(next, 'band', 700, 0.8, { hold: 0.8 }), 0.7, 1.4), 0.5],
      ],
    },
    strike: {
      length: 1.8, gain: 0.3, room: 0.3, hall: 2.8, dark: 0.25,
      make: (next) => [
        // built from the spire down to the ground
        ...['a5', 'f#5', 'd5', 'a4', 'f#4', 'd4'].map((note, i) => [layers(0.8,
          [run(next, organ(6400), note, 0, 0.62 - i * 0.1, 0.8), 1],
          [clicks(next, 0.1, [0, 0.04], 1500 - i * 120), 1]), 0.5, i * 0.1, i % 2 ? 0.7 : -0.7] as const),
        [tune(next, organ(5600), 'd2+d3+a3+d4+f#4+a4+d5+f#5', [0.6], 0.62, 1.2), 0.5],
        [run(next, organ(900), 'd1+d2', 0, 0.6, 1.1), 0.5, 0.6],
        [layers(0.3, [thud(150, 58, 0.26), 1.3], [hiss(next, 'band', 900, 0.05), 1]), 1, BEATS.coralCathedral.blows[0]],
        [rain(next, 0.8, 90, { low: 1700, high: 3900, share: (t) => 1 - t }), 0.6, 0.9],
      ],
    },
  },

  // shake well, pull the cork, down in one, and shudder
  strongMedicine: {
    rise: {
      length: 0.7, room: 0.08,
      make: (next) => [
        ...[0, 0.12, 0.24, 0.36].map((at, i) => [layers(0.16, [swell(hiss(next, 'band', i % 2 ? 1300 : 900, 0.13, { hold: 0.13 }), 0.04), 1.2], [bubbles(next, 3, 0.16, 600, 1100), 0.7]), 0.8, at, i % 2 ? 0.4 : -0.4] as const),
        [grow(creak(next, 0.2, path([0, 60], [0.2, 150]), path([0, 900], [0.2, 1700]), 0.02), 0.6), 0.9, 0.5],
      ],
    },
    strike: {
      length: 1.75, gain: -1, room: 0.14, hall: 0.9,
      make: (next) => [
        [cork(next), 1.4],
        ...[0.15, 0.28, 0.4, 0.51, 0.61].map((at, i) => [layers(0.18, [plop(330 + i * 36, 0.16), 1.2], [gulp(next, 0.13, 330, 170), 0.6]), 1.1, at, 0.1] as const),
        [clang(2637, [[1, 0.8, 0.3], [1.5, 0.4, 0.2]], 0.35), 0.35, 0.75, 0.4],
        [tune(next, marimba(0.9), 'bb4 d5 f#5 bb5 a5 d6', [0.75, 0.83, 0.91, 0.99, 1.13, 1.13], 0, 1.7), 0.9],
        [sizzle(next, 0.9, 4600), 0.5, 0.75, -0.4],
        [ease(gainCurve(cry(next, 0.42, path([0, 210], [0.42, 150]), path([0, 600], [0.42, 1100]), { breath: 0.4 }), (t) => 0.5 + 0.5 * Math.sin(TAU * 25 * t)), 0.03, 0.12), 0.5, 1.2, 0.3],
        [bubbles(next, 6, 0.6, 900, 2100), 0.25, 0.8],
      ],
    },
  },

  // jaws, teeth, throat, stomach
  swallowWhole: {
    rise: {
      length: 0.7, room: 0.1,
      make: (next) => [
        [series(0.7, [0, 0.3], (i) => ease(cry(next, 0.24 + i * 0.14, path([0, 62], [0.12, 104 + i * 30], [0.38, 58]), path([0, 260], [0.12, 680 + i * 300], [0.38, 220]), { rough: 0.8, rate: 17 }), 0.03, 0.08)), 1.3],
        // it smacks its lips
        [series(0.7, [0.24, 0.62], () => layers(0.07, [squelch(next, 0.06, 2600, 900), 1], [plop(700, 0.05), 0.8])), 1.1],
      ],
    },
    strike: {
      length: 1.75, gain: 0.3, room: 0.12, hall: 0.9,
      make: (next) => [
        [layers(0.4, [boom(next, 0.35, { from: 250, to: 74, grit: 3.5, tone: 2300 }), 1], [crunch(next, 1300), 1.6]), 1, 0, -0.2],
        [layers(0.4, [boom(next, 0.35, { from: 190, to: 58, grit: 3.5, tone: 1700 }), 1.1], [crunch(next, 950), 1.6]), 1, BEATS.swallowWhole.blows[1], 0.2],
        ...[0.32, 0.46, 0.59].map((at, i) => [layers(0.16, [crunch(next, 1100 - i * 220), 1.3], [thud(170, 90, 0.08), 0.8], [squelch(next, 0.1, 900, 400), 0.5]), 0.8 - i * 0.08, at, i % 2 ? 0.4 : -0.4] as const),
        [gulp(next, 0.4, 360, 52), 1.5, 0.76],
        [ease(drive(cry(next, 0.42, path([0, 74], [0.1, 104], [0.42, 60]), path([0, 330], [0.15, 760], [0.42, 380]), { rough: 0.9, rate: 21, breath: 0.2 }), 4), 0.02, 0.1), 0.65, 1.18],
        [run(next, frog(3), 'a4', 0, 0, 0.3), 0.4, 1.42, 0.7],
      ],
    },
  },

  // the clock runs back until the thread is whole
  unpickTheDay: {
    rise: {
      length: 0.75, gain: -2, room: 0.2,
      make: (next) => [
        [clicks(next, 0.75, [0, 0.125, 0.25, 0.375, 0.5, 0.625], 1700), 0.7],
        [tune(next, harpsichord(), 'd5 f#5 a5 d6 a5 f#5', [0, 0.125, 0.25, 0.375, 0.5, 0.625], 0.06, 0.75), 0.8],
      ],
    },
    strike: {
      length: 1.8, gain: -2, room: 0.28, hall: 1.4,
      make: (next) => {
        const times = pace(12, 0.13, 0.9)
        const day = layers(0.98,
          [tune(next, harp(), 'd4 f#4 a4 d5 f#5 a5 b5 a5 f#5 e5 d5 a4', times, 0.2, 0.98), 1],
          [clicks(next, 0.98, times, 1700), 0.5],
          [run(next, musicBox(), 'a5', 0, 0.2, 0.6), 0.5, 0.05])
        return [
          [reversed(day), 1.1, 0, across(0.95, 0.9, -0.7)],
          [grow(gainCurve(hiss(next, 'band', path([0, 600], [0.95, 3400]), 0.95, { hold: 0.95, q: 3 }), (t) => 0.5 + 0.5 * Math.sin(TAU * (9 + 16 * t) * t)), 0.8), 0.8],
          [tune(next, musicBox(), 'd4+a4+d5+f#5', [0], 0.4, 0.85), 1, 0.95],
          [ease(tune(next, pad(1200, 0.05), 'd3+a3+f#4', [0], 0.3, 0.85), 0.03, 0.4), 0.45, 0.95],
          [clicks(next, 0.7, [0, 0.25, 0.5], 1700), 0.5, 1.07],
        ]
      },
    },
  },
} satisfies Record<string, Ultimate>
