import { filter, gainCurve, osc, seconds, TAU, type Random } from '../../engine/dsp.ts'
import { snare, wood } from '../../engine/drums.ts'
import { brass, celesta, chime, choir, flute, glass, handBell, marimba, musicBox, pad, reed, towerBell } from '../../engine/instruments.ts'
import { arc, boom, breaker, cannon, clicks, creak, cry, ease, fire, gale as wind, grow, hum, pace, plop, rain, rubble, series, shing, sizzle, squelch, swish, tune } from '../foley.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from '../kit.ts'
import { BEATS } from './beats.ts'
import { across, type Ultimate } from './stage.ts'

/** A crust that meets cold air. */
const crust = (next: Random, length: number, count: number) => scatter(next, count, length, 1500, 5200, 0.02)

/** A cough behind the back of a hand. */
const ahem = (next: Random, tone: number) => ease(cry(next, 0.13, path([0, tone], [0.13, tone * 0.7]), path([0, 1200], [0.13, 700]), { breath: 1.2 }), 0.008, 0.06)

/** Teeth, a good many of them. */
const shiver = (next: Random, length: number, rate: number, tone: number) =>
  series(length, pace(Math.floor((length - 0.04) * rate), 1 / rate, 1), (i) => clang(tone * (i % 2 ? 1.12 : 1), [[1, 1, 0.018], [2.7, 0.5, 0.01]], 0.03), () => 0.6 + next() * 0.4)

/** Turned with one finger. */
const dial = (next: Random, count: number) =>
  layers(0.24, [clicks(next, 0.24, pace(count, 0.026, 1), 1900), 0.8], [ease(sweep('saw', 240, 330, 0.22, 0.05), 0.02, 0.05), 0.12])

/** Two small gongs and a hammer that cannot stop. */
const ringing = (length: number, tone: number) =>
  ease(gainCurve(layers(length, ...[1, 1.26].map((step) => [clang(tone * step, [[1, 1, 2], [2.76, 0.4, 1]], length)] as const)), (t) => 0.55 + 0.45 * Math.sin(TAU * 24 * t)), 0.004, 0.05)

/** Pots, lids and a bucket on their way down. */
const crockery = (next: Random, length: number, times: readonly number[]) =>
  series(length, times, (i) => layers(0.36,
    [clang([640, 910, 470, 1180, 760, 560][i % 6]!, [[1, 0.8, 0.12], [1.83, 0.6, 0.09], [2.9, 0.4, 0.05]], 0.34), 1],
    [run(next, wood(), ['g4', 'd4', 'a4'][i % 3]!, 0, 0, 0.14), 0.7]), (i) => 1 - i * 0.07)

/** A lid that cannot decide to lie down. */
const wobbling = (length: number) =>
  series(length, pace(16, 0.075, 0.9), (i) => clang(820 + i * 22, [[1, 0.8, 0.06], [2.4, 0.4, 0.03]], 0.09), (i) => 1 - i * 0.045)

const quack = (next: Random, length: number, tone: number) =>
  ease(cry(next, length, path([0, tone * 0.94], [length * 0.3, tone * 1.06], [length, tone * 0.84]), path([0, 900], [length * 0.4, 1500], [length, 800]), { rough: 0.5, rate: 46 }), 0.012, 0.05)

const woof = (next: Random, tone: number) =>
  layers(0.32,
    [ease(cry(next, 0.24, path([0, tone * 0.9], [0.07, tone * 1.35], [0.24, tone * 0.75]), path([0, 420], [0.08, 980], [0.24, 420]), { breath: 0.2 }), 0.01, 0.09), 1.2],
    [thud(tone * 1.2, tone * 0.55, 0.16), 0.7])

/** Falls in, and rings where it lies. */
const fallenStar = (next: Random, notes: string, from: number) =>
  layers(0.75,
    [ease(sweep('sine', from, from * 0.3, 0.13, 0.03), 0.01, 0.03), 0.35],
    [boom(next, 0.34, { from: 240, to: 78, dirt: 0.8, tone: 2200 }), 1.1, 0.1],
    [run(next, chime(1), notes, 0.03, 0, 0.6), 0.55, 0.1],
    [scatter(next, 14, 0.4, 2400, 6200, 0.08), 0.35, 0.13])

const lampOut = (next: Random, note: string) =>
  layers(0.5, [run(next, glass(0.02), note, 0, 0.05, 0.45), 0.7], [run(next, celesta(0.5), note, 0, 0, 0.45), 0.4], [hiss(next, 'high', 3200, 0.05), 0.3, 0.05])

// up, a trip over the last one, and out by the window
const SONG = ['d5', 'g5', 'a5', 'd6', 'b5', 'a5', 'd6', 'e6', 'g6+d6'] as const

export const arrivals = {
  // it goes up, somebody opens the door, supper
  outOfTheOven: {
    rise: {
      length: 0.85, room: 0.12,
      make: (next) => [
        [grow(hum(0.85, path([0, 98], [0.85, 165]), 0.35), 0.8), 0.28],
        [grow(fire(next, 0.85, { roar: 380, crackle: 20, flicker: 8 }), 1.1), 0.8],
        ...[0.1, 0.3, 0.48, 0.63, 0.76].map((at, i) => [squelch(next, 0.13, 420 + i * 90, 700 + i * 120), 0.9 + i * 0.1, at, i % 2 ? 0.4 : -0.4] as const),
      ],
    },
    strike: {
      length: 1.8, room: 0.2, hall: 1.2, dark: 0.5,
      make: (next) => [
        [creak(next, 0.2, path([0, 50], [0.2, 130]), path([0, 420], [0.2, 760]), 0.05), 0.8, 0, -0.3],
        [clang(290, [[1, 0.8, 0.3], [2.1, 0.5, 0.16], [3.3, 0.3, 0.08]], 0.5), 0.7, 0.14, -0.3],
        [swell(fire(next, 0.9, { roar: 1500, crackle: 26 }), 0.1, 1, 1.4), 1.3, BEATS.outOfTheOven.blows[0], across(0.8, -0.3, 0.6)],
        [boom(next, 0.8, { from: 170, to: 46, dirt: 1 }), 1.4, BEATS.outOfTheOven.blows[0]],
        [crust(next, 1.1, 60), 0.4, 0.5, across(1, 0.5, -0.5)],
        [tune(next, handBell(0.8), 'd5 d5 g5', [0.72, 0.84, 0.98], 0, 1.8), 0.35, 0, 0.3],
        [ease(tune(next, reed(0.1), 'g3+b3+d4+g4', [0.6], 0.9, 1.7), 0.05, 0.4), 0.55],
      ],
    },
  },

  // excuse me, says somebody, and you cannot see him any more
  smokeBreak: {
    rise: {
      length: 0.8, room: 0.2, gain: -0.5,
      make: (next) => [
        [ahem(next, 175), 0.9, 0, -0.3],
        [ahem(next, 150), 1.1, 0.17, -0.3],
        [grow(hiss(next, 'band', path([0, 500], [0.42, 1700]), 0.42, { hold: 0.42, attack: 0.1, q: 2.2 }), 1), 1.1, 0.36, across(0.42, 0.7, -0.3)],
        [grow(sizzle(next, 0.4, 2800), 0.8), 0.35, 0.38, -0.3],
      ],
    },
    strike: {
      length: 1.8, room: 0.3, hall: 1.6, dark: 0.75, gain: -0.5,
      make: (next) => [
        [thud(120, 58, 0.3), 1, BEATS.smokeBreak.blows[0]],
        [swell(hiss(next, 'band', path([0, 1500], [0.2, 900], [1.4, 330]), 1.4, { hold: 1.4, attack: 0.05, q: 0.9 }), 0.16, 1, 1.3), 1.7, 0.06, across(1.2, -0.6, 0.7)],
        [swell(hiss(next, 'low', path([0, 700], [1.5, 220]), 1.5, { hold: 1.5, attack: 0.1 }), 0.4, 1, 1.2), 1.1, 0.06, across(1.4, 0.7, -0.6)],
        [ease(tune(next, reed(0.06), 'bb3+d4+f4 a3+c4+e4', [0.12, 0.66], 0.42, 1.5), 0.05, 0.3), 0.5],
        // the match, for later
        [hiss(next, 'band', path([0, 2600], [0.09, 4400]), 0.1, { q: 1.2, attack: 0.02 }), 0.8, 1.16, -0.5],
        [swell(fire(next, 0.3, { roar: 1800, crackle: 40 }), 0.05, 1, 1.6), 0.6, 1.25, -0.5],
        [clang(2100, [[1, 0.6, 0.04], [1.6, 0.4, 0.02]], 0.08), 0.35, 1.5, 0.2],
      ],
    },
  },

  // a hill sits down on it
  nothingHappened: {
    rise: {
      length: 0.9, gain: -3, room: 0.3, hall: 1.6,
      make: (next) => [
        [ease(cry(next, 0.9, () => 98, path([0, 300], [0.6, 460], [0.9, 420]), { wave: 'triangle', breath: 0.05 }), 0.25, 0.06), 1],
        [ease(gainCurve(osc(seconds(0.8), 'thin', 392, 1, 0), (t) => 0.6 + 0.4 * Math.sin(TAU * 29 * t)), 0.4, 0.05), 0.07, 0.1, across(0.8, -0.8, 0.8)],
        [series(0.7, [0, 0.24, 0.48], () => hiss(next, 'band', 1500, 0.07, { q: 1.2, attack: 0.01 })), 0.4, 0.1, 0.2],
      ],
    },
    strike: {
      length: 1.8, gain: -3.5, room: 0.35, hall: 1.9, dark: 0.6,
      make: (next) => [
        [ease(tune(next, pad(900, 0.2), 'g2+d3+g3+b3', [0], 1.4, 1.8), 0.15, 0.5), 0.8],
        [ease(cry(next, 1.5, () => 98, path([0, 420], [0.8, 520], [1.5, 380]), { wave: 'triangle' }), 0.1, 0.6), 0.5, 0.1],
        [thud(130, 52, 0.4), 1.2, BEATS.nothingHappened.blows[0]],
        [rubble(next, 0.6, 16, { low: 120, high: 420 }), 0.4, BEATS.nothingHappened.blows[0], 0.2],
        [hiss(next, 'low', path([0, 900], [0.5, 260]), 0.55, { attack: 0.02 }), 0.6, BEATS.nothingHappened.blows[0]],
        [tune(next, marimba(1), 'd4 g4 b4 d5 g5', [0.5, 0.68, 0.86, 1.04, 1.22], 0, 1.8, (i) => 0.9 - i * 0.12), 0.6],
        [swell(hiss(next, 'band', 1900, 0.9, { hold: 0.9 }), 0.4, 1.5), 0.14, 0.7, across(0.9, 0.8, -0.8)],
      ],
    },
  },

  // it begins as a word
  oneLongBrrr: {
    rise: {
      length: 0.7, room: 0.25,
      make: (next) => [
        [grow(hiss(next, 'band', path([0, 1700], [0.7, 3600]), 0.7, { hold: 0.7, attack: 0.05, q: 1.6 }), 0.7), 0.5, 0, across(0.7, -0.7, 0.2)],
        [shiver(next, 0.26, 21, 1500), 0.5, 0.08, -0.4],
        [shiver(next, 0.26, 25, 1700), 0.7, 0.4, 0.2],
      ],
    },
    strike: {
      length: 1.75, room: 0.28, hall: 1.4, dark: 0.2,
      make: (next) => [
        [grow(ease(cry(next, 0.64, path([0, 210], [0.64, 330]), path([0, 700], [0.64, 1500]), { rough: 0.95, rate: 21, breath: 0.3 }), 0.02, 0.03), 0.5), 1.1, 0, across(0.64, -0.8, 0.8)],
        [shiver(next, 0.66, 27, 1900), 0.45, 0, across(0.66, 0.8, -0.8)],
        [shing(next, 1180, 0.9), 0.8, BEATS.oneLongBrrr.blows[0]],
        [boom(next, 0.6, { from: 190, to: 56, tone: 2600 }), 1.2, BEATS.oneLongBrrr.blows[0]],
        [hiss(next, 'high', path([0, 3600], [0.8, 2300]), 0.8, { attack: 0.004 }), 0.4, BEATS.oneLongBrrr.blows[0]],
        [ease(shiver(next, 0.7, 17, 1300), 0.01, 0.5), 0.35, 0.92, 0.3],
        [ease(tune(next, glass(0.05), 'c#5+g5 b4+f#5', [0.68, 1.05], 0.4, 1.7), 0.05, 0.4), 0.4],
      ],
    },
  },

  // four notes that went wrong, and how they go in the water
  asItShouldHaveGone: {
    rise: {
      length: 0.85, gain: -1.5, room: 0.4, hall: 1.8,
      make: (next) => [
        [tune(next, flute(0.12), 'd5 g5 g#5 eb5', [0, 0.17, 0.34, 0.54], 0.13, 0.85), 1, 0, -0.4],
        [plop(520, 0.2), 0.6, 0.7, 0.3],
        [grow(reversed(run(next, glass(0.05), 'd4+a4', 0, 0.2, 0.5)), 0.7), 0.4, 0.35],
      ],
    },
    strike: {
      length: 1.8, gain: -1, room: 0.42, hall: 2, dark: 0.45,
      make: (next) => [
        [ease(reversed(tune(next, glass(0.03), 'd5+a5', [0], 0.1, 0.24)), 0.01, 0.01), 0.7],
        [tune(next, flute(0.08), 'd5 g5 a5 e5 d5', [0.1, 0.27, 0.44, 0.61, 0.84], 0.15, 1.6), 0.9, 0, -0.5],
        // the one in the water, a moment later
        [filter(tune(next, choir('oo', 0.05), 'd4 g4 a4 e4 d4', [0.22, 0.39, 0.56, 0.73, 0.96], 0.17, 1.8), 'low', 1600), 0.9, 0, 0.5],
        [boom(next, 0.5, { from: 200, to: 66, dirt: 0.6, tone: 1200 }), 0.9, BEATS.asItShouldHaveGone.blows[0], 0.3],
        [breaker(next, 0.9, 0.12, 0.8), 0.5, 0.05],
        [run(next, harp(), 'd4 a4 d5 g5', 0.05, 0.3, 1), 0.9, BEATS.asItShouldHaveGone.blows[1]],
        [ease(tune(next, pad(1500, 0.15), 'g3+d4+a4', [0.7], 0.8, 1.8), 0.1, 0.4), 0.7],
      ],
    },
  },

  // it was asleep. Somebody has knocked on the window
  whoWokeMeUp: {
    rise: {
      length: 0.85, room: 0.3, hall: 1.4, gain: 0.5,
      make: (next) => [
        [filter(ease(cry(next, 0.5, path([0, 66], [0.4, 84], [0.5, 70]), path([0, 240], [0.4, 520], [0.5, 300]), { rough: 0.9, rate: 17, breath: 0.5 }), 0.15, 0.06), 'low', 900), 1.1],
        ...[0.52, 0.62].map((at) => [clang(610, [[1, 0.8, 0.12], [2.1, 0.5, 0.07]], 0.2), 0.8, at, 0.5] as const),
        [clang(98, [[1, 1, 0.3], [2.4, 0.5, 0.1]], 0.1), 1, 0.74],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.4, hall: 2, dark: 0.8,
      make: (next) => [
        [run(next, towerBell(0.9), 'd3', 0, 0, 1.7), 1.2, BEATS.whoWokeMeUp.blows[0]],
        [boom(next, 1.2, { from: 130, to: 34, grit: 4, dirt: 0.8, tone: 700 }), 1.4, BEATS.whoWokeMeUp.blows[0]],
        [ease(cry(next, 0.6, path([0, 90], [0.15, 170], [0.6, 74]), path([0, 260], [0.2, 760], [0.6, 260]), { rough: 0.6, rate: 22 }), 0.03, 0.25), 1, 0.06],
        [breaker(next, 1.1, 0.16, 0.6), 0.7, 0.05],
        [bubbles(next, 16, 1.2, 160, 760), 0.55, 0.45, across(1.2, -0.5, 0.5)],
        // and back to bed
        [ease(cry(next, 0.5, path([0, 150], [0.15, 190], [0.5, 80]), path([0, 300], [0.2, 620], [0.5, 260]), { wave: 'triangle', breath: 0.3 }), 0.12, 0.2), 0.5, 1.24],
      ],
    },
  },

  // pillows, the big blanket, and not another word
  everyoneToBed: {
    rise: {
      length: 0.9, gain: -1, room: 0.18,
      make: (next) => [
        ...[0, 0.17, 0.34].map((at, i) => [layers(0.18, [hiss(next, 'low', 1300 - i * 160, 0.14, { attack: 0.004 }), 1.3], [thud(170, 90, 0.1), 0.7]), 1, at, i * 0.5 - 0.5] as const),
        [ease(cry(next, 0.42, path([0, 330], [0.16, 520], [0.42, 210]), path([0, 500], [0.18, 1200], [0.42, 420]), { wave: 'triangle', breath: 0.5 }), 0.08, 0.1), 0.8, 0.46],
        [grow(swish(next, 0.4, 300, 900, 0.9, 0.8), 1), 0.7, 0.5],
      ],
    },
    strike: {
      length: 1.8, gain: -3, room: 0.3, hall: 1.8, dark: 0.75,
      make: (next) => [
        [swish(next, 0.4, 1000, 300, 0.45, 0.7), 1.1, 0, across(0.4, -0.7, 0.4)],
        [layers(0.6, [hiss(next, 'low', path([0, 1100], [0.5, 200]), 0.55, { attack: 0.012 }), 1.6], [thud(120, 52, 0.4), 1.2]), 1, BEATS.everyoneToBed.blows[0]],
        [tune(next, musicBox(), 'a5 f#5 d5 e5 d5 a4', [0.34, 0.5, 0.68, 0.88, 1.12, 1.42], 0.1, 1.8, (i) => 1 - i * 0.09), 0.7, 0, 0.3],
        [ease(tune(next, choir('oo', 0.2), 'd4+f#4+a4 b3+d4+g4', [0.3, BEATS.everyoneToBed.blows[1]], 0.6, 1.8), 0.1, 0.4), 0.9],
        [clicks(next, 0.05, [0, 0.02], 700), 0.5, BEATS.everyoneToBed.blows[1], -0.6],
        [thud(92, 58, 0.3), 0.9, BEATS.everyoneToBed.blows[1]],
        [scatter(next, 9, 0.9, 2600, 5200, 0.14), 0.12, 0.8],
      ],
    },
  },

  // somebody picks up, and it is for all of you
  wrongNumber: {
    rise: {
      length: 0.75, room: 0.1,
      make: (next) => [
        [dial(next, 7), 1, 0, -0.3],
        [dial(next, 5), 1, 0.24, 0.1],
        [grow(hum(0.42, () => 110, 0.8), 0.7), 0.5, 0.33],
        [ringing(0.24, 880), 0.6, 0.5, 0.3],
      ],
    },
    strike: {
      length: 1.75, room: 0.14, hall: 1,
      make: (next) => [
        [clicks(next, 0.08, [0, 0.03], 1100), 1.2, 0, 0.2],
        [arc(next, 0.6, { low: 0.3, high: 1.9 }), 1.2, BEATS.wrongNumber.blows[0], across(0.5, -0.9, 0.9)],
        [boom(next, 0.6, { from: 210, to: 58, grit: 3.4 }), 1.2, BEATS.wrongNumber.blows[0]],
        ...[440, 349, 523, 622, 392].map((tone, i) => [ringing(0.16, tone), 0.38, 0.4 + i * 0.13, [-0.8, 0.7, -0.4, 0.9, 0][i]] as const),
        [ease(gainCurve(hum(1.2, (t) => 110 + 1.6 * Math.sin(TAU * 6 * t), 0.9), (t) => 0.75 + 0.25 * Math.sin(TAU * 12 * t)), 0.08, 0.4), 0.5, 0.42],
        [clang(740, [[1, 0.8, 0.06], [1.6, 0.5, 0.04]], 0.1), 0.8, 1.38, 0.2],
      ],
    },
  },

  // out, out, out, sharp. It has not breathed since
  thereYouAre: {
    rise: {
      length: 0.9, room: 0.15,
      make: (next) => [
        ...[0, 0.15, 0.3].map((at, i) => [layers(0.16, [swish(next, 0.12, 900 + i * 400, 2300 + i * 500, 0.7, 2), 0.7], [clang(900 + i * 260, [[1, 0.8, 0.05], [2.76, 0.4, 0.03]], 0.09), 0.8, 0.1]), 1, at, -0.4 + i * 0.2] as const),
        [gainCurve(filter(osc(seconds(0.44), 'saw', 100, 1, 0, path([0, 0.9], [0.44, 1.2])), 'low', 620), (t) => (0.5 + 0.5 * Math.sin(TAU * 23 * t)) * Math.min(1, t / 0.1) * Math.min(1, (0.44 - t) / 0.04)), 0.7, 0.44],
        [grow(osc(seconds(0.4), 'sine', 1760, 1, 0, (t) => 1 + 0.03 * Math.cos(TAU * 5 * t) * (1 - t / 0.4)), 0.8), 0.22, 0.48],
      ],
    },
    strike: {
      length: 1.8, gain: 0.5, room: 0.35, hall: 1.8, dark: 0.3,
      make: (next) => [
        ...[0, 0.07, 0.14].map((at, i) => [clang(1980 + i * 330, [[1, 0.8, 0.12], [2.76, 0.3, 0.05]], 0.2), 0.45, at, i * 0.7 - 0.2] as const),
        [cannon(next, 0.8, 0.6), 1.4, BEATS.thereYouAre.blows[0], 0.2],
        [hiss(next, 'band', path([0, 6200], [0.35, 900]), 0.4, { q: 1.6, attack: 0.002 }), 1, BEATS.thereYouAre.blows[0], across(0.3, -0.2, 0.9)],
        [shing(next, 1480, 1), 0.5, 0.36, 0.7],
        [ease(tune(next, brass(1700), 'd4+a4+d5', [0.42], 0.6, 1.4), 0.03, 0.4), 0.5],
        [clicks(next, 0.4, [0, 0.12, 0.24], 1500), 0.4, 1.28, -0.4],
      ],
    },
  },

  // nine notes, and where has it gone
  theWholeSong: {
    rise: {
      length: 0.6, room: 0.2,
      make: (next) => [
        [grow(hiss(next, 'band', path([0, 1200], [0.3, 3200]), 0.3, { hold: 0.3, attack: 0.05, q: 2 }), 1), 0.7],
        [tune(next, flute(0.25), 'd5 e5 f#5 a5', [0.32, 0.39, 0.46, 0.53], 0.04, 0.6, (i) => 0.6 + i * 0.14), 1, 0, across(0.6, -0.8, 0.3)],
        [series(0.6, [0.32, 0.46], () => hiss(next, 'high', 4200, 0.03)), 0.25],
      ],
    },
    strike: {
      length: 1.8, gain: 1, room: 0.2, hall: 1.2, dark: 0.2,
      make: (next) => [
        ...BEATS.theWholeSong.blows.map((at, i) => [layers(0.42,
          [run(next, flute(0.22), SONG[i]!, 0, i === 8 ? 0.26 : 0.07, 0.4), 1.2],
          [run(next, snare(), 'c4', 0, 0, 0.12), 0.5],
          [boom(next, 0.16, { from: 260, to: 120, dirt: 0.5, tone: 2600 }), 0.8]), 0.95 + (i === 8 ? 0.35 : 0), at, ((i * 5) % 9) / 4.5 - 0.9] as const),
        // it laughs from somewhere else
        [series(0.3, [0, 0.075, 0.15], (i) => ease(cry(next, 0.055, path([0, 1300 - i * 90], [0.055, 1040 - i * 80]), 2200, { wave: 'triangle', breath: 0.6 }), 0.005, 0.02)), 0.6, 1.3, 0.8],
        [swish(next, 0.4, 900, 4200, 0.4, 2), 0.35, 1.05, across(0.4, 0, 1)],
      ],
    },
  },

  // it has brought them back. Three of them
  throwItAgain: {
    rise: {
      length: 0.75, room: 0.45, hall: 1.8,
      make: (next) => [
        [series(0.36, [0, 0.11, 0.22], () => hiss(next, 'band', 1300, 0.07, { q: 1, attack: 0.025 })), 0.6, 0, -0.3],
        [woof(next, 150), 1, 0.3, -0.3],
        [grow(sweep('sine', 520, 2300, 0.32, 0.1), 0.6), 0.25, 0.43, across(0.32, -0.3, 0.7)],
        [scatter(next, 8, 0.3, 2800, 5600, 0.08), 0.2, 0.45, 0.5],
      ],
    },
    strike: {
      length: 1.8, room: 0.42, hall: 2.2, dark: 0.35,
      make: (next) => [
        ...BEATS.throwItAgain.blows.map((at, i) => [fallenStar(next, ['d6 a5', 'f#6 d6', 'a6 d6'][i]!, 2600 + i * 500), 1, at - 0.1, [-0.7, 0.7, 0][i]] as const),
        [ease(tune(next, brass(1500), 'd4+f#4 a4+d5', [0.86, 1.02], 0.4, 1.7), 0.04, 0.3), 0.45],
        [woof(next, 178), 0.9, 1.06, -0.3],
        [filter(woof(next, 178), 'low', 900), 0.45, 1.42, 0.8],
      ],
    },
  },

  // one proud note, a clatter, and the same note
  meantToDoThat: {
    rise: {
      length: 0.8, room: 0.1,
      make: (next) => [
        [quack(next, 0.24, 262), 1, 0, -0.3],
        [tune(next, brass(2400), 'g4 d5', [0.04, 0.16], 0.1, 0.4), 0.35, 0, -0.3],
        [series(0.4, pace(7, 0.062, 0.92), () => layers(0.05, [thud(240, 130, 0.04), 1], [hiss(next, 'band', 1900, 0.02), 0.5]), (i) => 0.6 + i * 0.07), 0.9, 0.34, across(0.4, -0.7, 0.3)],
        [grow(sweep('triangle', 300, 900, 0.22, 0.05), 1), 0.4, 0.57],
      ],
    },
    strike: {
      length: 1.8, room: 0.14, hall: 1,
      make: (next) => [
        [layers(0.6, [squelch(next, 0.3, 900, 260), 1.1], [boom(next, 0.5, { from: 220, to: 60, dirt: 1.1, tone: 2400 }), 1.4], [hiss(next, 'band', 1400, 0.05, { attack: 0.001 }), 1.6]), 1.2, BEATS.meantToDoThat.blows[0]],
        [rain(next, 0.6, 70, { low: 900, high: 3600, share: (t) => 1 - t / 0.6 }), 0.5, 0.2],
        [crockery(next, 0.95, [0, 0.1, 0.17, 0.3, 0.37, 0.52]), 0.75, 0.36, across(0.6, -0.2, 0.9)],
        [wobbling(0.7), 0.4, 0.92, 0.8],
        [quack(next, 0.2, 262), 0.75, 1.5, -0.2],
      ],
    },
  },

  // saved up, and spent on you
  fullPouch: {
    rise: {
      length: 0.75, room: 0.08,
      make: (next) => [
        ...[73.4, 98, 110, 146.8, 196].map((tone, i) => [ease(hum(0.11, () => tone, 0.8), 0.006, 0.03), 0.8 + i * 0.08, i * 0.135] as const),
        ...[0.1, 0.24, 0.37, 0.51, 0.65].map((at, i) => [hiss(next, 'high', 3000 + i * 500, 0.022, { attack: 0.001 }), 0.5, at, i % 2 ? 0.5 : -0.5] as const),
        [grow(arc(next, 0.2, { low: 0.6, high: 1.6 }), 1), 0.3, 0.55],
      ],
    },
    strike: {
      length: 1.8, gain: -1.5, room: 0.2, hall: 1.2,
      make: (next) => [
        [hiss(next, 'high', 2700, 0.03, { attack: 0.0005 }), 1.4],
        [arc(next, 0.3, { low: 0.5, high: 1.7 }), 0.7, 0.02, across(0.3, 0.6, -0.6)],
        [boom(next, 0.6, { from: 160, to: 62, dirt: 0.5 }), 1, BEATS.fullPouch.blows[0]],
        [ease(tune(next, pad(2200, 0.06), 'd3+a3+d4+f#4', [0.12], 0.4, 1), 0.03, 0.3), 0.45],
        [tune(next, marimba(1), 'd4 f#4 a4 d5 f#5 a5', pace(6, 0.07, 1, BEATS.fullPouch.blows[0]), 0, 1.4), 1.2, 0, -0.3],
        [tune(next, marimba(1), 'g3+d4 g4 b4 d5 g5', pace(5, 0.115, 1, BEATS.fullPouch.blows[1]), 0, 1.8), 1.2, 0, 0.3],
        [ease(tune(next, pad(3000, 0.05), 'g3+d4+g4+b4', [BEATS.fullPouch.blows[1]], 0.5, 1.8), 0.02, 0.4), 0.45],
        [run(next, handBell(0.8), 'g5+d6', 0, 0, 1), 0.5, BEATS.fullPouch.blows[1]],
        [series(1, pace(8, 0.115, 1), () => ease(hum(0.07, () => 98, 0.7), 0.005, 0.02), (i) => 1 - i * 0.1), 0.7, BEATS.fullPouch.blows[1]],
      ],
    },
  },

  // two strokes on the bell, the string is drawn, one lamp stays on
  closingTime: {
    rise: {
      length: 0.9, room: 0.55, hall: 2.4, dark: 0.5,
      make: (next) => [
        [grow(wind(next, 0.9, path([0, 180], [0.9, 420]), 3, 0.15), 0.8), 1.1, 0, across(0.9, -0.8, 0.8)],
        [grow(ease(cry(next, 0.9, path([0, 69], [0.5, 82], [0.9, 78]), path([0, 260], [0.9, 640]), { breath: 0.2 }), 0.2, 0.04), 0.4), 0.9],
        [tune(next, handBell(0.9), 'd5 d5', [0.12, 0.42], 0, 0.9), 0.6, 0, 0.3],
        ...['a6', 'e6', 'b6', 'd6'].map((note, i) => [run(next, glass(0.03), note, 0, 0.1, 0.4), 0.16, 0.1 + i * 0.19, Math.sin(i * 2.4) * 0.9] as const),
      ],
    },
    strike: {
      length: 1.8, room: 0.5, hall: 2.6, dark: 0.7,
      make: (next) => [
        [grow(swish(next, 0.4, 2600, 260, 0.9, 1.2), 0.7), 1.3, 0, across(0.4, 0.8, 0)],
        [creak(next, 0.34, path([0, 60], [0.34, 190]), path([0, 900], [0.34, 1500]), 0.02), 0.25, 0.04, 0.2],
        [boom(next, 1.2, { from: 165, to: 46, grit: 3.6, dirt: 0.8, tone: 1300 }), 1.1, BEATS.closingTime.blows[0]],
        [run(next, towerBell(1), 'd3', 0, 0, 1.4), 1.1, BEATS.closingTime.blows[0]],
        [ease(tune(next, choir('oo', 0.08), 'd4+a4+e5', [BEATS.closingTime.blows[0]], 0.8, 1.4), 0.03, 0.5), 1],
        ...['a5', 'e5', 'd5', 'b4', 'a4'].map((note, i) => [lampOut(next, note), 0.9 - i * 0.05, 0.58 + i * 0.15, [-0.8, 0.6, -0.3, 0.9, 0][i]] as const),
        [run(next, glass(0.08), 'd6', 0, 0.2, 0.5), 0.35, 1.36],
      ],
    },
  },
} as const satisfies Record<string, Ultimate>
