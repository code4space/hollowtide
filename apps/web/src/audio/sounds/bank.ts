import { add, drive, envelope, filter, gainCurve, noise, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { gust, shaker, surf, wood } from '../engine/drums.ts'
import { bass, brass, chime, choir, flute, glass, handBell, lead, marimba, musicBox, pad, pulse, towerBell } from '../engine/instruments.ts'
import type { SoundName } from '../names.ts'
import { blows } from './blows.ts'
import { captain } from './captain.ts'
import { catching } from './catching.ts'
import { controls } from './controls.ts'
import { cook, type Recipe } from './cook.ts'
import { defeats } from './defeats.ts'
import { encounter } from './encounter.ts'
import { growing, rites, trials } from './growth.ts'
import { mate } from './mate.ts'
import { mill } from './mill.ts'
import { orrery } from './orrery.ts'
import { plans } from './plans.ts'
import { shore } from './shore.ts'
import { skills } from './skills.ts'
import { sleepers } from './sleepers/index.ts'
import { stair } from './stair.ts'
import { grow } from './foley.ts'
import { bubbles, harp, hiss, layers, path, reversed, run, scatter, sweep, thud } from './kit.ts'

const impact = (next: Random, weight = 1) =>
  drive(layers(0.32,
    [thud(210 * weight, 62, 0.26), 0.75],
    [sweep('triangle', 620 * weight, 150, 0.12), 0.8],
    [hiss(next, 'band', path([0, 2800], [0.09, 900]), 0.12, { q: 0.7 }), 1.5]), 2.2)

function growl(next: Random) {
  const length = 0.95
  const pitch = path([0, 82], [0.18, 128], [0.95, 62])
  const throat = osc(seconds(length), 'saw', 100, 0.8, 0, (t) => (pitch(t) / 100) * (1 + 0.05 * Math.sin(TAU * 31 * t)))
  osc(throat, 'square', 100, 0.4, 0.3, (t) => (pitch(t) / 201) * (1 + 0.07 * Math.sin(TAU * 23 * t)))
  noise(throat, 0.35, next)
  const mouth = filter(throat.slice(), 'band', path([0, 320], [0.22, 900], [0.95, 280]), 2.2)
  add(mouth, filter(throat, 'low', 380), 0.22)
  return envelope(drive(mouth, 3), 0.5, { attack: 0.06, release: 0.45 })
}

function zap(next: Random, length: number) {
  let target = 1
  const out = osc(seconds(length), 'saw', 1500, 1, 0, () => {
    if (next() < 0.16) target = 0.25 + next() * 1.6
    return target
  })
  return gainCurve(out, (t) => (Math.sin(TAU * 47 * t) > -0.3 ? 1 : 0.15) * (1 - t / length))
}

const scrape = (next: Random, tone: number) =>
  layers(0.17, [hiss(next, 'band', path([0, tone], [0.13, tone * 0.6]), 0.16, { q: 0.9, attack: 0.04 }), 1.2], [thud(110, 62, 0.09), 0.5, 0.05])

const bite = (next: Random, tone: number) => {
  const crunch = gainCurve(hiss(next, 'band', tone, 0.07, { q: 1.1 }), (t) => 0.45 + 0.55 * Math.sin(TAU * 58 * t) ** 2)
  return layers(0.09, [crunch, 1.3], [thud(230, 120, 0.05), 0.45])
}

/** One breath in and one out, silent at both ends, so it can loop. */
function purr(next: Random) {
  const length = 2.3
  const out = osc(seconds(length), 'saw', 52, 0.7, 0, (t) => (t < 1.15 ? 1 : 0.88))
  noise(out, 0.5, next)
  filter(out, 'band', (t) => (t < 1.15 ? 330 : 250), 0.8)
  gainCurve(out, (t) => (0.5 + 0.5 * Math.sin(TAU * 25 * t)) ** 2)
  return gainCurve(out, (t) => (t < 1.1 ? Math.sin((Math.PI * t) / 1.1) : 0.8 * Math.sin((Math.PI * Math.max(0, t - 1.18)) / 1.12)) ** 1.4 || 0)
}

export const bank: Record<SoundName, Recipe> = {
  ...encounter,
  ...catching,
  ...stair,
  ...orrery,
  ...mate,
  ...growing,
  ...trials,
  ...plans,
  ...rites,
  ...mill,
  ...controls,
  ...captain,
  ...shore,
  ...defeats,
  ...skills,
  ...sleepers,
  ...blows,
  click: { gain: -11, make: (next) => run(next, wood(), 'e6', 0, 0, 0.09) },
  tick: { gain: -19, make: (next) => run(next, wood(), 'b5', 0, 0, 0.05) },
  select: { gain: -9, make: (next) => run(next, marimba(0.5), 'a5 d6', 0.045, 0.1, 0.28) },
  page: { gain: -13, make: (next) => layers(0.2, [hiss(next, 'band', path([0, 1900], [0.09, 4200], [0.2, 2400]), 0.18, { attack: 0.05 })], [hiss(next, 'high', 4200, 0.03), 0.4, 0.11]) },
  step: { gain: -13, make: (next) => layers(0.13, [hiss(next, 'band', 950, 0.11, { attack: 0.012 })], [thud(120, 70, 0.08), 0.6]) },
  notify: { gain: -7, room: 0.25, make: (next) => run(next, handBell(0.7), 'd5 a5', 0.11, 0.3, 0.7) },
  claim: { gain: -6, room: 0.2, make: (next) => layers(0.6, [run(next, musicBox(), 'd5 g5 a5', 0.065, 0.3, 0.6)], [run(next, shaker(), 'c5', 0, 0, 0.12), 0.25, 0.13]) },
  reward: {
    gain: -5, room: 0.25,
    make: (next) => layers(0.95, [run(next, chime(1), 'd6 f#6 a6 d6', 0.07, 0.3, 0.9), 0.8], [run(next, harp(), 'd4 a4 d5 f#5', 0.05, 0.4, 0.9)]),
  },
  levelUp: {
    gain: -4, room: 0.25,
    make: (next) => layers(1.1,
      [run(next, lead(3000), 'd4 g4 a4', 0.085, 0.08, 0.5), 0.8],
      [run(next, lead(3000), 'd5', 0, 0.35, 0.6), 0.8, 0.255],
      [run(next, handBell(0.9), 'd5+f#5+a5', 0, 0.4, 0.8), 0.45, 0.255]),
  },

  hit: { gain: -3, make: (next) => impact(next) },
  crit: {
    gain: 5, room: 0.15,
    make: (next) => layers(0.6, [impact(next, 1.5)], [thud(130, 40, 0.5), 0.9], [run(next, chime(0.6), 'g5+c#6', 0, 0, 0.5), 0.45, 0.012], [hiss(next, 'high', 2600, 0.22), 0.5]),
  },
  weak: { gain: -2, room: 0.12, make: (next) => layers(0.45, [impact(next, 1.2)], [run(next, pulse(3000), 'd5 a5', 0.05, 0.07, 0.3), 0.7, 0.02]) },
  resist: { gain: -6, make: (next) => layers(0.24, [thud(150, 90, 0.18), 0.6], [sweep('triangle', 340, 190, 0.1), 0.8], [hiss(next, 'band', 620, 0.1, { q: 1.2 }), 1.4]) },
  miss: { gain: -13, make: (next) => hiss(next, 'band', path([0, 700], [0.12, 2700], [0.3, 800]), 0.3, { q: 1.8, attack: 0.1 }) },
  barrier: {
    gain: -8, room: 0.35,
    make: (next) => layers(0.8, [run(next, glass(0.04), 'd4 a4 d5', 0.07, 0.3, 0.8), 0.7], [run(next, handBell(0.5), 'd5 a5', 0.09, 0, 0.7), 0.5, 0.1], [hiss(next, 'band', path([0, 900], [0.35, 4200]), 0.45, { q: 2, attack: 0.2 }), 0.3]),
  },
  shatter: { gain: -1.5, room: 0.15, make: (next) => layers(0.75, [hiss(next, 'high', 2800, 0.16), 0.8], [scatter(next, 34, 0.72, 1500, 6800, 0.14), 0.32], [thud(260, 110, 0.12), 0.8]) },
  buff: { gain: -10, room: 0.15, make: (next) => layers(0.55, [run(next, pulse(2600), 'a4 d5 a5', 0.075, 0.12, 0.5)], [sweep('triangle', 220, 660, 0.35, 0.1), 0.35]) },
  debuff: { gain: -8, room: 0.15, make: (next) => layers(0.6, [run(next, pulse(1500), 'a4 e4 bb3', 0.085, 0.13, 0.55)], [sweep('triangle', 330, 110, 0.42, 0.05), 0.5]) },
  status: {
    gain: -8,
    make: (next) => layers(0.5, [gainCurve(sweep('square', 240, 200, 0.45, 0.03), (t) => 0.55 + 0.45 * Math.sin(TAU * 17 * t)), 0.4], [bubbles(next, 4, 0.45, 260, 520), 0.8]),
  },
  heal: { gain: -9.5, room: 0.35, make: (next) => layers(1, [run(next, harp(), 'd4 f#4 a4 b4 d5 f#5', 0.06, 0.5, 1), 0.8], [run(next, glass(0.1), 'a4+d5', 0, 0.45, 1), 0.5, 0.1]) },
  grow: { gain: -4, room: 0.1, make: (next) => layers(0.75, [sweep('saw', 70, 210, 0.6, 0.35), 0.5], [sweep('triangle', 105, 420, 0.6, 0.35), 0.7], [run(next, pulse(2200), 'd4 a4 d5', 0.09, 0.09, 0.4), 0.9, 0.32]) },
  roar: { gain: -1.5, room: 0.15, make: growl },
  faint: { gain: -5, room: 0.2, make: (next) => layers(0.9, [run(next, flute(0.2), 'a4 g4 e4 d4', 0.13, 0.12, 0.8), 0.7], [sweep('triangle', 300, 80, 0.75, 0.05), 0.6], [thud(100, 48, 0.25), 0.8, 0.6]) },
  win: {
    gain: -3, room: 0.3,
    make: (next) => layers(1.3, [run(next, brass(2600), 'd4 g4 a4', 0.12, 0.11, 0.6), 0.8], [run(next, brass(2600), 'd4+f#4+a4+d5', 0, 0.55, 0.9), 0.5, 0.36], [run(next, handBell(0.8), 'd5 f#5 a5', 0.06, 0, 0.9), 0.5, 0.36]),
  },
  lose: { gain: -5, room: 0.35, make: (next) => layers(1.4, [run(next, musicBox(), 'd5 a4 g4', 0.2, 0.3, 1.3)], [run(next, pad(700, 0.1), 'd3+f3+a3', 0, 0.5, 1.3), 0.5, 0.4]) },
  evolve: {
    gain: -3, room: 0.4,
    make: (next) => layers(1.8,
      [run(next, harp(), 'd3 g3 a3 e4 d4 g4 a4 e5 d5 g5 a5 e6', 0.07, 0.4, 1.4), 0.7],
      [run(next, choir('ah', 0.5), 'd4+a4', 0, 0.9, 1.7), 0.55],
      [hiss(next, 'band', path([0, 500], [0.85, 4500], [1.2, 3000]), 1.3, { q: 1.4, attack: 0.8 }), 0.3],
      [run(next, handBell(1), 'd5+f#5+a5+d6', 0, 0, 0.95), 0.4, 0.86]),
  },

  charmThrow: {
    gain: -6,
    make: (next) => layers(0.5, [gainCurve(hiss(next, 'band', path([0, 600], [0.3, 2400], [0.5, 1500]), 0.48, { q: 2, attack: 0.18 }), (t) => 0.6 + 0.4 * Math.sin(TAU * 15 * t))], [sweep('sine', 420, 980, 0.36, 0.1), 0.35]),
  },
  charmShake: { gain: -8, make: (next) => layers(0.3, [run(next, wood(), 'a5 e5', 0.09, 0, 0.25)], [run(next, shaker(), 'c5 c5', 0.09, 0, 0.25), 0.55, 0.01]) },
  caught: {
    gain: -4, room: 0.3,
    make: (next) => layers(0.95, [thud(170, 90, 0.12), 0.8], [run(next, musicBox(), 'g5 c6 d6', 0.07, 0.3, 0.8), 0.8, 0.05], [run(next, handBell(0.8), 'g5+b5+d6', 0, 0, 0.7), 0.55, 0.26]),
  },
  escape: { gain: -6, room: 0.12, make: (next) => layers(0.55, [run(next, marimba(0.4), 'd6 a5 f5 c5', 0.055, 0.05, 0.4), 0.8], [hiss(next, 'band', path([0, 1400], [0.35, 500]), 0.35, { q: 0.9, attack: 0.05 }), 0.6, 0.18]) },

  bell: { gain: -4, room: 0.4, make: (next) => run(next, towerBell(0.6), 'd4', 0, 0, 2.6) },
  wind: { gain: -8, make: (next) => run(next, gust(), 'c4', 0, 2, 2) },
  wave: { gain: -7, make: (next) => layers(2.4, [run(next, surf(), 'c4', 0, 2.3, 2.3)], [hiss(next, 'high', 3200, 1.3, { attack: 0.5 }), 0.22, 1]) },

  castTide: {
    gain: -3.5, room: 0.2,
    make: (next) => layers(0.95, [hiss(next, 'low', path([0, 450], [0.35, 2800], [0.9, 500]), 0.9, { q: 0.9, attack: 0.3 }), 1.4], [bubbles(next, 9, 0.8, 380, 1100), 0.5], [sweep('sine', 180, 90, 0.8, 0.2), 0.4]),
  },
  castEmber: {
    gain: -2, room: 0.1,
    make: (next) => layers(0.9, [drive(hiss(next, 'low', path([0, 300], [0.16, 2600], [0.85, 420]), 0.85, { q: 1.1, attack: 0.09 }), 3), 0.9], [scatter(next, 26, 0.8, 1400, 5200, 0.025), 0.35, 0.05], [thud(150, 50, 0.4), 0.7]),
  },
  castBloom: {
    gain: -5.5, room: 0.3,
    make: (next) => layers(0.95, [run(next, harp(), 'd4 e4 f#4 a4 b4 d5 e5', 0.055, 0.4, 0.9)], [run(next, marimba(0.6), 'd5 f#5 b5', 0.11, 0, 0.7), 0.4, 0.12], [hiss(next, 'band', path([0, 1800], [0.5, 3800]), 0.6, { attack: 0.25 }), 0.2]),
  },
  castGale: {
    gain: -5, room: 0.2,
    make: (next) => layers(0.95, [hiss(next, 'band', path([0, 500], [0.35, 2100], [0.9, 700]), 0.9, { q: 5, attack: 0.25 })], [hiss(next, 'band', path([0, 900], [0.5, 3300], [0.9, 1500]), 0.9, { q: 3, attack: 0.4 }), 0.5]),
  },
  castStone: {
    gain: -2, room: 0.12,
    make: (next) => layers(0.9, [thud(120, 46, 0.35)], [thud(100, 42, 0.3), 0.7, 0.13], [thud(140, 52, 0.4), 0.95, 0.27], [hiss(next, 'band', 850, 0.7, { attack: 0.06, hold: 0.25 }), 1.5], [scatter(next, 20, 0.7, 420, 1900, 0.05), 0.6, 0.05]),
  },
  castSpark: {
    gain: -2.5, room: 0.1,
    make: (next) => layers(0.65, [filter(zap(next, 0.5), 'low', 4200)], [hiss(next, 'high', 3000, 0.08), 0.9], [hiss(next, 'high', 3600, 0.1), 0.6, 0.16], [thud(200, 70, 0.2), 0.7]),
  },
  castFrost: {
    gain: -5, room: 0.35,
    make: (next) => layers(1, [run(next, chime(0.8), 'a6 e6 d6 a5', 0.07, 0, 0.9), 0.8], [scatter(next, 18, 0.7, 2200, 6500, 0.09), 0.2], [hiss(next, 'high', path([0, 5200], [0.8, 2600]), 0.8, { attack: 0.15 }), 0.22]),
  },
  castVenom: {
    gain: -2.5, room: 0.12,
    make: (next) => layers(0.9, [bubbles(next, 13, 0.85, 260, 820)], [gainCurve(sweep('saw', 95, 62, 0.8, 0.12), (t) => 0.55 + 0.45 * Math.sin(TAU * 11 * t)), 0.35], [hiss(next, 'band', path([0, 900], [0.7, 380]), 0.75, { q: 2.5, attack: 0.1 }), 0.8]),
  },
  castGloom: {
    gain: -1, room: 0.4,
    make: (next) => layers(1.1, [grow(reversed(run(next, choir('ah', 0.03), 'd4+eb4+a4', 0, 0.3, 0.62)), 0.6), 1.2], [thud(120, 44, 0.4), 1, 0.62], [run(next, glass(0.02), 'd4+ab4', 0, 0.1, 0.45), 0.8, 0.62], [bubbles(next, 4, 0.4, 130, 260), 0.4, 0.66]),
  },
  castLumen: {
    gain: -3.5, room: 0.4,
    make: (next) => layers(1.1, [run(next, handBell(0.9), 'd5 a5 e6', 0.06, 0, 1), 0.8], [run(next, choir('ah', 0.12), 'd4+f#4+a4', 0, 0.45, 1.1), 0.6, 0.08], [run(next, glass(0.1), 'a5', 0, 0.5, 1), 0.35, 0.1], [run(next, bass(600), 'd3', 0, 0.3, 0.5), 0.35]),
  },

  // feet, barely there
  stepHop: { gain: -23, make: (next) => layers(0.1, [sweep('sine', 170, 330, 0.06), 0.7], [hiss(next, 'band', 1300, 0.03), 0.8]) },
  stepTrot: { gain: -24, make: (next) => layers(0.15, [hiss(next, 'band', 1500, 0.035)], [hiss(next, 'band', 1150, 0.04), 0.7, 0.075]) },
  stepGlide: { gain: -27, make: (next) => hiss(next, 'band', path([0, 520], [0.16, 1250], [0.34, 600]), 0.34, { q: 1.3, attack: 0.14 }) },
  stepHeavy: { gain: -19, make: (next) => layers(0.24, [thud(120, 56, 0.2)], [hiss(next, 'low', 520, 0.12, { attack: 0.01 }), 0.8, 0.01]) },

  munch: { gain: -11, make: (next) => layers(0.46, [bite(next, 2100)], [bite(next, 1700), 0.85, 0.14], [bite(next, 1350), 0.7, 0.29]) },
  pet: { gain: -13, make: (next) => layers(0.42, [hiss(next, 'band', path([0, 800], [0.2, 1900], [0.4, 1000]), 0.4, { q: 0.9, attack: 0.15 })], [sweep('sine', 392, 440, 0.34, 0.1), 0.3]) },
  purr: { gain: -14, make: purr },
  toss: { gain: -10, make: (next) => layers(0.34, [hiss(next, 'band', path([0, 480], [0.16, 2600], [0.3, 1300]), 0.3, { q: 1.7, attack: 0.09 })], [sweep('triangle', 300, 820, 0.22, 0.03), 0.4]) },
  gift: {
    gain: -7, room: 0.22,
    make: (next) => layers(0.95, [hiss(next, 'high', 2900, 0.07), 0.5], [hiss(next, 'band', 3600, 0.09), 0.5, 0.1], [run(next, harp(), 'g4 b4 d5', 0.07, 0.3, 0.7), 0.8, 0.2], [run(next, musicBox(), 'g5+b5', 0, 0.3, 0.55), 0.7, 0.42]),
  },
  wish: {
    gain: -6, room: 0.4,
    make: (next) => layers(1.35, [sweep('sine', 2100, 780, 0.45, 0.05), 0.3], [run(next, chime(1), 'd6 a5 d6 f#6 a6', 0.085, 0.3, 1), 0.8, 0.3], [run(next, glass(0.12), 'd5+a5', 0, 0.6, 1), 0.45, 0.35]),
  },
  affinity: {
    gain: -6, room: 0.28,
    make: (next) => layers(1.1, [thud(105, 62, 0.13), 0.7], [thud(95, 56, 0.16), 0.55, 0.17], [run(next, musicBox(), 'd5 f#5 a5', 0.1, 0.4, 0.8), 0.9, 0.3], [run(next, glass(0.1), 'd4+a4', 0, 0.4, 0.7), 0.5, 0.35]),
  },
  dig: { gain: -9, make: (next) => layers(0.72, [scrape(next, 900)], [scrape(next, 780), 0.9, 0.2], [scrape(next, 980), 1, 0.42], [scatter(next, 9, 0.25, 700, 2300, 0.04), 0.4, 0.46]) },
  splash: { gain: -7, room: 0.1, make: (next) => layers(0.8, [hiss(next, 'low', path([0, 3400], [0.12, 2100], [0.6, 480]), 0.6, { attack: 0.006 })], [thud(170, 70, 0.14), 0.6], [bubbles(next, 7, 0.65, 420, 1300), 0.55, 0.12]) },
  find: { gain: -7, room: 0.2, make: (next) => layers(0.75, [run(next, marimba(0.7), 'g5 b5 d6', 0.075, 0, 0.6), 0.9], [run(next, chime(0.8), 'g6', 0, 0, 0.5), 0.45, 0.22]) },
  lamp: { gain: -9, room: 0.2, make: (next) => layers(0.8, [hiss(next, 'high', 3100, 0.05), 0.6], [hiss(next, 'low', path([0, 280], [0.1, 1200], [0.4, 420]), 0.42, { attack: 0.07 }), 1, 0.06], [run(next, glass(0.09), 'g5', 0, 0.35, 0.65), 0.45, 0.12]) },
  flower: { gain: -9, room: 0.35, make: (next) => layers(0.95, [run(next, chime(0.9), 'b5 e6 g6', 0.11, 0, 0.9), 0.8], [run(next, harp(), 'e4 b4', 0.11, 0.4, 0.7), 0.5]) },
  shell: { gain: -10, room: 0.3, make: (next) => layers(1.05, [run(next, wood(), 'g5', 0, 0, 0.1), 0.7], [hiss(next, 'band', path([0, 420], [0.5, 760], [1, 390]), 1, { q: 6, attack: 0.35 }), 1.2, 0.04], [run(next, flute(0.25), 'g4', 0, 0.5, 0.85), 0.35, 0.12]) },
}

/** Renders one effect as mono samples. */
export const renderSound = (name: SoundName) => cook(bank[name], name)
