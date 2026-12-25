import { drive, envelope, filter, gainCurve, osc, seconds, TAU } from '../../engine/dsp.ts'
import { taiko } from '../../engine/drums.ts'
import { anvil, brass, choir, glass, musicBox, pad } from '../../engine/instruments.ts'
import { bubbles, clang, harp, hiss, layers, path, run, swell, thud } from '../kit.ts'
import { boom, creak, cry, ease, fire, grow, hoof, pace, pour, rubble, series, sizzle, tune, wander } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** Steam finds a small hole. */
const steam = (length: number, from: number, to: number) =>
  gainCurve(osc(osc(seconds(length), 'sine', to, 1, 0, path([0, from / to], [length, 1])), 'sine', to * 1.498, 0.5, 0, path([0, from / to], [length, 1])), (t) => 0.75 + 0.25 * Math.sin(TAU * 23 * t))

const cup = (freq: number) => clang(freq, [[1, 1, 0.4], [2.7, 0.5, 0.2], [4.9, 0.25, 0.1]], 0.4, 0.001)

export const ember = {
  // head down, and through
  redHotExit: {
    rise: {
      length: 0.75, room: 0.08,
      make: (next) => [
        [series(0.75, pace(9, 0.145, 0.86), () => hoof(next, 1.5), (i) => 0.4 + i * 0.08), 1.1],
        [grow(hiss(next, 'band', path([0, 700], [0.75, 4600]), 0.75, { hold: 0.75, q: 1.6 }), 2), 1],
        [grow(drive(osc(seconds(0.75), 'saw', 110, 1, 0, path([0, 0.5], [0.75, 1.34])), 4), 1.6), 0.4],
      ],
    },
    strike: {
      length: 1.65, gain: 0.5, room: 0.2, hall: 1.3,
      make: (next) => [
        [boom(next, 0.35, { from: 230, to: 62, grit: 3.6, dirt: 1.4, tone: 2600 }), 1.2],
        [rubble(next, 0.75, 46, { low: 260, high: 1500, bias: 1.7 }), 1.2, 0.02, across(0.7, -0.3, 0.9)],
        [run(next, anvil(1.6), 'd3+a3+d4', 0, 0, 0.9), 0.9],
        [drive(envelope(osc(seconds(0.8), 'saw', 73.4, 1, 0, path([0, 1.5], [0.09, 1], [0.8, 0.94])), 0.4, { attack: 0.005, release: 0.4 }), 5), 0.5],
        [sizzle(next, 0.6, 3600), 0.5, 0.15],
        // it does not stop for a wall
        [series(1, [0, 0.11, 0.25, 0.36, 0.5, 0.61, 0.75, 0.86], () => hoof(next, 1.6), (i) => 0.84 ** i), 1.5, 0.42, across(0.9, 0.1, 1)],
      ],
    },
  },

  // the whole herd is on fire and runs from left to right
  brushfire: {
    rise: {
      length: 0.8, room: 0.2,
      make: (next) => [
        [filter(series(0.8, [0, 0.1, 0.16, 0.31, 0.41, 0.47, 0.62, 0.7, 0.74], () => hoof(next, 1.3), (i) => 0.4 + i * 0.09), 'low', path([0, 260], [0.8, 1500])), 1.8, 0, across(0.8, -1, -0.6)],
        [grow(fire(next, 0.8, { roar: 420, crackle: 60 }), 1.6), 0.8, 0, -0.6],
      ],
    },
    strike: {
      length: 1.75, room: 0.18, hall: 1.2,
      make: (next) => {
        const steps = [0, 0.1, 0.16, 0.32, 0.42, 0.48, 0.64, 0.74, 0.8, 0.96, 1.06, 1.12, 1.28]
        const passing = across(1.35, -0.95, 0.95)
        return [
          ...steps.map((at, i) => [layers(0.4, [hoof(next, 1.45), 1], [run(next, taiko(), 'd3', 0, 0, 0.35), i % 3 === 1 ? 0.8 : 0.35]), 1 - Math.abs(i - 6) * 0.08, at, passing(at)] as const),
          [swell(fire(next, 1.6, { roar: 900, crackle: 46, flicker: 9 }), 0.7, 1), 1.2, 0, passing],
          [swell(hiss(next, 'band', path([0, 480], [0.7, 1900], [1.6, 380]), 1.6, { hold: 1.6, q: 1.6 }), 0.7, 1.5), 1.5, 0, passing],
          [tune(next, brass(2700), 'd4 f4 a4 g4+d5', [...BEATS.brushfire.blows, 1.06], 0.12, 1.6), 0.62],
        ]
      },
    },
  },

  // the kettle calls, and three cups are filled
  longPour: {
    rise: {
      length: 0.85, gain: -2, room: 0.12,
      make: (next) => [
        [grow(bubbles(next, 18, 0.85, 180, 420), 0.7), 0.7],
        [grow(steam(0.8, 1250, 1870), 2.2), 0.5, 0.05],
        [grow(hiss(next, 'high', 3400, 0.85, { hold: 0.85 }), 2.4), 0.45],
      ],
    },
    strike: {
      length: 1.8, gain: -3, room: 0.25, hall: 1,
      make: (next) => [
        [steam(0.16, 1870, 900), 0.25],
        ...[0.02, 0.37, 0.72].map((at, i) => [pour(next, 0.31, 420 + i * 60, 1250 + i * 190), 1.1, at, i * 0.6 - 0.6] as const),
        ...BEATS.longPour.blows.map((at, i) => [cup([1760, 2349, 2960][i]!), 0.5, at, i * 0.6 - 0.6] as const),
        [tune(next, harp(), 'd3+a3 g3+d4 d3+f#4+a4+d5', BEATS.longPour.blows, 0.5, 1.6), 0.7],
        [ease(tune(next, pad(900, 0.35), 'd3+a3+f#4', [0], 1.1, 1.5), 0.3, 0.4), 0.42, 0.3],
        [ease(hiss(next, 'band', 1400, 0.5, { attack: 0.2, hold: 0.1 }), 0.2, 0.2), 0.16, 1.15],
      ],
    },
  },

  // bolt, latch, and then the heat comes out
  openTheKiln: {
    rise: {
      length: 0.75, room: 0.3,
      make: (next) => [
        [grow(filter(fire(next, 0.75, { roar: 300, crackle: 0 }), 'low', 230), 0.8), 1.7],
        [series(0.75, [0.02, 0.24, 0.56], (i) => clang([310, 260, 415][i]!, [[1, 0.8, 0.16], [1.52, 0.7, 0.13], [2.7, 0.5, 0.08], [4.2, 0.3, 0.04]], 0.2), (i) => [0.7, 0.8, 1][i]!), 0.9],
        [series(0.75, [0.05, 0.27, 0.58], () => thud(150, 74, 0.13)), 0.7],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.25, hall: 1.5,
      make: (next) => [
        [creak(next, 0.36, path([0, 40], [0.3, 18]), path([0, 240], [0.3, 150]), 0.1), 1],
        [filter(fire(next, 1.55, { roar: 1700, crackle: 30, flicker: 7 }), 'low', path([0, 160], [0.18, 5200], [1.5, 420])), 1.6, 0.16],
        [boom(next, 1.1, { from: 95, to: 38, dirt: 0.5 }), 0.9, 0.22],
        [ease(tune(next, brass(1700), 'd3+a3+e4', [0], 0.75, 1.1), 0.12, 0.3), 0.85, 0.22],
        [tune(next, anvil(1.3), 'a4 d5 a4', [0.62, 0.86, 1.1], 0, 1.7, (i) => 0.9 * 0.75 ** i), 0.42],
      ],
    },
  },

  // three candles, a snuffer, and something in the dark
  lightsOut: {
    rise: {
      length: 0.8, gain: -3, room: 0.35,
      make: (next) => [
        [tune(next, musicBox(), 'a5 f5 d5', [0, 0.24, 0.5], 0.2, 0.8), 0.8],
        [gainCurve(hiss(next, 'band', 900, 0.8, { hold: 0.8, attack: 0.1 }), wander(next, 12, 0, 1)), 0.7],
        [grow(run(next, glass(0.3), 'a6', 0, 0.6, 0.8), 1.5), 0.3],
      ],
    },
    strike: {
      length: 1.75, gain: -0.5, room: 0.35, hall: 2, dark: 0.8,
      make: (next) => [
        ...[0, 0.15, 0.3].map((at, i) => [layers(0.2,
          [clang([1180, 990, 790][i]!, [[1, 0.8, 0.1], [2.1, 0.5, 0.06]], 0.12), 0.7],
          [swell(hiss(next, 'high', 3000, 0.12, { hold: 0.12 }), 0.03), 0.9]), 0.75, at, 0.7 - i * 0.7] as const),
        [filter(boom(next, 1.2, { from: 130, to: 33, grit: 4, dirt: 0.4, tone: 500 }), 'low', path([0, 900], [0.5, 220], [1.2, 120])), 1.8, 0.46],
        [ease(filter(tune(next, choir('oo', 0.1), 'd3+eb3+a3', [0], 0.7, 1.2), 'low', 600), 0.05, 0.5), 0.55, 0.5],
        [series(0.5, [0, 0.12, 0.24], () => cry(next, 0.09, path([0, 420], [0.09, 330]), 1300, { breath: 0.7 }), (i) => 0.8 - i * 0.2), 0.2, 1.02, 0.6],
      ],
    },
  },
} satisfies Record<string, Ultimate>

export const meltdown: Ultimate = {
  // valves scream and rivets give way
  rise: {
    length: 0.85, room: 0.25,
    make: (next) => [
      [grow(steam(0.85, 620, 1150), 1.2), 0.5, 0, -0.4],
      [grow(hiss(next, 'band', path([0, 1800], [0.85, 5200]), 0.85, { hold: 0.85 }), 1.5), 0.9],
      [series(0.85, pace(6, 0.23, 0.75, 0.05), (i) => clang(230 + (i % 3) * 60, [[1, 0.8, 0.2], [1.41, 0.7, 0.18], [2.33, 0.5, 0.1]], 0.25), (i) => 0.5 + i * 0.1), 1],
      [grow(drive(osc(seconds(0.85), 'saw', 49, 1, 0, path([0, 1], [0.85, 1.4])), 5), 1), 0.5],
    ],
  },
  strike: {
    length: 1.8, gain: 0.5, room: 0.12, hall: 1,
    make: (next) => {
      const sinking = path([0, 1], [0.4, 0.8], [0.8, 0.55], [1.8, 0.16])
      return [
        ...BEATS.meltdown.blows.map((at, i) => [layers(0.4,
          [boom(next, 0.32, { from: 210 - i * 40, to: 74 - i * 14, grit: 4.5, dirt: 1, tone: 1500 - i * 350 }), 1],
          [run(next, anvil(0.6), ['a3+eb4', 'e3+bb3', 'b2+f3'][i]!, 0, 0, 0.35), 0.9]), 1, at, [-0.6, 0.6, 0][i]] as const),
        // everything that was solid runs down
        ...[1, 1.335, 2.02].map((ratio, i) => [ease(drive(osc(seconds(1.75), 'saw', 1046 * ratio, 0.5, 0, sinking), 2), 0.03, 0.5), 0.34, 0.02, i * 0.7 - 0.7] as const),
        [ease(hiss(next, 'band', (t) => 5200 * sinking(t), 1.75, { hold: 1.75, q: 2.2 }), 0.02, 0.5), 1.5],
        [bubbles(next, 6, 0.75, 85, 170), 1.1, 0.95],
      ]
    },
  },
}
