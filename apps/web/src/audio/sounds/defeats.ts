import { filter, gainCurve, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { wood } from '../engine/drums.ts'
import { bowed, celesta, choir, glass, handBell, pluck } from '../engine/instruments.ts'
import type { DEFEATS } from '../names.ts'
import type { Recipe } from './cook.ts'
import { arc, clicks, creak, cry, ease, fire, grow, pace, plop, pour, rubble, series, shing, squelch, swish, tune } from './foley.ts'
import { clang, hiss, layers, path, reversed, run, scatter, swell, thud } from './kit.ts'

/** A plate of shell closing over the last one. */
const plate = (next: Random, freq: number) => layers(0.09, [run(next, wood(), 'c5', 0, 0, 0.09), 0.6], [clang(freq, [[1, 1, 0.05], [2.3, 0.6, 0.03]], 0.08), 0.9])

export const defeats: Record<(typeof DEFEATS)[number], Recipe> = {
  // a last sigh, and only a puddle is left
  defeatDissolve: {
    gain: -4, room: 0.12,
    make: (next) => layers(0.85,
      [ease(osc(seconds(0.34), 'triangle', 440, 1, 0, (t) => path([0, 1], [0.1, 1.12], [0.34, 0.5])(t) * (1 + 0.03 * Math.sin(TAU * 13 * t))), 0.02, 0.08), 0.5],
      [pour(next, 0.42, 900, 330, 80), 1.3, 0.16],
      [series(0.4, [0, 0.12, 0.27], (i) => plop([520, 700, 940][i]!, 0.12), (i) => 1 - i * 0.25), 1, 0.5]),
  },
  // it stutters like a small engine and is out
  defeatBurnOut: {
    gain: -3.5, room: 0.05,
    make: (next) => layers(0.95,
      [series(0.7, pace(9, 0.04, 1.22), (i) => layers(0.07, [thud(190 - i * 9, 85, 0.06), 1], [hiss(next, 'band', 1500 - i * 110, 0.05), 1.2]), (i) => 1 - i * 0.07), 1],
      [ease(fire(next, 0.6, { roar: 700, crackle: 16 }), 0.01, 0.4), 0.7],
      [swell(hiss(next, 'band', path([0, 3800], [0.3, 1100]), 0.3, { hold: 0.3 }), 0.03, 1, 2), 0.9, 0.66],
      [clicks(next, 0.2, [0, 0.08], 2100), 0.4, 0.74]),
  },
  // the head sinks, leaf by leaf
  defeatWilt: {
    gain: -5.5, room: 0.1,
    make: (next) => layers(0.95,
      ...[587, 494, 392, 294].map((freq, i) => [ease(osc(osc(seconds(0.17), 'triangle', freq, 1, 0, path([0, 1], [0.05, 1], [0.17, 0.72])), 'sine', freq * 2, 0.4, 0, path([0, 1], [0.05, 1], [0.17, 0.72])), 0.006, 0.07), 0.75, i * 0.21] as const),
      [tune(next, pluck({ bright: 0.35, fade: 0.4, release: 0.1 }), 'd5 b4 g4 d4', [0, 0.21, 0.42, 0.63], 0.03, 0.9), 1.1],
      [series(0.4, [0, 0.1, 0.19], () => swish(next, 0.12, 2600, 1500, 0.4)), 0.35, 0.55]),
  },
  // up, over the wall, and far away
  defeatBlowAway: {
    gain: -6, room: 0.12,
    make: (next) => layers(0.95,
      [swish(next, 0.6, 500, 2600, 0.45, 2.4), 1.6],
      [ease(osc(seconds(0.85), 'sine', 700, 1, 0, (t) => path([0, 0.6], [0.35, 1.5], [0.85, 2.9])(t) * (1 + 0.04 * Math.sin(TAU * 9 * t))), 0.12, 0.6), 0.55, 0.08],
      [run(next, celesta(0.5), 'd7', 0, 0, 0.3), 0.35, 0.72]),
  },
  // one crack, then stone by stone, and a last pebble
  defeatCrumble: {
    gain: 1, room: 0.06,
    make: (next) => layers(1,
      [hiss(next, 'band', 2100, 0.03, { attack: 0.001 }), 1.4],
      [thud(170, 62, 0.22), 0.9, 0.08],
      [rubble(next, 0.55, 26, { low: 260, high: 1100, bias: 1 }), 1.2, 0.06],
      [series(0.4, [0, 0.11, 0.17, 0.2], (i) => clang([740, 830, 880, 910][i]!, [[1, 1, 0.05], [2.6, 0.5, 0.03]], 0.08), (i) => 0.8 - i * 0.15), 0.9, 0.62]),
  },
  // zap, zap, and the motor runs down
  defeatShortOut: {
    gain: -5, room: 0.05,
    make: (next) => layers(0.95,
      [arc(next, 0.1), 0.8], [arc(next, 0.07), 0.7, 0.16],
      [gainCurve(ease(osc(seconds(0.66), 'pulse', 880, 1, 0, path([0, 1], [0.66, 0.07])), 0.01, 0.12), (t) => (Math.sin(TAU * (19 * t - 9 * t * t)) > -0.2 ? 1 : 0.12)), 0.42, 0.2],
      [arc(next, 0.04), 0.7, 0.82],
      [run(next, glass(0.005), 'g6', 0, 0.01, 0.1), 0.2, 0.86]),
  },
  // glass, and the last piece spins on the floor
  defeatShatter: {
    gain: -5.5, room: 0.22,
    make: (next) => layers(0.95,
      [hiss(next, 'high', 2600, 0.06, { attack: 0.001 }), 1.3],
      [shing(next, 1760, 0.2), 0.4],
      [scatter(next, 24, 0.4, 1800, 6000, 0.09), 0.5, 0.02],
      [tune(next, celesta(0.5), 'a6 e6 d6 a5', [0.05, 0.14, 0.24, 0.35], 0, 0.7), 0.7],
      [series(0.45, pace(11, 0.062, 0.86), (i) => clang(2350 + i * 25, [[1, 1, 0.05], [1.6, 0.5, 0.03]], 0.07), (i) => 0.92 ** i), 0.55, 0.5]),
  },
  // slower and thicker down to one big blob
  defeatMelt: {
    gain: -3.5, room: 0.05,
    make: (next) => layers(1,
      [ease(filter(osc(seconds(0.9), 'saw', 160, 1, 0, (t) => path([0, 1], [0.9, 0.42])(t) * (1 + 0.05 * Math.sin(TAU * 6 * t))), 'low', path([0, 900], [0.9, 220])), 0.03, 0.2), 0.6],
      [series(0.95, pace(6, 0.09, 1.32), (i) => plop(420 - i * 58, 0.12 + i * 0.02), (i) => 0.7 + i * 0.08), 1.1],
      [squelch(next, 0.22, 900, 260), 0.8, 0.72]),
  },
  // breathed in by the dark
  defeatFade: {
    gain: -5, room: 0.25,
    make: (next) => layers(0.75,
      [grow(reversed(ease(tune(next, choir('oo', 0.03), 'd4+f4+a4', [0], 0.4, 0.68), 0.005, 0.3)), 0.7), 1],
      [ease(osc(seconds(0.7), 'sine', 294, 1, 0, path([0, 1], [0.4, 0.94], [0.7, 0.45])), 0.2, 0.06), 0.6],
      [grow(hiss(next, 'band', path([0, 2200], [0.7, 380]), 0.7, { hold: 0.7, q: 2 }), 1.4), 0.7]),
  },
  // someone turns the switch
  defeatLightOut: {
    gain: -3, room: 0.1,
    make: (next) => layers(0.9,
      [gainCurve(tune(next, handBell(0.8), 'd6+a5', [0], 0.3, 0.6), (t) => (t < 0.12 || (t > 0.17 && t < 0.24) || (t > 0.3 && t < 0.48) ? 1 : 0.08)), 0.9],
      [ease(osc(seconds(0.5), 'triangle', 220, 1), 0.01, 0.02), 0.25],
      [layers(0.1, [clicks(next, 0.1, [0, 0.03], 900), 1.2], [thud(190, 110, 0.06), 1]), 1, 0.5],
      [ease(osc(seconds(0.3), 'sine', 220, 1, 0, path([0, 1], [0.3, 0.5])), 0.01, 0.22), 0.4, 0.53]),
  },
  // a balloon that nobody tied
  defeatDeflate: {
    gain: -8.5, room: 0.04,
    make: (next) => {
      const pitch = path([0, 1], [0.12, 1.35], [0.55, 0.8], [0.8, 0.3])
      return layers(0.98,
        [gainCurve(cry(next, 0.8, (t) => 520 * pitch(t) * (1 + 0.12 * Math.sin(TAU * (7 * t + 5 * t * t))), (t) => 1500 * pitch(t), { breath: 0.35 }), (t) => (0.35 + 0.65 * Math.sin(TAU * (34 * t - 14 * t * t)) ** 2) * (1 - t * 0.5)), 1],
        [ease(hiss(next, 'band', (t) => 3400 * pitch(t), 0.8, { hold: 0.8 }), 0.02, 0.2), 0.5],
        [layers(0.08, [plop(260, 0.07), 1], [hiss(next, 'band', 1100, 0.03), 0.6]), 0.7, 0.86])
    },
  },
  // it leans, it leans, it lies
  defeatTopple: {
    gain: 2.5, room: 0.08,
    make: (next) => layers(1,
      [grow(creak(next, 0.42, path([0, 11], [0.42, 42]), path([0, 330], [0.42, 640]), 0.05), 0.5), 1.1],
      [layers(0.3, [thud(150, 48, 0.28), 1.3], [run(next, wood(), 'c4', 0, 0, 0.14), 0.9], [hiss(next, 'low', 900, 0.14), 0.8]), 1.2, 0.52],
      [series(0.4, [0, 0.13, 0.21, 0.26], () => layers(0.1, [thud(170, 85, 0.08), 1], [run(next, wood(), 'f4', 0, 0, 0.08), 0.6]), (i) => 0.6 * 0.6 ** i), 1, 0.69]),
  },
  // plate by plate, and nobody is at home
  defeatCurlUp: {
    gain: -2, room: 0.06,
    make: (next) => layers(0.92,
      [series(0.5, pace(8, 0.085, 0.86), (i) => plate(next, 620 * 1.09 ** i), (i) => 0.6 + i * 0.06), 1],
      [layers(0.16, [thud(210, 85, 0.13), 1], [run(next, wood(), 'g4', 0, 0, 0.1), 0.7]), 1.2, 0.46],
      [ease(cry(next, 0.22, path([0, 460], [0.06, 540], [0.22, 300]), 900, { wave: 'triangle', breath: 0.25 }), 0.03, 0.1), 0.3, 0.68]),
  },
  // one thread gives, and the whole tune runs off the spool
  defeatUnravel: {
    gain: -8, room: 0.12,
    make: (next) => layers(0.95,
      [tune(next, bowed(3200), 'a5', [0], 0.06, 0.2), 0.5],
      [tune(next, pluck({ bright: 0.8, fade: 0.25, release: 0.05 }), 'a5 g5 f5 d5 c5 a4 g4 f4 d4 c4 a3 g3 d3', pace(13, 0.066, 0.9, 0.06), 0.02, 0.9), 1],
      [swish(next, 0.5, 5200, 1500, 0.4, 2.4), 0.45, 0.06],
      [clicks(next, 0.4, pace(6, 0.035, 1.3), 1250), 0.6, 0.56]),
  },
}

