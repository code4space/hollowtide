import { type Random } from '../../engine/dsp.ts'
import { celesta, chime, choir, glass, musicBox } from '../../engine/instruments.ts'
import type { LULL_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { boom, breaker, cry, ease, gale, grow, gulp, pace, plop, rain, series, squelch, swish, tune } from '../foley.ts'
import { bubbles, harp, hiss, layers, path, reversed, run, scatter, swell, thud } from '../kit.ts'
import { giant, relief, under } from './shared.ts'

const every = (count: number, gap: number, from = gap) => Array.from({ length: count }, (_, i) => from + i * gap)
/** Glass that catches light. */
const catches = (next: Random) => layers(0.3, [hiss(next, 'high', 3800, 0.07), 0.5], [hiss(next, 'band', path([0, 500], [0.2, 1300]), 0.22, { attack: 0.03 }), 0.5])
/** A breath, a wick, no light. */
const goesOut = (next: Random) => layers(0.4, [swish(next, 0.24, 1700, 420, 0.3), 0.9], [hiss(next, 'high', 4600, 0.3, { attack: 0.06 }), 0.16, 0.08])
/** A mouth too wide for such a small sound. */
const hums = (next: Random, notes: string, times: readonly number[], gate: number, length: number) =>
  layers(length, [tune(next, choir('oo', 0.12), notes, times, gate, length), 1], [ease(cry(next, length, () => 73, 260, { wave: 'triangle', breath: 0.25 }), 0.4, 0.8), 0.18])
const yawns = (next: Random, length: number, low = 1) =>
  ease(cry(next, length, path([0, 82 * low], [length * 0.42, 176 * low], [length, 58 * low]), path([0, 240], [length * 0.45, 900], [length, 230]), { wave: 'triangle', breath: 0.55, rough: 0.12, rate: 9 }), 0.16, length * 0.4)

export const lull: Record<(typeof LULL_SOUNDS)[number], Recipe> = {
  // black water, and it is not empty
  lullWater: {
    gain: -2, room: 0.45,
    make: (next) => layers(2,
      [under(1.9, path([0, 31], [1, 41], [1.9, 33]), 0.9), 0.8],
      [bubbles(next, 9, 1.7, 180, 460), 0.5, 0.2],
      [rain(next, 1.8, 7, { low: 1100, high: 2600 }), 0.35],
      [swell(hiss(next, 'low', path([0, 260], [1, 620], [1.9, 220]), 1.9, { attack: 0.6 }), 0.9), 0.5]),
  },
  // six lamps, six notes, and there is the tune
  lullLamps: {
    gain: 1, room: 0.4,
    make: (next) => layers(2.6,
      [tune(next, musicBox(), 'a4 d5 e5 b4 a4 f#4', every(6, 0.29), 0.5, 2.6, (i) => 0.75 + i * 0.05), 1],
      [series(2.4, every(6, 0.29), () => catches(next)), 0.55]),
  },
  // most of a lake runs off its back
  lullRises: {
    gain: 3, room: 0.35,
    make: (next) => layers(2.2,
      [breaker(next, 1.7, 0.4, 0.8), 0.6],
      [hums(next, 'd3+a3 d3+f#3', [0.15, 0.8], 0.6, 2.1), 1],
      [under(2, path([0, 34], [0.6, 62], [2, 36]), 0.9), 0.9],
      [rain(next, 1.6, 60, { low: 900, high: 3400, share: (t) => 1 - t / 1.7 }), 0.9, 0.5]),
  },
  lullHum: { gain: 1, room: 0.5, make: (next) => hums(next, 'a3 d4 e4 b3', [0, 0.42, 0.72, 1.16], 0.4, 2.2) },
  // one more: up, and not a friendly up
  lullLampOn: {
    gain: 0, room: 0.35,
    make: (next) => layers(1.3, [catches(next), 0.9], [tune(next, chime(1.1), 'a5 d6+a#6', [0.02, 0.13], 0.4, 1.3), 1], [ease(under(0.9, () => 49, 0.5), 0.05, 0.5), 0.35]),
  },
  // one less: down, and it is a relief
  lullLampOut: {
    gain: -1, room: 0.3,
    make: (next) => layers(1.1, [goesOut(next), 1.1], [tune(next, celesta(0.8), 'f#5 d5', [0, 0.12], 0.3, 1.1), 0.75, 0.05]),
  },
  // it opens, and it goes on opening
  lullYawns: {
    gain: 2, room: 0.45,
    make: (next) => layers(2.4,
      [yawns(next, 2.2), 1.1], [yawns(next, 2.1, 1.5), 0.25, 0.08],
      [reversed(tune(next, musicBox(), 'bb4 d5 g5', [0, 0.3, 0.6], 0.5, 1.9)), 0.28],
      [grow(gale(next, 2, path([0, 260], [2, 780]), 3), 1.4), 0.3],
      [under(2.2, path([0, 30], [1.2, 46], [2.2, 34]), 0.8), 0.7]),
  },
  // nothing breaks. Everything just gets very far away
  lullGoodNight: {
    gain: 5, room: 0.45,
    make: (next) => layers(2.8,
      [swell(hiss(next, 'low', path([0, 3800], [0.7, 900], [2.4, 130]), 2.5, { attack: 0.35 }), 0.5, 1.4, 1.2), 1.1],
      [boom(next, 1.6, { from: 120, to: 30, grit: 1.6, dirt: 0.4, tone: 500 }), 1.2, 0.42],
      [tune(next, choir('ah', 0.2), 'd3+bb3+d4+g4 d3+a3+d4+f#4', [0.1, 1], 0.9, 2.8), 0.9],
      [tune(next, musicBox(), 'e5 bb4 a4', [0.45, 0.95, 1.6], 0.5, 2.8, (i) => 0.7 - i * 0.18), 0.5],
      [under(2.6, path([0, 52], [2.6, 25]), 1.2), 0.9]),
  },
  // wide awake: the box jumps out of its groove
  lullLosesTune: {
    gain: 2, room: 0.3,
    make: (next) => layers(1.7,
      [relief(next), 1.1, 0.26],
      [tune(next, musicBox(), 'e5 bb4 eb5 g#4 d4', [0, 0.06, 0.11, 0.17, 0.27], 0.1, 1.2, (i) => 0.9 - i * 0.12), 0.5],
      [gulp(next, 0.4, 260, 80), 0.9, 0.04], [plop(210, 0.2), 0.6, 0.42]),
  },
  // a finger on lips you cannot see the end of
  lullHush: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.5,
      [swell(hiss(next, 'band', path([0, 2600], [0.4, 3900], [1, 2300]), 1.1, { q: 0.7, attack: 0.12 }), 0.35, 1.3, 0.9), 1.3],
      [swell(hiss(next, 'high', 5200, 0.9, { attack: 0.1 }), 0.3), 0.4, 0.05],
      [reversed(tune(next, chime(0.8), 'd6 a5 f#5', [0, 0.1, 0.2], 0.3, 1)), 0.4, 0.3],
      [ease(under(1.2, path([0, 44], [1.2, 29]), 0.6), 0.1, 0.5), 0.5]),
  },
  // buds, one after the other
  lullGrows: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.8,
      [run(next, harp(), 'd4 f#4 a4 d5 f#5 a5 d6', 0.075, 0.5, 1.8), 0.9, 0.12],
      [series(1.4, pace(8, 0.11, 0.95, 0.06), (i) => plop(240 + i * 60, 0.1), (i) => 0.5 + (i % 3) * 0.2), 0.8],
      [squelch(next, 0.5, 420, 1100), 0.5],
      [tune(next, glass(0.2), 'd5+f#5+a5', [0.55], 0.6, 1.8), 0.45]),
  },
  lullTailRises: {
    gain: 0, room: 0.3,
    make: (next) => layers(1.2,
      [swish(next, 0.6, 320, 1300, 0.7, 1.2), 1],
      [rain(next, 1, 38, { low: 800, high: 3000, share: (t) => 1 - t }), 0.6, 0.18],
      [under(1, path([0, 38], [0.7, 66], [1, 60]), 0.3), 0.7]),
  },
  // soft, says the tail. The water disagrees
  lullTailFalls: {
    gain: 5, room: 0.3,
    make: (next) => layers(1.6,
      [swish(next, 0.22, 1500, 300, 0.85), 0.7],
      [boom(next, 0.9, { from: 140, to: 40, grit: 2, dirt: 0.9, tone: 900 }), 1.2, 0.2],
      [squelch(next, 0.4, 900, 200), 0.9, 0.2],
      [breaker(next, 1.3, 0.12, 0.9), 0.8, 0.2]),
  },
  // your own words, once more and once more
  lullSaysBack: {
    gain: 0, room: 0.5,
    make: (next) => {
      const word = () => ease(layers(0.3, [tune(next, glass(0.015), 'd5 a4', [0, 0.1], 0.06, 0.3), 1], [cry(next, 0.24, path([0, 300], [0.24, 210]), path([0, 1100], [0.24, 600]), { wave: 'triangle', breath: 0.3 }), 0.8]), 0.008, 0.14)
      return series(1.7, [0, 0.3, 0.62, 0.96, 1.32], word, (i) => 0.6 ** i)
    },
  },
  // it nods off in the middle of its own song
  lullDrowses: {
    gain: 0, room: 0.5,
    make: (next) => layers(1.8, [hums(next, 'e4 d4 b3', [0, 0.32, 0.7], 0.5, 1.7), 1], [yawns(next, 1.2, 0.8), 0.6, 0.5]),
  },
  // the lake above lets itself down
  lullDreams: {
    gain: 2, room: 0.55,
    make: (next) => layers(2.7,
      [reversed(run(next, harp(), 'd6 b5 a5 f#5 e5 d5 b4 a4 f#4', 0.13, 0.6, 1.7)), 0.8],
      [swell(gale(next, 2.4, path([0, 1400], [1.3, 420], [2.4, 700]), 5), 1.2), 0.55],
      [tune(next, glass(0.4), 'g4+b4+d5+f#5', [1.1], 1, 2.7), 0.7],
      [tune(next, musicBox(), 'a5 d6 e6 b5', [1.35, 1.6, 1.8, 2.05], 0.3, 2.7), 0.4],
      [under(2.4, path([0, 58], [1.4, 34], [2.4, 40]), 0.8), 0.6]),
  },
  lullSinks: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.4, [gulp(next, 0.7, 210, 58), 1], [bubbles(next, 14, 1.2, 150, 520), 0.8, 0.2], [breaker(next, 1.2, 0.2, 0.5), 0.6], [under(1.2, path([0, 60], [1.2, 28]), 0.4), 0.8]),
  },
  // it has legs. Two lamps did not come along
  lullStandsUp: {
    gain: 5, room: 0.4,
    make: (next) => layers(2.7,
      [breaker(next, 1.9, 0.5, 1.4), 0.6],
      [giant(next, 2.4, 1.3), 1.3, 0.25],
      [tune(next, choir('ah', 0.25), 'd3+a3+d4 eb3+a3+eb4', [0.4, 1.2], 0.8, 2.6), 0.9],
      ...[0.5, 0.76].flatMap((at) => [[scatter(next, 9, 0.3, 1900, 5200, 0.09), 0.9, at], [layers(0.5, [thud(170, 60, 0.3), 1], [plop(260, 0.2), 0.8], [hiss(next, 'band', 1100, 0.3), 0.7]), 1.1, at + 0.66]] as const),
      [rain(next, 1.5, 40, { low: 800, high: 3000, share: (t) => 1 - t / 1.6 }), 0.7, 1]),
  },
  // at last somebody has put it to bed
  lullSettles: {
    gain: 0, room: 0.5,
    make: (next) => layers(2.9,
      [hums(next, 'a3 f#3 e3 d3', [0.1, 0.65, 1.2, 1.75], 0.6, 2.8), 1],
      [breaker(next, 2.2, 0.7, 0.4), 0.5, 0.2],
      [yawns(next, 1.6, 0.7), 0.5, 1]),
  },
  // three lamps, and the note the song always kept back
  lullSleeps: {
    gain: 0, room: 0.55,
    make: (next) => {
      const outs = every(3, 0.48)
      return layers(2.9,
        [tune(next, musicBox(), 'a4 bb4 c#5 d5', [...outs, 2], 0.6, 2.9), 1],
        [series(2.9, outs, () => goesOut(next)), 0.7],
        [tune(next, choir('oo', 0.3), 'd3+a3+f#4', [1.95], 0.6, 2.9), 0.55],
        [under(2.6, path([0, 36], [2.6, 29]), 1), 0.35])
    },
  },
}
