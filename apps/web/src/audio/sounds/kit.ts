import {
  add, envelope, filter, frequency, gainCurve, noise, osc, RATE, ring, seconds,
  type Curve, type FilterMode, type Random, type Wave,
} from '../engine/dsp.ts'
import { drop } from '../engine/drums.ts'
import { pluck, type Instrument } from '../engine/instruments.ts'
import { midi } from '../engine/notation.ts'

export type Layer = readonly [buffer: Float32Array, gain?: number, start?: number]

export function layers(length: number, ...parts: Layer[]) {
  const out = seconds(length)
  for (const [buffer, gain, start] of parts) add(out, buffer, gain, start)
  return out
}

const glide = (from: number, to: number, length: number): Curve => (t) => (to / from) ** Math.min(1, t / length)

/** Points of [seconds, hertz], joined by glides. */
export const path = (...points: [number, number][]): Curve => (t) => {
  const next = points.findIndex(([at]) => at > t)
  if (next === 0) return points[0]![1]
  if (next < 0) return points.at(-1)![1]
  const [from, low] = points[next - 1]!
  const [to, high] = points[next]!
  return low * (high / low) ** ((t - from) / (to - from))
}

export function sweep(wave: Wave, from: number, to: number, length: number, attack = 0.004) {
  const out = osc(seconds(length), wave, Math.max(from, to), 1, 0, (t) => (from / Math.max(from, to)) * glide(from, to, length)(t))
  return envelope(out, attack, { attack, release: length })
}

export function hiss(next: Random, mode: FilterMode, cutoff: number | Curve, length: number, { q = 0.8, attack = 0.003, hold = 0 } = {}) {
  const out = filter(noise(seconds(length), 1, next), mode, cutoff, q)
  return envelope(out, attack + hold, { attack, release: length - hold })
}

export const thud = (from: number, to: number, length: number) =>
  envelope(osc(seconds(length), 'sine', to, 1, 0, (t) => 1 + (from / to - 1) * Math.exp(-t / 0.03)), 0.015, { attack: 0.002, release: length })

/** Loose bright shards or crackles. */
export function scatter(next: Random, count: number, length: number, low: number, high: number, fade: number) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = (next() ** 1.6) * (length - fade)
    ring(out, low * (high / low) ** next(), 0.3 + next() * 0.7, fade * (0.5 + next()), Math.max(0, at))
  }
  return out
}

/** Plays written notes in a row. */
export function run(next: Random, sound: Instrument, names: string, gap: number, gate: number, length: number) {
  const out = seconds(length)
  names.split(' ').forEach((name, i) => {
    for (const pitch of name.split('+')) add(out, sound.play({ freq: frequency(midi(pitch)), gate, random: next }), 1, i * gap)
  })
  return out
}

export const harp = () => pluck({ bright: 0.6, fade: 1.1, release: 0.3 })

export function bubbles(next: Random, count: number, length: number, low: number, high: number) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const freq = low + next() * (high - low)
    add(out, drop().play({ freq, gate: 0, random: next }), 0.5 + next() * 0.5, (i / count) * (length - 0.2) + next() * 0.03)
  }
  return out
}

/** Partials are [ratio, gain, seconds to fade]. */
export function clang(freq: number, partials: readonly (readonly [number, number, number])[], length: number, attack = 0.001) {
  const out = seconds(length)
  for (const [ratio, gain, fade] of partials) ring(out, freq * ratio, gain, fade)
  return envelope(out, length, { attack, release: 0.1 })
}

/** Rises until `crest` seconds, then falls silent. */
export function swell(buffer: Float32Array, crest: number, rise = 2, fall = 1) {
  const rest = buffer.length / RATE - crest
  return gainCurve(buffer, (t) => (t < crest ? (t / crest) ** rise : Math.max(0, Math.cos((Math.min(1, (t - crest) / rest) * Math.PI) / 2)) ** fall))
}

export const reversed = (buffer: Float32Array) => buffer.slice().reverse()
