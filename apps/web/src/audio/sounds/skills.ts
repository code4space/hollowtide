import { gainCurve, TAU, type Random } from '../engine/dsp.ts'
import { wood } from '../engine/drums.ts'
import { celesta, chime, flute, glass, handBell, marimba, musicBox } from '../engine/instruments.ts'
import type { SKILLS } from '../names.ts'
import type { Recipe } from './cook.ts'
import { arc, boom, clicks, creak, cry, ease, fire, grow, gulp, pace, plop, pour, series, squelch, swish, tune } from './foley.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from './kit.ts'

/** A match, and then a flame that means it. */
const match = (next: Random, tone: number) =>
  layers(0.4,
    [hiss(next, 'high', tone, 0.07, { attack: 0.004 }), 1],
    [swell(hiss(next, 'low', path([0, 400], [0.1, 1900], [0.38, 380]), 0.38, { hold: 0.3 }), 0.09, 1, 1.5), 1.5, 0.05])

/** One wooden tick that knows where it is going. */
const tock = (next: Random, note: string) => layers(0.12, [run(next, wood(), note, 0, 0, 0.09), 1], [thud(190, 120, 0.05), 0.5])

/** A lid, a ladle or a bowl. */
const crockery = (freq: number, length = 0.3) => clang(freq, [[1, 0.8, length * 0.5], [2.76, 0.5, length * 0.25], [5.4, 0.25, 0.04]], length)
/** Something wet meets a window. */
const splat = (next: Random, size: number) =>
  layers(0.34, [squelch(next, 0.2, 900 / size, 260 / size), 1.2], [hiss(next, 'low', path([0, 3200], [0.12, 500]), 0.14, { attack: 0.001 }), 1.1], [thud(210 / size, 70, 0.14), 0.9])

export const skills: Record<(typeof SKILLS)[number], Recipe> = {
  // along the counter, and it stops where you sit
  skillPotOfTheDay: {
    gain: -2.6, room: 0.22,
    make: (next) => layers(1.25,
      [crockery(980, 0.3), 0.6],
      [pour(next, 0.26, 420, 900, 40), 0.8, 0.05],
      [swell(hiss(next, 'band', path([0, 700], [0.3, 1900], [0.42, 900]), 0.42, { q: 2.4, hold: 0.4 }), 0.14, 1, 1.2), 1.1, 0.14],
      [creak(next, 0.3, path([0, 95], [0.3, 40]), 1500, 0.04), 0.25, 0.16],
      [layers(0.4, [crockery(1420, 0.36), 1], [run(next, wood(), 'g4', 0, 0, 0.1), 0.8]), 0.9, 0.44],
      [bubbles(next, 7, 0.5, 500, 1300), 0.6, 0.4],
      [tune(next, marimba(0.8), 'd5 f#5 a5 d6', [0.5, 0.57, 0.64, 0.74], 0, 1.2), 0.7],
      [swell(fire(next, 0.42, { roar: 1000, crackle: 40, flicker: 18 }), 0.08, 1, 1.4), 1, 0.7]),
  },
  // one mouthful, every window
  skillInkTheWindows: {
    gain: -3, room: 0.16,
    make: (next) => layers(1.15,
      [gulp(next, 0.2, 220, 520), 1],
      [swish(next, 0.2, 500, 1700, 0.6, 1.3), 0.9, 0.12],
      [series(0.9, [0.24, 0.31, 0.38], (i) => splat(next, 1 + i * 0.18), (i) => 1 - i * 0.12), 1.2],
      [creak(next, 0.24, path([0, 40], [0.24, 90]), path([0, 1900], [0.24, 1200]), 0.03), 0.3, 0.46],
      [series(1.1, [0.62, 0.75, 0.93], (i) => plop(620 - i * 90, 0.12), (i) => 0.7 - i * 0.15), 0.8],
      [layers(0.12, [clicks(next, 0.05, [0], 900), 1], [thud(160, 90, 0.08), 0.8]), 0.9, 0.8]),
  },
  // one match for each end, and they meet
  skillBothEnds: {
    gain: -2.5, room: 0.1,
    make: (next) => layers(0.85,
      [match(next, 3400), 0.9],
      [match(next, 4300), 0.9, 0.12],
      [grow(fire(next, 0.34, { roar: 700, crackle: 60 }), 1.4), 0.8, 0.18],
      [grow(sweep('triangle', 300, 760, 0.3, 0.2), 1.5), 0.35, 0.2],
      [boom(next, 0.3, { from: 240, to: 90, dirt: 1.1, tone: 2200 }), 0.9, 0.5]),
  },
  // the switch, the bulb, and somebody still at work
  skillNightShift: {
    gain: -0.8, room: 0.25,
    make: (next) => layers(1.1,
      [tune(next, musicBox(), 'a5 f#5 d5', [0, 0.07, 0.14], 0.1, 0.5), 0.5],
      [clicks(next, 0.1, [0, 0.035], 1100), 1.4, 0.2],
      [ease(sweep('square', 120, 122, 0.3, 0.02), 0.02, 0.15), 0.16, 0.24],
      [run(next, handBell(0.8), 'd5+f#5+a5', 0, 0.2, 0.8), 0.85, 0.3],
      [swell(hiss(next, 'high', 3200, 0.4), 0.08), 0.4, 0.28],
      [boom(next, 0.35, { from: 170, to: 70, dirt: 0.5 }), 0.8, 0.32]),
  },
  // in, in, in. Then a finger on the rim
  skillBigBreath: {
    gain: -6, room: 0.3,
    make: (next) => layers(1.05,
      [grow(hiss(next, 'band', path([0, 420], [0.34, 2600]), 0.36, { q: 1.6, hold: 0.33 }), 1.6), 1.3],
      [grow(cry(next, 0.34, path([0, 210], [0.34, 520]), path([0, 500], [0.34, 1300]), { wave: 'triangle', breath: 0.5 }), 1.5), 0.35],
      [creak(next, 0.24, path([0, 30], [0.24, 70]), path([0, 1500], [0.24, 2500]), 0.03), 0.18, 0.22],
      [run(next, glass(0.02), 'g4+d5', 0, 0.42, 0.7), 1, 0.34],
      [tune(next, handBell(0.4), 'd6', [0], 0, 0.5), 0.3, 0.34]),
  },
  // one long squeak, with a furnace behind it
  skillLetItGo: {
    gain: -0.7, room: 0.12,
    make: (next) => layers(1.05,
      [plop(900, 0.09), 0.7],
      [gainCurve(cry(next, 0.62, path([0, 1250], [0.2, 960], [0.45, 700], [0.62, 330]), path([0, 1700], [0.62, 700]), { wave: 'pulse', breath: 0.35, rough: 0.5, rate: 34 }), (t) => Math.min(1, t * 30) * (1 - t / 0.62) ** 0.6), 0.5, 0.03],
      [swell(fire(next, 0.85, { roar: 1150, crackle: 30, flicker: 20 }), 0.24, 1, 1.3), 1.3, 0.05],
      [boom(next, 0.5, { from: 190, to: 55, dirt: 1 }), 0.9, 0.34]),
  },
  // the reel sings, and something lands
  skillCastOff: {
    gain: -4, room: 0.14,
    make: (next) => layers(0.9,
      [swish(next, 0.22, 700, 3400, 0.6, 2.2), 1.3],
      [clicks(next, 0.3, pace(15, 0.011, 1.07), 2500), 0.4, 0.02],
      [layers(0.24, [plop(470, 0.16), 1.3], [hiss(next, 'low', 2100, 0.07), 0.6]), 1, 0.2],
      [series(0.4, [0, 0.07, 0.14], (i) => swish(next, 0.11, 1500 - i * 260, 700 - i * 90, 0.4), (i) => 1 - i * 0.2), 0.8, 0.3],
      [tune(next, chime(0.5), 'a6 e6 c6', [0.24, 0.33, 0.42], 0, 0.8), 0.32]),
  },
  // click, click, click, zip
  skillReelIn: {
    gain: -1.8, room: 0.1,
    make: (next) => layers(0.95,
      [series(0.36, pace(11, 0.048, 0.93), (i) => clicks(next, 0.05, [0], 760 * 1.075 ** i), (i) => 0.6 + i * 0.05), 1.2],
      [grow(sweep('saw', 130, 620, 0.32, 0.2), 1.6), 0.3],
      [sweep('pulse', 700, 2600, 0.08, 0.01), 0.35, 0.28],
      [arc(next, 0.42, { low: 0.3, high: 1.5, rate: 39 }), 0.75, 0.34],
      [boom(next, 0.35, { from: 230, to: 70, dirt: 1.2 }), 1, 0.33]),
  },
  // tick, tock, kcot, kcit
  skillAMinuteAgo: {
    gain: -6, room: 0.25,
    make: (next) => layers(0.95,
      [tock(next, 'e5'), 1],
      [reversed(tune(next, marimba(0.8), 'g5 e5 d5 c5', [0, 0.08, 0.16, 0.24], 0, 0.5)), 1, 0.04],
      [reversed(tock(next, 'b4')), 0.9, 0.2],
      [reversed(tock(next, 'e5')), 0.9, 0.34],
      [grow(hiss(next, 'band', path([0, 2600], [0.4, 700]), 0.42, { q: 2.2, hold: 0.4 }), 1.5), 0.5, 0.05],
      [run(next, harp(), 'c5+g5', 0, 0.2, 0.45), 0.7, 0.48]),
  },
  // four strokes, and nobody's cup is empty
  skillTeaAtFour: {
    gain: -2.4, room: 0.25,
    make: (next) => layers(1.35,
      [tune(next, celesta(0.8), 'g5 g5 g5 c6', [0.1, 0.23, 0.36, 0.49], 0.1, 1.2), 1],
      [tune(next, handBell(0.5), 'c5 c5 c5 c5', [0.1, 0.23, 0.36, 0.49], 0, 1.2), 0.7],
      [series(0.5, [0.06, 0.13, 0.2], (i) => scatter(next, 3, 0.09, 2300 + i * 300, 4200, 0.05)), 0.6],
      [pour(next, 0.7, 480, 1250), 0.9, 0.2],
      [ease(tune(next, flute(0.15), 'e5', [0], 0.4, 0.6), 0.05, 0.2), 0.2, 0.62],
      [gainCurve(bubbles(next, 5, 0.5, 700, 1500), (t) => 0.6 + 0.4 * Math.sin(TAU * 3 * t)), 0.3, 0.4]),
  },
}
