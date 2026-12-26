import { drive, envelope, filter, gainCurve, noise, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { anvil, chime, glass, handBell, marimba, slate } from '../engine/instruments.ts'
import { shaker, wood } from '../engine/drums.ts'
import type { BLOWS } from '../names.ts'
import type { Recipe } from './cook.ts'
import { bubbles, hiss, layers, path, run, scatter, sweep, thud } from './kit.ts'

const crackle = (next: Random, length: number, rate: number, tone: number) =>
  gainCurve(hiss(next, 'band', tone, length, { q: 1.4 }), (t) => (Math.sin(TAU * rate * t) > 0.1 ? 1 : 0.06) * (1 - t / length))

const flutter = (next: Random, length: number, rate: number) =>
  gainCurve(hiss(next, 'band', path([0, 2400], [length, 1300]), length, { q: 0.9, attack: 0.02 }), (t) => 0.35 + 0.65 * Math.abs(Math.sin(TAU * rate * t)))

// What it weighs, and what it is made of, are two sounds
export const blows: Record<(typeof BLOWS)[number], Recipe> = {
  blowGraze: { gain: -9, make: (next) => layers(0.16, [thud(300, 130, 0.09), 0.7], [hiss(next, 'band', path([0, 3200], [0.05, 1400]), 0.07, { q: 0.8 }), 1.2]) },
  blowSolid: { gain: -2.7, make: (next) => drive(layers(0.3, [thud(210, 62, 0.24), 0.9], [sweep('triangle', 560, 150, 0.1), 0.6], [hiss(next, 'band', path([0, 2600], [0.09, 800]), 0.12, { q: 0.7 }), 1.3]), 2) },
  blowHeavy: {
    gain: 0.5, room: 0.08,
    make: (next) => drive(layers(0.5, [thud(170, 44, 0.44), 1], [sweep('triangle', 400, 90, 0.16), 0.6], [hiss(next, 'low', path([0, 3400], [0.12, 500]), 0.2), 1.1], [hiss(next, 'band', 1500, 0.05, { q: 0.6 }), 1, 0.018]), 2.6),
  },
  blowCrush: {
    gain: 0.6, room: 0.16,
    make: (next) => drive(layers(0.8,
      [thud(150, 34, 0.7), 1.2], [thud(96, 40, 0.4), 0.7, 0.05], [sweep('saw', 260, 48, 0.3), 0.28],
      [hiss(next, 'low', path([0, 4200], [0.2, 380]), 0.4), 1.1], [scatter(next, 12, 0.4, 300, 1400, 0.06), 0.4, 0.06]), 2.8),
  },

  strikeTide: { gain: -10, make: (next) => layers(0.42, [hiss(next, 'low', path([0, 3600], [0.1, 1300], [0.4, 500]), 0.34, { attack: 0.01 }), 1], [bubbles(next, 6, 0.4, 420, 1300), 0.8, 0.04]) },
  strikeEmber: { gain: -9.5, make: (next) => layers(0.42, [drive(hiss(next, 'low', path([0, 900], [0.06, 2600], [0.36, 380]), 0.36, { attack: 0.03 }), 2.6), 0.8], [scatter(next, 16, 0.38, 1600, 5200, 0.016), 0.5, 0.05]) },
  strikeBloom: { gain: -9, make: (next) => layers(0.36, [flutter(next, 0.26, 21), 1], [run(next, marimba(0.5), 'd5 a5', 0.05, 0, 0.3), 0.5]) },
  strikeGale: { gain: -11.8, make: (next) => layers(0.34, [hiss(next, 'band', path([0, 900], [0.07, 5200], [0.3, 1500]), 0.3, { q: 3.4, attack: 0.03 }), 1.1], [hiss(next, 'high', 5200, 0.05), 0.4, 0.06]) },
  strikeStone: { gain: -8.8, make: (next) => layers(0.46, [run(next, slate(0.35), 'd3', 0, 0, 0.3), 0.7], [run(next, wood(), 'a3 e4 c4 g4', 0.062, 0, 0.4), 0.7, 0.05], [hiss(next, 'band', 700, 0.12), 0.8]) },
  strikeSpark: { gain: -8.6, make: (next) => layers(0.3, [crackle(next, 0.24, 61, 3400), 1.2], [sweep('square', 2300, 240, 0.07), 0.35], [hiss(next, 'high', 5600, 0.02), 0.9]) },
  strikeFrost: { gain: -12.2, make: (next) => layers(0.5, [scatter(next, 18, 0.46, 2600, 7600, 0.09), 0.7], [run(next, chime(0.3), 'e6+b6', 0, 0, 0.4), 0.4], [hiss(next, 'high', 3800, 0.05), 0.7]) },
  strikeVenom: { gain: -8.9, make: (next) => layers(0.42, [bubbles(next, 9, 0.42, 160, 480), 1], [hiss(next, 'high', path([0, 3000], [0.36, 6400]), 0.34, { attack: 0.05 }), 0.28], [sweep('sine', 420, 120, 0.12), 0.6]) },
  strikeGloom: {
    gain: -7.3, room: 0.15,
    make: () => {
      const drawn = envelope(osc(seconds(0.4), 'triangle', 220, 0.7, 0, (t) => (t < 0.15 ? 0.5 + t * 6 : 1.4 - Math.min(1, t * 2.4))), 0.2, { attack: 0.12, release: 0.2 })
      return layers(0.44, [drawn, 1], [sweep('sine', 150, 48, 0.32), 0.9, 0.1])
    },
  },
  strikeLumen: { gain: -10, room: 0.18, make: (next) => layers(0.5, [run(next, handBell(0.35), 'a5+e6', 0, 0, 0.45), 0.8], [run(next, chime(0.3), 'c#7 e7 a7', 0.045, 0, 0.35), 0.4, 0.03]) },

  // A barrier gives a little and rings
  ward: { gain: -8.4, room: 0.12, make: (next) => layers(0.4, [run(next, glass(0.005), 'd5+a5', 0, 0.05, 0.36), 0.8], [thud(260, 170, 0.1), 0.7], [run(next, chime(0.25), 'd6', 0, 0, 0.3), 0.35]) },
  guardChip: { gain: -11, make: (next) => layers(0.24, [run(next, anvil(0.2), 'a5 e6', 0.035, 0, 0.2), 0.8], [run(next, wood(), 'e6', 0, 0, 0.08), 0.5]) },
  guardBreak: {
    gain: 0.8, room: 0.22,
    make: (next) => layers(1.1,
      [drive(layers(0.5, [thud(140, 36, 0.48), 1], [hiss(next, 'low', path([0, 5200], [0.24, 500]), 0.34), 1]), 2.4), 0.9],
      [run(next, anvil(0.7), 'd4+g#4', 0, 0, 0.8), 0.7], [scatter(next, 30, 0.9, 900, 4600, 0.1), 0.34, 0.06], [run(next, anvil(0.25), 'a5 e5 c6 g5 b5', 0.08, 0, 0.7), 0.4, 0.16]),
  },
  swingLight: { gain: -16, make: (next) => hiss(next, 'band', path([0, 1400], [0.08, 4200], [0.16, 1900]), 0.16, { q: 1.6, attack: 0.05 }) },
  swingHeavy: { gain: -13, make: (next) => layers(0.3, [hiss(next, 'band', path([0, 340], [0.16, 1300], [0.3, 420]), 0.3, { q: 1.5, attack: 0.12 }), 1.2], [sweep('sine', 70, 120, 0.24, 0.1), 0.4]) },
  // Two beats, felt rather than heard
  lowHealth: { gain: -10, make: () => layers(0.55, [thud(92, 46, 0.17), 1], [thud(80, 42, 0.2), 0.8, 0.21]) },

  quirkShout: { gain: -8, room: 0.12, make: (next) => filter(layers(0.5, [gainCurve(sweep('saw', 330, 390, 0.4, 0.03), (t) => 0.5 + 0.5 * Math.sin(TAU * 22 * t)), 0.8], [sweep('square', 660, 520, 0.4, 0.05), 0.3], [hiss(next, 'band', 1500, 0.3), 0.3]), 'band', 1300, 0.8) },
  quirkGrow: { gain: -9, make: (next) => layers(0.6, [hiss(next, 'high', path([0, 2400], [0.5, 6200]), 0.55, { attack: 0.3 }), 0.5], [sweep('triangle', 480, 980, 0.5, 0.22), 0.6], [bubbles(next, 7, 0.5, 200, 420), 0.7]) },
  quirkSpill: { gain: -10, make: (next) => layers(0.8, [run(next, handBell(0.2), 'a6 e6 b6 g6 d7 f#6 a6 c#7', 0.055, 0, 0.7), 0.7], [run(next, shaker(), 'c5 c5 c5', 0.12, 0, 0.5), 0.4]) },
  quirkRun: { gain: -9, make: (next) => layers(0.5, [run(next, wood(), 'c4 e4 c4 e4 c4 f4', 0.062, 0, 0.45), 0.9], [hiss(next, 'band', path([0, 900], [0.4, 2600]), 0.42, { q: 1.6, attack: 0.2 }), 0.4]) },
  quirkCopy: { gain: -9, room: 0.2, make: (next) => layers(0.5, [run(next, marimba(0.3), 'e5 a5', 0.07, 0, 0.3), 1], [run(next, marimba(0.3), 'e5 a5', 0.07, 0, 0.3), 0.5, 0.2]) },
  quirkStep: { gain: -7, make: (next) => layers(0.36, [thud(150, 56, 0.22), 1, 0.05], [envelope(filter(noise(seconds(0.2), 1, next), 'low', 900), 0.02, { attack: 0.03, release: 0.16 }), 0.5]) },
}
