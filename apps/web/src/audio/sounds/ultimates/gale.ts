import { drive, filter, gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { crash, taiko, wood } from '../../engine/drums.ts'
import { bowed, brass, choir, glass, handBell, marimba, musicBox, pad, reed } from '../../engine/instruments.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, scatter, swell, thud } from '../kit.ts'
import { applause, boom, breaker, clicks, creak, cry, ease, gale as wind, grow, gulp, pace, plop, rain, series, shing, smash, squelch, swish, thunder, tune } from '../foley.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** Cloth and ribs catch the air. */
const umbrella = (next: Random) =>
  layers(0.3, [swish(next, 0.16, 500, 2400, 0.8, 1), 1.1], [thud(190, 85, 0.16), 1.2, 0.11], [clang(310, [[1, 1, 0.08], [2.1, 0.5, 0.05]], 0.1), 0.5, 0.11])

/** Rain on tight cloth. */
const drumming = (next: Random, length: number, count: number) => rain(next, length, count, { low: 260, high: 900 })

const lips = (next: Random, length: number, from: number, to: number) =>
  ease(layers(length, [osc(seconds(length), 'sine', to, 1, 0, path([0, from / to], [length * 0.35, 1], [length, 0.96]))], [hiss(next, 'band', to, length, { q: 6, hold: length }), 0.25]), 0.02, 0.06)

export const gale = {
  // it howls, it holds its breath, it dives five times
  eyeOfTheStorm: {
    rise: {
      length: 0.8, room: 0.15,
      make: (next) => [
        [ease(grow(wind(next, 0.6, path([0, 380], [0.6, 1700]), 6), 1), 0.01, 0.03), 1.6, 0, across(0.6, -0.8, 0.8)],
        [ease(grow(wind(next, 0.6, path([0, 250], [0.6, 800]), 4), 1), 0.01, 0.03), 1.2, 0, across(0.6, 0.8, -0.8)],
        [run(next, glass(0.03), 'e6', 0, 0.12, 0.2), 0.12, 0.6],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.2, hall: 1.7,
      make: (next) => [
        ...BEATS.eyeOfTheStorm.blows.flatMap((at, i) => {
          const side = [-0.8, 0.7, -0.4, 0.9, 0][i]!
          const last = i === 4
          return [
            [swish(next, 0.2, 3600, 500, 0.75, 2.4), last ? 1.1 : 0.9, Math.max(0, at - 0.13), across(0.16, -side, side)],
            [layers(last ? 0.9 : 0.3, [thunder(next, last ? 0.9 : 0.28, { crack: 0.8 }), 0.9], [run(next, taiko(), 'd3', 0, 0, 0.5), 0.9]), last ? 1.4 : 0.9, at, side],
          ] as const
        }),
        [tune(next, bowed(3000), 'd4 eb4 f4 f#4 a4+d5', BEATS.eyeOfTheStorm.blows, 0.1, 1.5, (i) => 0.7 + i * 0.1), 0.65],
        [swell(wind(next, 1.7, path([0, 700], [0.9, 1500], [1.7, 400]), 6), 0.9, 1), 0.7],
      ],
    },
  },

  // curtains of light, each a fifth above the dark
  northernLights: {
    rise: {
      length: 0.9, gain: -3, room: 0.5, hall: 2,
      make: (next) => [
        [grow(tune(next, glass(0.4), 'd4 a4 e5', [0, 0.25, 0.5], 0.5, 0.9), 0.8), 1, 0, across(0.9, -0.7, 0.7)],
        [grow(wind(next, 0.9, path([0, 1400], [0.9, 2800]), 9), 1), 0.35],
      ],
    },
    strike: {
      length: 1.8, gain: -3, room: 0.5, hall: 2.8, dark: 0.25,
      make: (next) => [
        ...(['d4+a4', 'e4+b4', 'f#4+c#5', 'a4+e5'] as const).map((notes, i) => [
          swell(gainCurve(tune(next, i % 2 ? choir('oo', 0.2) : glass(0.2), notes, [0], 0.7, 0.95), (t) => 0.65 + 0.35 * Math.sin(TAU * (5 + i) * t)), 0.35, 1),
          0.9, i * 0.26, across(0.9, i % 2 ? 0.9 : -0.9, i % 2 ? -0.5 : 0.5),
        ] as const),
        [wind(next, 1.7, (t) => 2100 + 900 * Math.sin(TAU * 0.9 * t), 11, 0.1), 0.32, 0, (t) => Math.sin(TAU * 0.6 * t)],
        [scatter(next, 20, 1.5, 3800, 8200, 0.3), 0.14, 0.2, 0.4],
        [tune(next, handBell(0.8), 'a6 e6 b6', [0.5, 0.78, 1.1], 0, 1.8), 0.14, 0, -0.5],
      ],
    },
  },

  // it drips, it pours, somebody has an umbrella
  rainCheck: {
    rise: {
      length: 0.75, gain: -3, room: 0.25,
      make: (next) => [
        ...[0, 0.24, 0.4, 0.52, 0.6, 0.66, 0.71].map((at, i) => [plop([620, 830, 700, 990, 740, 1100, 880][i]!, 0.14), 0.7 + i * 0.05, at, Math.sin(i * 2.6) * 0.8] as const),
        [run(next, handBell(0.5), 'a5', 0, 0, 0.7), 0.3, 0.1],
      ],
    },
    strike: {
      length: 1.8, gain: -2.5, room: 0.22, hall: 1.2,
      make: (next) => [
        [rain(next, 0.78, 230, { low: 1500, high: 6000 }), 0.85, 0, -0.4],
        [rain(next, 0.78, 230, { low: 1400, high: 6500 }), 0.85, 0, 0.4],
        [umbrella(next), 1.1, 0.6],
        [drumming(next, 0.95, 130), 0.9, 0.74],
        [gainCurve(hiss(next, 'high', 3800, 1.6, { hold: 1.4, attack: 0.1 }), (t) => (t < 0.7 ? 0.8 : 0.3)), 0.22],
        [tune(next, marimba(0.9), 'd5 a5 e5 b5 a5 f#5 d5+a5 e5 a5 d6', [0.05, 0.16, 0.27, 0.38, 0.49, 0.6, 0.74, 0.96, 1.07, 1.18], 0, 1.8), 0.75],
        [ease(tune(next, pad(800, 0.2), 'd3+a3', [0], 1, 1.5), 0.1, 0.4), 0.35, 0.1],
      ],
    },
  },

  // a shadow sings above, then there is no above
  whaleFall: {
    rise: {
      length: 0.9, room: 0.6, hall: 2.4,
      make: (next) => [
        [ease(cry(next, 0.9, path([0, 290], [0.2, 410], [0.45, 360], [0.9, 120]), path([0, 520], [0.3, 760], [0.9, 380]), { wave: 'triangle' }), 0.12, 0.05), 0.9],
        [grow(osc(seconds(0.9), 'sine', 900, 1, 0, path([0, 1], [0.9, 0.14])), 1.3), 0.4],
        [grow(swish(next, 0.9, 1500, 160, 0.95, 0.8), 1), 0.9],
      ],
    },
    strike: {
      length: 1.8, gain: 1, room: 0.35, hall: 2.4, dark: 0.7,
      make: (next) => [
        [boom(next, 1.7, { from: 105, to: 29, grit: 5, dirt: 1, tone: 800 }), 1.5],
        [boom(next, 0.4, { from: 300, to: 90, grit: 3, dirt: 1.2, tone: 2400 }), 0.7],
        [breaker(next, 1.2, 0.1, 1), 0.8],
        [rain(next, 0.9, 130, { low: 300, high: 1500, share: (t) => 1 - t }), 0.8, 0.75, across(0.9, -0.6, 0.6)],
        [ease(cry(next, 1.1, path([0, 92], [0.4, 124], [1.1, 62]), path([0, 300], [0.4, 520], [1.1, 260]), { wave: 'triangle' }), 0.25, 0.4), 0.9, 0.55],
        [bubbles(next, 7, 0.8, 120, 320), 0.4, 0.95],
      ],
    },
  },

  // three swallows, a pause for thought, and out it comes
  bottomless: {
    rise: {
      length: 0.75, room: 0.1,
      make: (next) => [
        [grow(swish(next, 0.75, 400, 3000, 0.95, 2.6), 1), 1.4],
        ...[0.08, 0.3, 0.5].map((at, i) => [gulp(next, 0.2, 520 - i * 90, 150 - i * 25), 0.9, at, [-0.6, 0.6, 0][i]] as const),
      ],
    },
    strike: {
      length: 1.7, room: 0.16, hall: 1.1,
      make: (next) => {
        const eaten = [run(next, handBell(0.4), 'a5', 0, 0, 0.3), shing(next, 990, 0.25), run(next, wood(), 'g4 d5', 0.06, 0, 0.25), smash(next, 0.25, { count: 12 }), run(next, musicBox(), 'f5 b4', 0.07, 0.1, 0.3), plop(900, 0.15), run(next, harp(), 'eb5 a4', 0.05, 0.1, 0.3)]
        return [
          [gulp(next, 0.34, 420, 58), 1.6],
          [drive(cry(next, 0.75, path([0, 90], [0.12, 210], [0.75, 66]), path([0, 300], [0.14, 1250], [0.45, 800], [0.75, 300]), { rough: 0.85, rate: 24, breath: 0.35 }), 6), 0.95, 0.46],
          [boom(next, 0.6, { from: 140, to: 44 }), 0.9, 0.46],
          ...eaten.map((thing, i) => [thing, 0.6, 0.52 + i * 0.095, across(0.2, 0, Math.sin(i * 2.2))] as const),
          [swish(next, 0.8, 500, 3400, 0.3, 1.2), 0.8, 0.46],
          [layers(0.16, [cry(next, 0.09, path([0, 210], [0.09, 420]), 900, { wave: 'triangle' }), 1], [plop(520, 0.1), 0.7, 0.05]), 0.7, 1.42],
        ]
      },
    },
  },

  // the crank turns, the crowd stamps, and the tune comes three times
  encoreEncore: {
    rise: {
      length: 0.75, room: 0.2,
      make: (next) => [
        [series(0.75, [0, 0.25, 0.5], () => layers(0.12, [applause(next, 0.06, 12), 1], [thud(140, 70, 0.1), 0.8])), 1.1],
        [clicks(next, 0.75, pace(15, 0.066, 0.95), 1300), 0.65, 0, 0.3],
        [grow(applause(next, 0.75, 46)), 0.6, 0, -0.3],
      ],
    },
    strike: {
      length: 1.8, gain: -1, room: 0.25, hall: 1.2,
      make: (next) => {
        const [first, again, last] = BEATS.encoreEncore.blows
        return [
          [tune(next, musicBox(), 'd5 f#5 a5 b5', [0, 0.1, 0.2, 0.3], 0.1, 0.8), 0.95, first, -0.5],
          [tune(next, musicBox(), 'e5 g5 b5 c#6', [0, 0.1, 0.2, 0.3], 0.1, 0.8), 0.8, again, 0.5],
          [tune(next, marimba(0.7), 'e4 g4 b4 c#5', [0, 0.1, 0.2, 0.3], 0.1, 0.8), 0.7, again, 0.5],
          [tune(next, musicBox(), 'f#5 a5 c#6 d6', [0, 0.1, 0.2, 0.3], 0.2, 0.9), 0.8, last],
          [tune(next, brass(3000), 'f#4 a4 c#5 d4+a4+d5', [0, 0.1, 0.2, 0.3], 0.08, 0.95, (i) => (i === 3 ? 1.1 : 0.7)), 0.6, last],
          [run(next, crash(), 'c4', 0, 0, 0.7), 0.45, last! + 0.3],
          [applause(next, 0.75, 90, (t) => Math.min(1, t * 4)), 0.55, 1.05, 0.5],
          [applause(next, 0.75, 90, (t) => Math.min(1, t * 4)), 0.55, 1.05, -0.5],
          [lips(next, 0.28, 1300, 2600), 0.16, 1.28, 0.7],
        ]
      },
    },
  },

  // rain on the bandstand, and eight wet arms keep time
  eightArms: {
    rise: {
      length: 0.65, room: 0.15,
      make: (next) => [
        [umbrella(next), 0.9, 0, -0.4],
        [umbrella(next), 1.1, 0.26, 0.4],
        [grow(drumming(next, 0.65, 150), 0.7), 1.2],
      ],
    },
    strike: {
      length: 1.7, room: 0.08, hall: 0.8,
      make: (next) => [
        ...BEATS.eightArms.blows.map((at, i) => [layers(0.16,
          [squelch(next, 0.09, 3000 - (i % 3) * 500, 600), 1.1],
          [thud([262, 196, 233, 294][i % 4]!, [147, 110, 131, 165][i % 4]!, 0.1), 1.1],
          [hiss(next, 'high', 2800, 0.03, { attack: 0.001 }), 1.2]), i === 7 ? 1.3 : 0.95, at, i % 2 ? 0.75 : -0.75] as const),
        [tune(next, reed(0.01), 'd4+f4+a4 a4 d4+f4+a4 c#4+e4+g4 g4 c#4+e4+g4 d4+f4+a4', [0, 0.18, 0.36, 0.48, 0.6, 0.72, 0.84], 0.05, 1.3), 0.6],
        // rain runs off eight arms at once
        [rain(next, 0.7, 70, { low: 500, high: 2400, share: (t) => 1 - t }), 0.8, 0.94],
        [plop(620, 0.14), 0.6, 1.36, 0.5],
        [plop(880, 0.12), 0.4, 1.5, -0.4],
      ],
    },
  },
} satisfies Record<string, Ultimate>

/** A gust with a note of its own. */
const pipe = (next: Random, length: number, note: number) =>
  swell(layers(length,
    [filter(wind(next, length, path([0, note * 0.7], [length * 0.35, note], [length, note * 0.86]), 16, 0.03), 'band', note, 3), 2.2],
    [swish(next, length, note * 3.4, note * 1.6, 0.35, 1), 0.8]), length * 0.3, 1, 1.3)

export const allPoints: Ultimate = {
  // rusty iron, faster and faster
  rise: {
    length: 0.75, room: 0.2,
    make: (next) => [
      [series(0.75, pace(7, 0.19, 0.74), (i) => ease(osc(seconds(0.12), 'pulse', 1250, 1, 0, path([0, 0.7], [0.05, 1.05 + i * 0.03], [0.12, 0.82])), 0.02, 0.04), (i) => 0.5 + i * 0.08), 0.5, 0, (t) => Math.sin(t * t * 30)],
      [creak(next, 0.7, path([0, 20], [0.7, 60]), 540, 0.05), 0.6],
      [grow(wind(next, 0.75, path([0, 400], [0.75, 1000]), 6), 1), 1],
    ],
  },
  strike: {
    length: 1.75, room: 0.2, hall: 1.3,
    make: (next) => [
      ...BEATS.allPoints.blows.map((at, i) => [layers(0.42,
        [pipe(next, 0.4, [440, 523, 587, 698, 784, 1175][i]!), 1.2],
        [thud(170, 80, 0.12), 0.9, 0.03]), i === 5 ? 1.5 : 1.1, Math.max(0, at - 0.03), [0, 0.9, -0.9, 0.5, -0.5, 0][i]] as const),
      [clang(587, [[1, 0.8, 0.7], [1.41, 0.7, 0.6], [2.27, 0.6, 0.45], [3.6, 0.4, 0.25]], 0.8), 0.6, 0.8],
      [thud(150, 60, 0.3), 1, 0.8],
      [clicks(next, 0.85, pace(11, 0.045, 1.14), 2100), 0.55, 0.88, (t) => Math.sin(t * 16) * 0.8 * (1 - t)],
      [reversed(swish(next, 0.3, 300, 1500)), 0.3, 0.5],
    ],
  },
}
