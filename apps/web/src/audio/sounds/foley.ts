import { add, clamp, drive, envelope, filter, frequency, gainCurve, noise, osc, RATE, ring, seconds, TAU, type Curve, type Random, type Wave } from '../engine/dsp.ts'
import type { Instrument } from '../engine/instruments.ts'
import { midi } from '../engine/notation.ts'
import { clang, hiss, layers, path, scatter, swell, thud } from './kit.ts'

/** A value that wanders between random heights. */
export function wander(next: Random, rate: number, low = 0, high = 1): Curve {
  const heights = Array.from({ length: 128 }, () => low + (high - low) * next())
  return (t) => {
    const place = Math.max(0, t * rate)
    const from = heights[Math.floor(place) % 128]!
    const share = place % 1
    return from + (heights[(Math.floor(place) + 1) % 128]! - from) * share * share * (3 - 2 * share)
  }
}

/** Places one sound per time. */
export function series(length: number, times: readonly number[], make: (i: number) => Float32Array, gain: (i: number) => number = () => 1) {
  const out = seconds(length)
  times.forEach((at, i) => add(out, make(i), gain(i), at))
  return out
}

/** Written notes, each at its own time. A plus stacks them. */
export function tune(next: Random, sound: Instrument, names: string, times: readonly number[], gate: number, length: number, loud: (i: number) => number = () => 1) {
  const out = seconds(length)
  names.split(' ').forEach((name, i) => {
    for (const pitch of name.split('+')) add(out, sound.play({ freq: frequency(midi(pitch)), gate, random: next }), loud(i), times[i])
  })
  return out
}

/** Times that hurry or slow down: the gap grows by `change` each time. */
export function pace(count: number, first: number, change: number, start = 0) {
  const times = [start]
  for (let i = 1, gap = first; i < count; i++, gap *= change) times.push(times.at(-1)! + gap)
  return times
}

/** A heavy hit that small speakers hear too. */
export const boom = (next: Random, length = 0.7, { from = 150, to = 40, grit = 2.4, dirt = 0.7, tone = 1400 } = {}) =>
  layers(length,
    [drive(thud(from, to, length), grit), 1],
    [drive(thud(from * 2.4, to * 2.5, length * 0.3), grit), 0.6],
    [hiss(next, 'low', path([0, tone * 2], [0.1, tone], [length, 160]), length * 0.7), dirt])

/** Powder, iron and a slap of air. */
export const cannon = (next: Random, size = 1, length = 0.55) =>
  layers(length,
    [boom(next, length, { from: 190 / size, to: 48 / size, grit: 3.4, dirt: 1.1, tone: 1100 / size }), 1],
    [hiss(next, 'band', 1900 / size, 0.035, { attack: 0.001 }), 1.5],
    [clang(410 / size, [[1, 0.5, 0.16], [1.7, 0.4, 0.1], [2.6, 0.2, 0.07]], 0.18), 0.25])

/** Rolls away unevenly. */
export function thunder(next: Random, length: number, { crack = 1, deep = 130 } = {}) {
  const roll = filter(noise(seconds(length), 1, next), 'low', path([0, 900 + 1700 * crack], [0.12, 520], [length, deep]), 0.8)
  const lumps = wander(next, 11, 0.12, 1)
  gainCurve(roll, (t) => lumps(t) * (1 - t / length) ** 1.3)
  const out = drive(roll, 7)
  if (crack) {
    add(out, hiss(next, 'high', 2200, 0.05, { attack: 0.001 }), 1.1 * crack)
    add(out, hiss(next, 'band', 1500, 0.11, { attack: 0.001, q: 0.6 }), 1.3 * crack, 0.012)
  }
  return out
}

/** Moving air with a voice of its own. */
export function gale(next: Random, length: number, pitch: Curve, q = 5, wobble = 0.25) {
  const turn = wander(next, 7, 1 - wobble, 1 + wobble)
  return filter(filter(noise(seconds(length), 1, next), 'band', (t) => pitch(t) * turn(t), q), 'band', (t) => pitch(t) * turn(t), q * 0.4)
}

/** Air that rushes past once. */
export const swish = (next: Random, length: number, from: number, to: number, crest = 0.5, q = 1.6) =>
  swell(filter(noise(seconds(length), 1, next), 'band', path([0, from], [length, to]), q), length * crest, 1.6, 1.4)

export function fire(next: Random, length: number, { roar = 520, crackle = 26, flicker = 13 } = {}) {
  const lick = wander(next, flicker, 0.35, 1)
  const out = gainCurve(filter(noise(seconds(length), 1, next), 'low', (t) => roar * (0.6 + 0.8 * lick(t)), 1), lick)
  add(out, scatter(next, Math.round(crackle * length), length, 1500, 5200, 0.018), 0.5)
  return drive(out, 2)
}

/** Many small drops. `share` thins them out over time. */
export function rain(next: Random, length: number, count: number, { low = 1200, high = 4800, share = (() => 1) as Curve } = {}) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = next() * (length - 0.06)
    if (next() > share(at)) continue
    ring(out, low * (high / low) ** next(), 0.15 + 0.85 * next() ** 2, 0.02 + next() * 0.05, at)
  }
  return out
}

/** One drop with its rising blip. */
export const plop = (freq: number, length = 0.2) =>
  envelope(osc(seconds(length), 'sine', freq, 1, 0, path([0, 0.62], [0.035, 1], [length, 1.25])), 0.012, { attack: 0.002, release: length })

/** Liquid into a cup: the fuller, the higher. */
export function pour(next: Random, length: number, from: number, to: number, lumps = 60) {
  const fill = (t: number) => from * (to / from) ** clamp(t / length, 0, 1)
  const out = gainCurve(filter(noise(seconds(length), 1, next), 'band', fill, 5), wander(next, 26, 0.3, 1))
  for (let i = 0; i < lumps * length; i++) {
    const at = next() * (length - 0.08)
    add(out, plop(fill(at) * (0.8 + next() * 0.5), 0.07), 0.25 + next() * 0.4, at)
  }
  return envelope(out, length - 0.1, { attack: 0.04, release: 0.1 })
}

/** A wave that stands up, breaks and runs out in foam. */
export const breaker = (next: Random, length: number, crest: number, size = 1) =>
  layers(length,
    [swell(filter(noise(seconds(length), 1, next), 'low', path([0, 240], [crest, 1900 * size], [length, 420]), 0.7), crest, 2, 1.5), 1.7],
    [swell(filter(noise(seconds(length), 1, next), 'high', path([0, 5200], [crest, 2400], [length, 4200]), 0.7), crest + 0.05, 5, 1.7), 0.55],
    [drive(envelope(osc(seconds(length - crest), 'sine', 58, 1, 0, path([0, 1.6], [0.2, 1], [length - crest, 0.7])), 0.06, { attack: 0.02, release: 0.6 }), 2), 0.7 * size, crest])

/** Something under strain gives way in jerks. */
export function creak(next: Random, length: number, rate: Curve, tone: Curve | number, fade = 0.06) {
  const out = seconds(length)
  const pitch: Curve = typeof tone === 'function' ? tone : () => tone
  for (let at = 0.005; at < length - fade; at += (0.7 + next() * 0.6) / rate(at)) {
    const base = pitch(at) * (0.96 + next() * 0.08)
    for (const [ratio, gain] of [[1, 1], [1.83, 0.6], [2.9, 0.35], [4.3, 0.15]] as const) ring(out, base * ratio, gain * (0.5 + next() * 0.5), fade / ratio ** 0.4, at)
  }
  return out
}

/** Rocks of every size, tumbling. */
export function rubble(next: Random, length: number, count: number, { low = 90, high = 620, bias = 1.3 } = {}) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = next() ** bias * (length - 0.12)
    const size = low * (high / low) ** next()
    const rock = layers(0.14,
      [clang(size, [[1, 1, 0.1], [1.58, 0.7, 0.07], [2.73, 0.4, 0.04]], 0.13), 0.7],
      [hiss(next, 'band', size * 4, 0.05, { q: 0.8 }), 1.2])
    add(out, rock, (0.35 + next() * 0.65) * (low / size) ** 0.25, at)
  }
  return out
}

/** Panes and splinters. */
export const smash = (next: Random, length: number, { low = 1700, high = 7200, count = 34 } = {}) =>
  layers(length,
    [hiss(next, 'high', 2600, 0.14, { attack: 0.001 }), 0.9],
    [scatter(next, count, length, low, high, 0.12), 0.4],
    [clang(low * 0.62, [[1, 1, 0.12], [1.47, 0.8, 0.1], [2.09, 0.6, 0.08]], 0.16), 0.35])

/** A blade leaves the scabbard, or meets another. */
export const shing = (next: Random, freq: number, length: number) =>
  layers(length,
    [clang(freq, [[1, 0.6, length], [1.51, 0.5, length * 0.9], [2.32, 0.7, length * 0.8], [2.35, 0.5, length * 0.8], [3.9, 0.4, length * 0.5]], length, 0.004), 0.7],
    [hiss(next, 'band', path([0, freq * 1.6], [0.12, freq * 5]), 0.14, { q: 2, attack: 0.05 }), 0.8])

/** A throat and an open mouth, for anything that calls, yawns or grumbles. */
export function cry(next: Random, length: number, pitch: Curve, mouth: Curve | number, { wave = 'saw' as Wave, breath = 0.06, rough = 0, rate = 28 } = {}) {
  const raw = osc(seconds(length), wave, 200, 1, 0, (t) => pitch(t) / 200)
  noise(raw, breath, next)
  if (rough) gainCurve(raw, (t) => 1 - rough * (0.5 + 0.5 * Math.sin(TAU * rate * t)))
  const open: Curve = typeof mouth === 'function' ? mouth : () => mouth
  const out = seconds(length)
  add(out, filter(raw.slice(), 'band', open, 3), 1)
  add(out, filter(raw.slice(), 'band', (t) => open(t) * 2.4, 4), 0.45)
  return add(out, filter(raw, 'low', (t) => pitch(t) * 1.5), 0.35)
}

/** Dry hoof on hard ground. */
export const hoof = (next: Random, weight = 1) =>
  layers(0.13,
    [thud(210 / weight, 88 / weight, 0.09), 1],
    [clang(520 / weight, [[1, 1, 0.05], [2.2, 0.6, 0.03]], 0.07), 0.5],
    [hiss(next, 'band', 1500 / weight, 0.03), 0.8])

/** Crossing sparks. */
export function arc(next: Random, length: number, { low = 0.25, high = 1.85, rate = 47 } = {}) {
  let target = 1
  const out = osc(seconds(length), 'saw', 1500, 1, 0, () => {
    if (next() < 0.16) target = low + next() * (high - low)
    return target
  })
  return gainCurve(out, (t) => (Math.sin(TAU * rate * t) > -0.3 ? 1 : 0.15) * (1 - t / length))
}

/** Coils and wires that hum with twice the mains. */
export function hum(length: number, pitch: Curve, buzz = 0.5) {
  const out = osc(seconds(length), 'saw', 100, buzz, 0, (t) => pitch(t) / 100)
  osc(out, 'square', 100, buzz * 0.6, 0.2, (t) => (pitch(t) * 2.01) / 100)
  return osc(out, 'sine', 100, 1, 0, (t) => pitch(t) / 100)
}

/** Wings, many of them. */
export function buzz(next: Random, length: number, pitch: Curve, count = 6) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const drift = wander(next, 6, 0.93, 1.07)
    const near = wander(next, 9, 0.25, 1)
    add(out, gainCurve(osc(seconds(length), i % 2 ? 'saw' : 'pulse', 200, 1, next(), (t) => (pitch(t) * drift(t)) / 200), near), 1 / Math.sqrt(count))
  }
  return filter(out, 'band', (t) => pitch(t) * 5, 0.6)
}

/** Hands, few or many. */
export function applause(next: Random, length: number, count: number, crowd: Curve = () => 1) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = next() * (length - 0.05)
    add(out, hiss(next, 'band', 900 + next() * 1300, 0.028, { q: 1.4, attack: 0.001 }), (0.3 + next() * 0.7) * crowd(at), at)
  }
  return out
}

/** Swallows with a long throat. */
export const gulp = (next: Random, length = 0.3, from = 380, to = 95) =>
  layers(length,
    [cry(next, length, path([0, from], [length * 0.5, to], [length, to * 1.25]), path([0, 900], [length * 0.6, 260], [length, 420]), { wave: 'triangle' }), 1.2],
    [plop(to * 3.4, 0.12), 0.7, length * 0.6])

/** Wet and flat. */
export const squelch = (next: Random, length: number, from: number, to: number) =>
  layers(length,
    [envelope(filter(noise(seconds(length), 1, next), 'band', path([0, from], [length, to]), 5), 0.02, { attack: 0.004, release: length }), 1.6],
    [thud(from * 0.3, to * 0.2, length * 0.6), 0.6])

/** Fuses, pans and hot stones in water. */
export const sizzle = (next: Random, length: number, tone = 4200) =>
  gainCurve(filter(noise(seconds(length), 1, next), 'high', tone, 0.8), (() => {
    const spit = wander(next, 60, 0.15, 1)
    return (t) => spit(t) * (1 - t / length)
  })())

/** Click after click. */
export const clicks = (next: Random, length: number, times: readonly number[], tone = 1500) =>
  series(length, times, () => layers(0.05,
    [clang(tone * (0.95 + next() * 0.1), [[1, 1, 0.03], [1.62, 0.6, 0.02]], 0.04), 0.8],
    [hiss(next, 'band', tone * 1.8, 0.012, { attack: 0.0005 }), 0.8]))

/** Steel links that run through a hole. */
export const chain = (next: Random, length: number, times: readonly number[]) =>
  series(length, times, () => clang(1250 + next() * 900, [[1, 0.7, 0.06], [1.41, 0.6, 0.05], [2.27, 0.5, 0.035]], 0.07), () => 0.5 + next() * 0.5)

/** From nothing to all of it, steeper towards the end. */
export const grow = (buffer: Float32Array, power = 2) => {
  const length = buffer.length / RATE
  return gainCurve(buffer, (t) => Math.min(1, t / length) ** power)
}

/** Lets go of the end so that nothing clicks. */
export const ease = (buffer: Float32Array, attack = 0.01, release = 0.05) => {
  const length = buffer.length / RATE
  return gainCurve(buffer, (t) => Math.min(1, t / attack, Math.max(0, length - t) / release))
}
