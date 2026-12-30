import { filter, gainCurve, type Random } from '../engine/dsp.ts'
import { crash, taiko, wood } from '../engine/drums.ts'
import { brass, celesta, choir, chime, flute, glass, handBell, marimba, musicBox, towerBell } from '../engine/instruments.ts'
import type { GROWING, RITES, TRIALS } from '../names.ts'
import type { Recipe } from './cook.ts'
import { boom, creak, ease, fire, grow, pace, plop, rubble, series, shing, swish, tune, wander } from './foley.ts'
import { clang, harp, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from './kit.ts'

/** Struck once, and it lies still at last. */
const coin = (next: Random, tone: number, length: number) =>
  layers(length,
    [layers(0.2, [thud(210, 82, 0.14), 1.2], [run(next, wood(), 'd4', 0, 0, 0.12), 0.7], [hiss(next, 'band', 2300, 0.02, { attack: 0.0006 }), 0.5]), 1],
    [clang(tone, [[1, 1, 0.34], [2.13, 0.5, 0.2], [3.46, 0.3, 0.1], [5.1, 0.12, 0.05]], length), 0.85])

export const growing: Record<(typeof GROWING)[number], Recipe> = {
  // the die comes down at 0.13. Higher with each rank
  rankCoin: {
    gain: -5.5, room: 0.2,
    make: (next) => layers(0.95,
      [ease(sweep('sine', 1500, 620, 0.13, 0.03), 0.02, 0.02), 0.14],
      [coin(next, 587.3, 0.7), 1, 0.13],
      [series(0.4, pace(6, 0.075, 0.82), () => clang(1175, [[1, 0.6, 0.02], [2.1, 0.3, 0.012]], 0.05), (i) => 0.7 - i * 0.1), 0.3, 0.42]),
  },
  // a small thing nobody knew they could do
  newTouch: {
    gain: -8, room: 0.32,
    make: (next) => layers(1.6,
      [swish(next, 0.4, 700, 2400, 0.8, 1.6), 0.22],
      [tune(next, marimba(0.9), 'd5 a5', [0.02, 0.12], 0, 1), 0.6],
      [tune(next, harp(), 'd4 a4 e5 f#5 a5 d6', [0.3, 0.36, 0.42, 0.48, 0.54, 0.66], 0.3, 1.6), 0.85],
      [tune(next, glass(0.05), 'f#5 a5', [0.32, 0.66], 0.4, 1.6), 0.4],
      [scatter(next, 10, 0.6, 2800, 5400, 0.05), 0.11, 0.66]),
  },
  // the whole craft, and everybody may hear it
  mastery: {
    gain: -1.5, room: 0.38,
    make: (next) => layers(2.9,
      [coin(next, 293.7, 1), 0.9, 0.05],
      [tune(next, brass(2000), 'd4 g4 a4 e4+a4 d4+f#4+d5', [0.1, 0.3, 0.5, 0.74, 1], 0.2, 1.1), 0.5],
      [ease(run(next, brass(2000), 'd4+a4+d5', 0, 0.9, 1.6), 0.03, 0.4), 0.5, 1],
      [tune(next, handBell(1), 'd5 g5 a5 e5 d5+f#5+d6', [0.1, 0.3, 0.5, 0.74, 1], 0.2, 2.8), 0.5],
      [ease(run(next, choir('ah', 0.08), 'd4+f#4+a4+d5', 0, 1.1, 1.9), 0.05, 0.4), 0.45, 1],
      [run(next, taiko(), 'd3', 0, 0, 0.6), 0.6, 1],
      [run(next, crash(), 'c4', 0, 0, 1.2), 0.1, 1]),
  },
  // one more. Higher with each star
  starLit: {
    gain: -8, room: 0.36,
    make: (next) => layers(1.35,
      [swell(hiss(next, 'band', path([0, 900], [0.3, 3000]), 0.34, { hold: 0.34, q: 1.4 }), 0.3, 2), 0.35],
      [tune(next, celesta(1), 'd5 a5 d6', [0.28, 0.35, 0.42], 0.1, 1.35), 0.9],
      [run(next, glass(0.04), 'd5+a5', 0, 0.5, 1), 0.5, 0.28],
      [scatter(next, 8, 0.5, 3000, 5600, 0.05), 0.13, 0.32]),
  },
  // five in a row, then all of them together
  radiant: {
    gain: -5.5, room: 0.42,
    make: (next) => layers(2.9,
      [tune(next, celesta(1), 'd5 e5 f#5 a5 d6', [0, 0.17, 0.34, 0.51, 0.68], 0.1, 1.6), 0.6],
      [reversed(run(next, harp(), 'd4 a4 d5 f#5 a5', 0.02, 0.2, 0.9)), 0.45, 0.05],
      [run(next, crash(), 'c4', 0, 0, 1.4), 0.12, 0.95],
      [run(next, handBell(1.1), 'd5+f#5+a5+d6', 0, 0.2, 1.9), 0.55, 0.95],
      [ease(run(next, choir('ah', 0.06), 'd4+a4+d5+f#5', 0, 1.2, 1.9), 0.04, 0.5), 0.6, 0.95],
      [boom(next, 0.7, { from: 130, to: 52, grit: 1.4, dirt: 0.2 }), 0.45, 0.95],
      [tune(next, chime(0.9), 'a5 d6 e6 a6', [1.15, 1.32, 1.5, 1.72], 0.1, 2.8), 0.2]),
  },
  // several small voices, and a seal under it. Higher with each rank
  familyRank: {
    gain: -4.5, room: 0.32,
    make: (next) => layers(2.1,
      [series(0.5, [0, 0.13, 0.26], (i) => run(next, marimba(0.8), ['d4', 'a4', 'd5'][i]!, 0, 0, 0.5)), 0.7],
      [ease(tune(next, choir('oo', 0.05), 'd4 f#4 a4', [0.04, 0.17, 0.3], 1, 1.9), 0.03, 0.5), 0.8],
      [layers(0.3, [thud(200, 70, 0.16), 1], [hiss(next, 'low', 1400, 0.07), 0.9]), 0.9, 0.62],
      [run(next, handBell(0.8), 'd5+a5', 0, 0.1, 1.3), 0.4, 0.62],
      [ease(run(next, flute(0.1), 'a5', 0, 0.6, 1.2), 0.04, 0.4), 0.18, 0.62]),
  },
}

/** Before a great change somebody meets what it could become. */
export const trials: Record<(typeof TRIALS)[number], Recipe> = {
  // one drop. The answer is the same drop, from the other side
  stillWater: {
    gain: -10, room: 0.5, hall: 1.4,
    make: (next) => layers(1.8,
      [layers(0.9, [plop(588, 0.16), 1], [run(next, glass(0.02), 'd5', 0, 0.2, 0.8), 0.6]), 1],
      [filter(layers(0.9, [plop(392, 0.2), 1], [run(next, glass(0.02), 'g4', 0, 0.25, 0.85), 0.8]), 'low', 1300), 0.8, 0.62],
      [ease(run(next, glass(0.3), 'd4+a4', 0, 1.2, 1.7), 0.3, 0.5), 0.35, 0.1]),
  },
  // the old song backwards, and at 1.0 somebody stands there
  reflection: {
    gain: -7.5, room: 0.45, hall: 1.4,
    make: (next) => layers(2,
      [reversed(ease(run(next, choir('oo', 0.05), 'd4+a4', 0, 0.7, 0.95), 0.02, 0.4)), 0.55],
      [tune(next, glass(0.03), 'e5 a5 g5 d5', [0, 0.3, 0.6, 1], 0.32, 2), 0.8],
      [filter(tune(next, flute(0.08), 'e4 a4 g4 d4', [0.06, 0.36, 0.66, 1.06], 0.3, 2), 'low', 1500), 0.7],
      [series(0.9, [0, 0.16, 0.38], (i) => plop(720 + i * 160, 0.1), (i) => 0.6 - i * 0.14), 0.4, 1.1],
      [boom(next, 0.6, { from: 98, to: 49, grit: 1.2, dirt: 0.1 }), 0.4, 1]),
  },
  // sealing wax, and it holds
  vowKept: {
    gain: -4, room: 0.26,
    make: (next) => layers(1.3,
      [layers(0.25, [thud(190, 84, 0.16), 1], [hiss(next, 'low', 1200, 0.08, { attack: 0.004 }), 0.8]), 1],
      [tune(next, marimba(1), 'd4+a4 d5+a5', [0.02, 0.17], 0, 1.2), 0.8],
      [run(next, handBell(0.8), 'd5+f#5+a5', 0, 0.1, 1.05), 0.45, 0.17]),
  },
  // a thread gives. Nobody is angry
  vowBroken: {
    gain: -8.5, room: 0.24,
    make: (next) => layers(1.25,
      [layers(0.12, [hiss(next, 'band', 1500, 0.03, { attack: 0.001 }), 1], [clang(880, [[1, 0.8, 0.03], [1.41, 0.6, 0.02]], 0.08), 0.8]), 0.8],
      [ease(sweep('triangle', 294, 208, 0.5, 0.01), 0.004, 0.3), 0.45, 0.02],
      [tune(next, marimba(0.7), 'f4 d4', [0.2, 0.42], 0, 1.2), 0.9],
      [filter(run(next, choir('oo', 0.12), 'd4+f4', 0, 0.4, 0.9), 'low', 900), 0.45, 0.3]),
  },
}

/** Changes into the sixth tier and up, on the beats of the ceremony. */
export const rites: Record<(typeof RITES)[number], Recipe> = {
  // from the first light until everything holds its breath: 3.0 seconds
  greatLight: {
    gain: -0.5, room: 0.32,
    make: (next) => {
      const lumps = wander(next, 7, 0.8, 1)
      return layers(2.98,
        [grow(ease(run(next, choir('ah', 0.6), 'd3+a3+d4', 0, 2.9, 3), 0.4, 0.08), 1.2), 0.6],
        [grow(ease(run(next, choir('oo', 0.3), 'f#4+a4', 0, 1.6, 1.7), 0.3, 0.08), 1), 0.5, 1.3],
        [tune(next, harp(), 'd3 a3 d4 f#4 a4 d4 a4 d5 f#5 a5 d5 a5 d6 e6 f#6', pace(15, 0.3, 0.925), 0.3, 3, (i) => 0.4 + i * 0.04), 0.8],
        [gainCurve(grow(hiss(next, 'band', path([0, 320], [3, 3600]), 3, { hold: 3, q: 1.3 }), 1.6), lumps), 0.4],
        [grow(series(3, pace(10, 0.42, 0.9), () => thud(104, 58, 0.16)), 0.9), 0.9])
    },
  },
  // both feet on the ground, for the first time
  greatLand: {
    gain: 0.5, room: 0.36, hall: 1.8,
    make: (next) => layers(1.6,
      [boom(next, 1.2, { from: 150, to: 40, grit: 2.6, dirt: 0.5 }), 1.1],
      [rubble(next, 0.9, 20), 0.3, 0.03],
      [run(next, crash(), 'c4', 0, 0, 1.5), 0.2],
      [run(next, towerBell(1), 'd3+d4', 0, 0.1, 1.9), 0.6],
      [ease(run(next, choir('ah', 0.03), 'd4+a4+d5', 0, 0.5, 1.2), 0.02, 0.5), 0.5],
      [scatter(next, 24, 1.2, 2400, 5800, 0.06), 0.12, 0.1]),
  },
  // it rises for 0.95, somebody opens the oven, supper
  riteBreadnought: {
    gain: -4, room: 0.24,
    make: (next) => layers(2.6,
      [ease(swell(run(next, choir('oo', 0.2), 'd3+a3', 0, 0.9, 1.1), 0.92, 1.3), 0.1, 0.1), 0.9],
      [series(0.95, [0.05, 0.22, 0.38, 0.53, 0.67, 0.8], (i) => plop(190 + i * 38, 0.16), (i) => 0.5 + i * 0.08), 0.8],
      [ease(creak(next, 0.22, path([0, 48], [0.22, 120]), path([0, 420], [0.22, 700]), 0.05), 0.02, 0.05), 0.5, 0.84],
      [swell(fire(next, 1, { roar: 1100, crackle: 14 }), 0.1, 1, 1.5), 0.6, 0.98],
      [scatter(next, 40, 1.2, 1500, 4600, 0.018), 0.3, 1.1],
      [tune(next, handBell(0.9), 'd5 d5 a5', [1, 1.13, 1.3], 0.1, 2.6), 0.55],
      [ease(run(next, brass(900), 'd3+a3+d4', 0, 0.9, 1.5), 0.08, 0.5), 0.5, 1]),
  },
  // eight stars, five tubes, and at 2.29 the lens opens
  riteTelescopard: {
    gain: -4.5, room: 0.4,
    make: (next) => layers(2.95,
      ...['d5', 'a5', 'e5', 'b5', 'f#5', 'd6', 'a5', 'e6'].map((note, i) => [run(next, celesta(0.8), note, 0, 0.1, 0.8), 0.5 + i * 0.03, 0.2125 * i] as const),
      [series(1.1, [0, 0.17, 0.34, 0.51, 0.68], (i) => layers(0.14, [clang(880 + i * 190, [[1, 0.8, 0.045], [2.7, 0.4, 0.025]], 0.12), 1], [hiss(next, 'band', 1700 + i * 300, 0.05, { attack: 0.02 }), 0.5]), (i) => 0.6 + i * 0.1), 0.6, 1.19],
      [shing(next, 1175, 0.6), 0.45, 2.29],
      [run(next, glass(0.02), 'd5+a5+e6', 0, 0.3, 0.65), 0.8, 2.29],
      [boom(next, 0.6, { from: 140, to: 60, grit: 1.2, dirt: 0.15 }), 0.45, 2.29]),
  },
  // lamps are swallowed until 0.7, at 1.52 the string is drawn, and slowly the night opens
  riteNyumbra: {
    gain: -4.5, room: 0.5, hall: 1.05,
    make: (next) => layers(2.4,
      [swell(hiss(next, 'low', path([0, 1500], [0.7, 220]), 1.2, { hold: 1.2 }), 0.6, 1.4), 1],
      ...['e6', 'b5', 'a5', 'e5', 'd5'].map((note, i) => [run(next, glass(0.03), note, 0, 0.12, 0.6), 0.42 - i * 0.04, i * 0.14] as const),
      [ease(run(next, choir('oo', 0.5), 'd3+a3+e4', 0, 1.25, 1.44), 0.4, 0.12), 0.55, 0.03],
      [creak(next, 0.3, path([0, 60], [0.3, 170]), path([0, 700], [0.3, 1200]), 0.02), 0.2, 1.45],
      [run(next, towerBell(0.9), 'd3', 0, 0.1, 0.85), 1.1, 1.52],
      [tune(next, handBell(0.9), 'd5 e5 a5', [1.52, 1.72, 1.94], 0.1, 2.4), 0.7],
      [tune(next, musicBox(), 'd6 a5', [1.72, 2], 0.1, 2.4), 0.25]),
  },
}
