import { gainCurve, TAU, type Random } from '../../engine/dsp.ts'
import { shaker, taiko, wood } from '../../engine/drums.ts'
import { celesta, chime, flute, glass, handBell, marimba, musicBox, pad, pluck, towerBell } from '../../engine/instruments.ts'
import { arc, boom, buzz, clicks, creak, cry, ease, fire, grow, pace, plop, series, swish, tune } from '../foley.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from '../kit.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** Somebody finds the switch in the dark. */
const lightOn = (next: Random, note: string) =>
  layers(0.5, [clicks(next, 0.08, [0, 0.03], 1300), 1.3], [run(next, marimba(0.6), note, 0, 0, 0.45), 0.9, 0.02], [run(next, celesta(0.5), note, 0, 0, 0.45), 0.35, 0.02])

/** A small voice that meant to whisper. */
const psst = (next: Random, from: number, to: number, length: number) =>
  layers(length,
    [ease(cry(next, length, path([0, from], [length, to]), path([0, 900], [length * 0.5, 1700], [length, 1200]), { wave: 'triangle', breath: 1.4 }), 0.03, 0.06), 0.7],
    [swell(hiss(next, 'band', path([0, 2200], [length, 3400]), length, { q: 2, hold: length }), length * 0.4, 1), 0.5])

/** A pendulum as tall as a house. */
const tick = (next: Random, note: string) => layers(0.4, [run(next, wood(), note, 0, 0, 0.2), 1.2], [thud(150, 84, 0.16), 0.9], [clang(620, [[1, 0.5, 0.12], [2.7, 0.3, 0.06]], 0.25), 0.25])

/** A cask as big as a house finds its feet. */
const settle = (next: Random, size: number) =>
  layers(0.5, [thud(150 / size, 52 / size, 0.36), 1.5], [run(next, wood(), size > 1 ? 'd3' : 'a3', 0, 0, 0.16), 1.1], [creak(next, 0.2, path([0, 90], [0.2, 40]), 900 / size, 0.05), 0.5, 0.05])

/** A bowl is put down, and it is full. */
const served = (next: Random, note: string) =>
  layers(0.5, [run(next, marimba(0.7), note, 0, 0, 0.45), 1], [clang(1380, [[1, 0.6, 0.14], [2.76, 0.4, 0.06]], 0.3), 0.4], [bubbles(next, 4, 0.3, 500, 1200), 0.4, 0.04])

const STREET = ['d5', 'a4', 'f#5', 'b4', 'a5', 'd5', 'b5', 'e5'] as const

export const dreams = {
  // a house comes to you, and somebody else finds it shut
  roomForEveryone: {
    rise: {
      length: 0.9, gain: 0.5, room: 0.3, hall: 1.5,
      make: (next) => [
        [grow(hiss(next, 'high', 3000, 0.9, { hold: 0.9 }), 0.6), 0.16],
        [settle(next, 0.8), 0.7, 0, -0.4],
        [settle(next, 1), 0.9, 0.17, -0.2],
        [settle(next, 1.3), 1.2, 0.36, -0.3],
        [lightOn(next, 'a4'), 0.7, 0.54, -0.5],
        [lightOn(next, 'd5'), 0.8, 0.64, -0.1],
        [swell(fire(next, 0.3, { roar: 900, crackle: 40 }), 0.08, 1, 1.4), 0.9, 0.62, -0.3],
      ],
    },
    strike: {
      length: 1.8, room: 0.3, hall: 1.6, dark: 0.35,
      make: (next) => [
        [creak(next, 0.3, path([0, 40], [0.3, 105]), path([0, 700], [0.3, 1500]), 0.04), 0.9, 0, -0.4],
        [tune(next, handBell(0.6), 'a5 d6', [0.06, 0.16], 0, 0.7), 0.45, 0, -0.4],
        [ease(tune(next, pad(2600, 0.08), 'd4+f#4+a4+b4', [0], 1.3, 1.7), 0.1, 0.5), 0.7, 0.08, -0.2],
        [swish(next, 0.4, 420, 1500, 0.5, 1), 0.7, 0.14, across(0.4, -0.6, 0)],
        ...['d5', 'f#5', 'a5'].map((note, i) => [served(next, note), 0.95, 0.36 + i * 0.09, -0.6 + i * 0.25] as const),
        // the other side of the door
        [series(0.3, pace(9, 0.034, 0.92), (i) => clang(900 + i * 60, [[1, 0.6, 0.03], [2.6, 0.4, 0.02]], 0.05)), 0.7, 0.32, 0.6],
        [layers(0.4, [settle(next, 1.1), 1.1], [clang(480, [[1, 0.6, 0.12], [2.4, 0.4, 0.07]], 0.3), 0.5]), 1, 0.62, 0.6],
        [layers(1.1, [run(next, harp(), 'd4 a4 d5 f#5 a5', 0.045, 0.4, 1), 1], [run(next, handBell(0.7), 'd5+f#5+a5', 0, 0, 1), 0.55], [boom(next, 0.4, { from: 170, to: 64, dirt: 0.4 }), 0.8]), 1.1, BEATS.roomForEveryone.blows[0], -0.3],
        [series(0.6, [0, 0.22, 0.4], (i) => creak(next, 0.14, path([0, 34], [0.14, 52]), 1400 - i * 200, 0.03), (i) => 1 - i * 0.3), 0.3, 1.02, 0.6],
      ],
    },
  },

  // a whisper, one window, and then the whole street
  stillUp: {
    rise: {
      length: 0.85, gain: -1, room: 0.35, hall: 1.8,
      make: (next) => [
        [psst(next, 420, 640, 0.13), 0.9, 0, -0.5],
        [psst(next, 520, 900, 0.15), 0.9, 0.12, -0.5],
        [lightOn(next, 'd4'), 0.8, 0.29, 0.1],
        ...[0.45, 0.55, 0.62, 0.67, 0.71, 0.75, 0.78, 0.81].map((at, i) => [lightOn(next, STREET[i]!), 0.5 + i * 0.04, at, ((i * 5) % 8) / 4 - 0.9] as const),
      ],
    },
    strike: {
      length: 1.8, room: 0.3, hall: 1.7, dark: 0.25,
      make: (next) => [
        [series(0.4, [0, 0.03, 0.07, 0.12, 0.16, 0.21], (i) => layers(0.12, [run(next, wood(), ['d4', 'f#4', 'a4', 'e4', 'b4', 'd5'][i]!, 0, 0, 0.1), 1], [thud(240 - i * 12, 130, 0.06), 0.8])), 0.9, 0, across(0.24)],
        [ease(tune(next, pad(3200, 0.05), 'd4+f#4+a4+e5', [0], 1.2, 1.7), 0.06, 0.5), 0.75, 0.04],
        [run(next, handBell(0.8), 'd5+a5', 0, 0, 1.4), 0.5, 0.03],
        ...BEATS.stillUp.blows.map((at, i) => [layers(0.6,
          [boom(next, 0.4, { from: 230 + i * 24, to: 82, dirt: 0.7, tone: 2600 }), 1.2],
          [run(next, handBell(0.7), ['f#5+a5', 'a5+b5', 'd5+a5+d6'][i]!, 0, 0, 0.6), 0.7],
          [hiss(next, 'high', 2600, 0.09, { attack: 0.002 }), 0.6]), 1, at, 0.2 + i * 0.3] as const),
        // good night, good night, not you
        ...[1.22, 1.36, 1.5].map((at, i) => [layers(0.3, [clicks(next, 0.05, [0], 900), 1], [run(next, marimba(0.5), ['b4', 'a4', 'f#4'][i]!, 0, 0, 0.28), 0.6]), 0.42, at, 0.7 - i * 0.6] as const),
      ],
    },
  },

  // one breath of a furnace, and a parcel nobody may drop
  thisWayUp: {
    rise: {
      length: 0.85, gain: 0.5, room: 0.2,
      make: (next) => [
        [grow(fire(next, 0.5, { roar: 520, crackle: 14, flicker: 9 }), 1.2), 1.1, 0, -0.4],
        [grow(gainCurve(tune(next, glass(0.03), 'g3+d4', [0], 0.5, 0.52), (t) => 0.7 + 0.3 * Math.sin(TAU * 13 * t)), 1.8), 0.9, 0, -0.3],
        [grow(sweep('triangle', 98, 392, 0.5, 0.3), 1.7), 0.5],
        [run(next, glass(0.02), 'g4+d5+b5', 0, 0.2, 0.36), 0.8, 0.48],
        [hiss(next, 'high', path([0, 5200], [0.34, 2400]), 0.34, { attack: 0.01 }), 0.4, 0.49],
        [layers(0.14, [thud(210, 96, 0.13), 1.3], [run(next, wood(), 'g3', 0, 0, 0.12), 1.1]), 1.1, 0.71],
      ],
    },
    strike: {
      length: 1.8, room: 0.28, hall: 1.5, dark: 0.35,
      make: (next) => [
        [creak(next, 0.22, path([0, 60], [0.22, 150]), path([0, 700], [0.22, 1900]), 0.05), 0.9, 0, -0.4],
        [layers(0.2, [thud(190, 84, 0.18), 1.3], [run(next, wood(), 'd4', 0, 0, 0.14), 1.2]), 1.1, 0.24, -0.4],
        [clang(3140, [[1, 1, 0.16], [2.32, 0.5, 0.08]], 0.24), 0.45, 0.33, -0.8],
        [layers(1.3, [run(next, glass(0.02), 'g4+b4+d5+g5', 0, 0.7, 1.2), 1], [run(next, handBell(0.6), 'g5 d6', 0.05, 0, 0.9), 0.55], [run(next, pluck({ bright: 0.5, fade: 0.7 }), 'g3+d4', 0, 0.3, 0.7), 0.5]), 0.95, BEATS.thisWayUp.blows[0], -0.3],
        [swish(next, 0.48, 500, 2800, 0.8, 1.2), 0.9, 0.44, across(0.48, -0.4, 0.6)],
        ...[0.92, 1.09, 1.26].map((at, i) => [layers(0.55, [swell(fire(next, 0.5, { roar: 1300 - i * 160, crackle: 34 }), 0.03, 1, 1.6), 1.3], [boom(next, 0.4, { from: 210 - i * 18, to: 62, dirt: 1.1 }), 1.1]), 1.05, at, 0.2 + i * 0.35] as const),
      ],
    },
  },

  // click, click, click, gone. And there is always a boot
  wholeLine: {
    rise: {
      length: 0.9, gain: 0.5, room: 0.15,
      make: (next) => [
        [series(0.3, [0, 0.1, 0.2], (i) => layers(0.09, [clicks(next, 0.08, [0, 0.022], 620 + i * 130), 1.4], [clang(410 + i * 60, [[1, 0.7, 0.05], [2.6, 0.4, 0.03]], 0.08), 0.6])), 1.1, 0, -0.8],
        [series(0.56, pace(30, 0.008, 1.05), (i) => clicks(next, 0.02, [0], 3100 - i * 58), (i) => 1 - i * 0.02), 0.9, 0.3, across(0.5, -0.8, 0.9)],
        [swish(next, 0.55, 600, 3900, 0.45, 2.6), 1.1, 0.3, across(0.5, -0.8, 0.9)],
        [sweep('saw', 180, 1240, 0.5, 0.05), 0.12, 0.3, across(0.5, -0.8, 0.9)],
      ],
    },
    strike: {
      length: 1.8, gain: 0.3, room: 0.18, hall: 1.2,
      make: (next) => [
        [swish(next, 0.2, 2600, 700, 0.7, 2), 1, 0, across(0.2, 0.9, 0)],
        [layers(0.3, [plop(330, 0.2), 1.6], [bubbles(next, 5, 0.26, 500, 1300), 0.7, 0.05]), 1, 0.12, -0.3],
        [series(0.36, [0.1, 0.16, 0.22], (i) => creak(next, 0.12, path([0, 70], [0.12, 130 + i * 30]), path([0, 900], [0.12, 1700]), 0.03)), 0.7, 0.06, 0.5],
        // tight
        [layers(0.5, [run(next, pluck({ bright: 1, fade: 0.5 }), 'd3+a3', 0, 0.3, 0.45), 1.4], [clang(1180, [[1, 0.8, 0.2], [1.52, 0.6, 0.14], [2.9, 0.3, 0.06]], 0.4), 0.5]), 0.9, 0.42],
        [grow(arc(next, 0.24, { low: 0.4, high: 1.8, rate: 52 }), 1.5), 0.8, 0.46, across(0.24, -0.9, 0.7)],
        ...BEATS.wholeLine.blows.map((at, i) => [layers(0.45,
          [arc(next, 0.32, { low: 0.35, high: 1.4, rate: 33 + i * 9 }), 1],
          [boom(next, 0.36, { from: 250, to: 66 - i * 5, dirt: 1.4, grit: 2 }), 1.3],
          [buzz(next, 0.28, () => 118), 0.4]), 1.1, at, 0.1 + i * 0.35] as const),
        // home again, boot and all
        [series(0.4, pace(24, 0.026, 0.95), (i) => clicks(next, 0.03, [0], 760 + i * 95)), 0.95, 1.2, across(0.36, 0.8, -0.8)],
        [grow(sweep('saw', 240, 1500, 0.36, 0.1), 1.4), 0.22, 1.2, across(0.36, 0.8, -0.8)],
        [layers(0.22, [thud(170, 74, 0.2), 1.3], [clang(520, [[1, 0.7, 0.16], [2.76, 0.4, 0.08]], 0.2), 0.7]), 1, 1.56, -0.8],
      ],
    },
  },

  // it ticks, it stops, it thinks better of it
  onceMoreFromTheTop: {
    rise: {
      length: 0.9, gain: -1.5, room: 0.4, hall: 2,
      make: (next) => [
        [tick(next, 'a4'), 1, 0.02, 0.6],
        [tick(next, 'e4'), 1.1, 0.3, -0.6],
        [tick(next, 'd4'), 0.9, 0.52, 0],
        [series(0.5, [0.08, 0.36], (i) => swish(next, 0.16, 1500 - i * 300, 800, 0.5, 0.8)), 0.4],
        [ease(tune(next, flute(0.4), 'a5', [0], 0.3, 0.36), 0.12, 0.2), 0.12, 0.52],
      ],
    },
    strike: {
      length: 1.8, room: 0.35, hall: 1.9, dark: 0.3,
      make: (next) => [
        [reversed(run(next, harp(), 'd6 a5 f#5 d5 a4 f#4 d4', 0.055, 0.2, 0.52)), 1.1, 0, across(0.5, 0.8, -0.6)],
        [reversed(tick(next, 'e4')), 0.8, 0.04, -0.6],
        [grow(hiss(next, 'band', path([0, 3000], [0.5, 800]), 0.5, { q: 1.6, hold: 0.5 }), 1.6), 0.9, 0, across(0.5, 0.8, -0.6)],
        // not a cuckoo
        [layers(0.14, [run(next, wood(), 'a4 d5', 0.04, 0, 0.12), 1], [creak(next, 0.1, () => 90, 1500, 0.02), 0.4]), 0.8, 0.46],
        [gainCurve(sweep('triangle', 196, 392, 0.4, 0.01), (t) => (0.5 + 0.5 * Math.cos(TAU * 15 * t)) * Math.exp(-5 * t)), 0.9, 0.52],
        [layers(1.2, [run(next, towerBell(0.7), 'd4', 0, 0, 1.2), 0.8], [run(next, musicBox(), 'd5+f#5+a5', 0, 0.4, 1), 1]), 0.85, 0.52, 0.1],
        [layers(1, [run(next, harp(), 'd4 a4 d5 f#5 a5 d6', 0.05, 0.4, 0.95), 1], [run(next, handBell(0.6), 'a5+d6', 0, 0, 0.9), 0.6, 0.02], [run(next, taiko(), 'd3', 0, 0, 0.4), 0.5]), 1.1, BEATS.onceMoreFromTheTop.blows[0], -0.3],
        [layers(0.3, [run(next, shaker(), 'c5 c5 c5', 0.08, 0, 0.28), 0.6], [run(next, chime(0.4), 'f#6', 0, 0, 0.3), 0.4]), 0.6, 1.08, -0.5],
        [tick(next, 'a4'), 0.8, 1.24, 0.5],
        [tick(next, 'e4'), 0.7, 1.5, -0.5],
        [scatter(next, 8, 0.7, 2400, 5200, 0.03), 0.14, 0.9],
      ],
    },
  },
} satisfies Record<string, Ultimate>
