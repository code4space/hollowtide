import { drive, envelope, filter, gainCurve, noise, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { drop, frog, gust, wood } from '../engine/drums.ts'
import { anvil, chime, choir, flute, glass, handBell, marimba, musicBox, pluck, reed, towerBell } from '../engine/instruments.ts'
import type { MomentName } from '../names.ts'
import { shortLoudness } from '../engine/master.ts'
import { cook, type Recipe } from '../sounds/cook.ts'
import { thunder } from '../sounds/foley.ts'
import { hiss, layers, path, run, scatter, sweep, thud } from '../sounds/kit.ts'

/** Wood or metal under load: a slow row of uneven clicks. */
function strain(next: Random, length: number, from: number, to: number, rate: number) {
  let force = 1
  let last = 1
  const out = osc(seconds(length), 'saw', from, 1, 0, (t) => (to / from) ** (t / length) * (1 + 0.04 * Math.sin(TAU * 5 * t)))
  gainCurve(out, (t) => {
    const place = (t * rate) % 1
    if (place < last) force = 0.3 + 0.7 * next()
    last = place
    return force * (1 - place) ** 3
  })
  return envelope(filter(out, 'band', (t) => (from + to) * 2 * (1 + 0.5 * (t / length)), 1.6), length * 0.6, { attack: length * 0.25, release: length * 0.4 })
}

/** The falling cry of a gull. */
function cry(next: Random, high: number, length: number) {
  const pitch = path([0, high * 0.8], [length * 0.2, high], [length, high * 0.56])
  const out = osc(seconds(length), 'pulse', high, 0.7, 0, (t) => pitch(t) / high)
  noise(out, 0.1, next)
  return envelope(filter(out, 'band', (t) => pitch(t) * 1.7, 1.4), length * 0.55, { attack: 0.03, release: length * 0.4 })
}

const cries = (next: Random, count: number, high: number, gap: number) =>
  layers(count * gap + 0.4, ...Array.from({ length: count }, (_, i) => [cry(next, high * (1 - i * 0.03), 0.38 - i * 0.03), 1 - i * 0.15, i * gap] as const))

const wings = (next: Random, beats: number, gap: number, tone: number) =>
  layers(beats * gap + 0.15, ...Array.from({ length: beats }, (_, i) => [hiss(next, 'band', tone, 0.1, { attack: 0.03 }), 1 - i / (beats * 1.4), i * gap] as const))

const fallingStar = (next: Random) =>
  layers(1.2, [sweep('sine', 3100, 1150, 0.8, 0.15), 0.35], [scatter(next, 16, 1, 1900, 4600, 0.16), 0.4, 0.15], [run(next, chime(0.8), 'd6', 0, 0, 0.45), 0.35, 0.72])

const recipes: Record<MomentName, Omit<Recipe, 'gain'>> = {
  gull: { room: 0.35, make: (next) => cries(next, 3, 1250, 0.36) },
  squawk: { room: 0.15, make: (next) => drive(cries(next, 2, 940, 0.2), 1.5) },
  hull: { room: 0.2, make: (next) => layers(0.6, [thud(260, 140, 0.18)], [run(next, wood(), 'c4', 0, 0, 0.14), 0.9], [thud(230, 125, 0.16), 0.5, 0.31]) },
  rope: { room: 0.15, make: (next) => strain(next, 1.1, 210, 290, 17) },
  crate: { room: 0.2, make: (next) => layers(0.5, [run(next, wood(), 'c4 g3', 0.09, 0, 0.35)], [thud(190, 90, 0.15), 0.8, 0.02], [scatter(next, 6, 0.3, 500, 1500, 0.04), 0.35, 0.1]) },
  farBell: { room: 0.7, make: (next) => filter(run(next, towerBell(0.7), 'g3', 0, 0, 3), 'low', 1300) },
  buoyBell: { room: 0.5, make: (next) => filter(run(next, handBell(1), 'e5 e5 b4', 0.42, 0, 1.7), 'low', 2200) },
  fogBell: { room: 0.8, make: (next) => filter(run(next, towerBell(0.9, 1.25), 'd3', 0, 0, 3.4), 'low', 900) },
  foghorn: { room: 0.7, make: (next) => filter(run(next, reed(0.2), 'd3+a2', 0, 1.6, 2), 'low', 520) },
  handbell: { room: 0.3, make: (next) => run(next, handBell(0.8), 'a5 a5 a5', 0.13, 0, 0.9) },
  drip: { room: 0.6, make: (next) => layers(0.5, [drop().play({ freq: 900, gate: 0, random: next })], [drop().play({ freq: 1260, gate: 0, random: next }), 0.35, 0.16]) },
  bubbles: { room: 0.2, make: (next) => layers(0.8, ...[430, 520, 690, 610, 880].map((freq, i) => [drop().play({ freq, gate: 0, random: next }), 0.5 + next() * 0.5, i * 0.11 + next() * 0.05] as const)) },
  bird: { room: 0.4, make: () => layers(1, ...[2300, 2750, 2300, 3100].map((freq, i) => [sweep('sine', freq * 0.86, freq, 0.09, 0.02), 1 - i * 0.12, i * 0.15 + (i > 2 ? 0.1 : 0)] as const)) },
  windChime: { room: 0.5, make: (next) => run(next, chime(1.2), 'd6 b5 a5 e6', 0.19, 0, 1.5) },
  lampChime: { room: 0.5, make: (next) => run(next, glass(0.1), 'g5 d6', 0.24, 0.35, 1.3) },
  sand: { room: 0.05, make: (next) => hiss(next, 'band', path([0, 2300], [0.5, 3300], [1.3, 2100]), 1.3, { q: 0.9, attack: 0.5 }) },
  pebbles: { room: 0.25, make: (next) => scatter(next, 11, 0.8, 520, 1700, 0.05) },
  chain: { room: 0.35, make: (next) => layers(0.7, ...['c5', 'e5', 'b4', 'd5'].map((note, i) => [run(next, anvil(0.35), note, 0, 0, 0.25), 0.9 - i * 0.18, i * 0.1 + next() * 0.03] as const)) },
  frog: { room: 0.35, make: (next) => layers(1, [frog(6).play({ freq: 330, gate: 0, random: next })], [frog(4).play({ freq: 415, gate: 0, random: next }), 0.7, 0.52]) },
  owl: { room: 0.6, make: (next) => layers(1.7, [run(next, flute(0.05), 'e4', 0, 0.16, 0.4)], [run(next, flute(0.05), 'e4 d4', 0.24, 0.3, 0.9), 0.9, 0.5]) },
  flutter: { make: (next) => wings(next, 7, 0.065, 1100) },
  glassPing: { room: 0.5, make: (next) => run(next, chime(1.4), 'b6 f#6', 0.17, 0, 1.1) },
  glassTone: { room: 0.7, make: (next) => run(next, glass(0.6), 'a4+e5', 0, 1.2, 2.4) },
  ember: { room: 0.1, make: (next) => layers(0.35, [thud(420, 160, 0.05)], [scatter(next, 12, 0.3, 1100, 4300, 0.02), 0.7]) },
  steam: { room: 0.15, make: (next) => hiss(next, 'band', path([0, 3600], [0.7, 2100]), 0.9, { q: 0.8, attack: 0.08 }) },
  hammer: { room: 0.6, make: (next) => filter(run(next, anvil(1), 'd5 d5 a4', 0.45, 0, 1.6), 'low', 2400) },
  vaneSqueak: { room: 0.35, make: (next) => strain(next, 0.9, 680, 990, 41) },
  cable: { room: 0.5, make: (next) => run(next, pluck({ bright: 0.25, fade: 2.4, release: 0.6 }), 'd3 d3', 0.06, 0.9, 1.7) },
  gust: { room: 0.1, make: (next) => run(next, gust(), 'c4', 0, 2.2, 2.2) },
  groan: { room: 0.7, make: (next) => layers(2.2, [strain(next, 2.1, 74, 58, 11)], [sweep('triangle', 116, 84, 1.9, 0.7), 0.5, 0.1]) },
  whale: { room: 0.8, make: () => {
    const pitch = path([0, 150], [0.7, 230], [1.5, 200], [2.4, 128])
    return envelope(osc(seconds(2.4), 'triangle', 230, 1, 0, (t) => (pitch(t) / 230) * (1 + 0.01 * Math.sin(TAU * 4.3 * t))), 1.5, { attack: 0.6, release: 0.9 })
  } },
  hummed: { room: 0.5, make: (next) => run(next, choir('oo', 0.12), 'g4 c5 d5 a4', 0.42, 0.3, 2.3) },
  coins: { room: 0.1, make: (next) => run(next, handBell(0.25), 'e6 b6 g6', 0.055, 0, 0.45) },
  chatter: { room: 0.25, make: (next) => run(next, marimba(0.3), 'e4 d4 g4', 0.12, 0, 0.5) },
  star: { room: 0.6, make: fallingStar },
  sunkenBell: { room: 0.8, make: (next) => filter(layers(3.1, [run(next, towerBell(1), 'b3', 0, 0, 3), 1], [sweep('sine', 123, 121, 2.2, 0.02), 0.2]), 'low', 1000) },
  lampBreath: { room: 0.3, make: (next) => layers(1.5, [envelope(hiss(next, 'low', path([0, 380], [0.5, 1200], [1.3, 420]), 1.4, { attack: 0.4, hold: 0.5 }), 0.7, { attack: 0.35, release: 0.6 }), 1], [run(next, glass(0.3), 'f#4', 0, 0.6, 1.3), 0.35, 0.1]) },
  brassWind: { room: 0.6, make: (next) => run(next, flute(0.35), 'e4+b4', 0, 1.6, 2.6) },
  gears: { room: 0.35, make: (next) => filter(layers(2.4, ...[0, 0.42, 0.84, 1.26, 1.68, 2.1].map((at, i) => [run(next, anvil(0.2), i % 2 ? 'a4' : 'e4', 0, 0, 0.2), i % 2 ? 0.5 : 0.8, at] as const)), 'low', 1700) },
  farThunder: { room: 0.6, make: (next) => filter(thunder(next, 3, { crack: 0, deep: 110 }), 'low', 420) },
  // three of its notes are gone
  lostTeeth: { room: 0.55, make: (next) => layers(2.9, ...([['e5', 0], ['a5', 0.3], ['f#5', 0.9], ['g5', 1.5], ['e5', 2.1]] as const).map(([note, at]) => [run(next, musicBox(), note, 0, 0.1, 0.8), 1 - at * 0.15, at] as const)) },
  shutter: { room: 0.3, make: (next) => layers(1.1, [strain(next, 0.5, 290, 380, 19), 0.35], [run(next, wood(), 'e4', 0, 0, 0.14), 0.9, 0.46], [run(next, wood(), 'd4', 0, 0, 0.14), 0.45, 0.68], [run(next, wood(), 'e4', 0, 0, 0.14), 0.25, 0.8]) },
}

export const MOMENT_LOUDNESS = -22

/** Renders one passing sound as mono samples. */
export function renderMoment(name: MomentName) {
  const samples = cook({ ...recipes[name], gain: 0 }, name)
  const gain = 10 ** ((MOMENT_LOUDNESS - shortLoudness(samples)) / 20)
  return samples.map((value) => value * gain)
}
