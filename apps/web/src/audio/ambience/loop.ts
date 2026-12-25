import { add, filter, noise, osc, random, hash, RATE, TAU, type Curve, type FilterMode, type Random, type Wave } from '../engine/dsp.ts'
import { CEILING, loudness, polish } from '../engine/master.ts'

/** Noise whose colour and strength wander. Cycles are whole turns per loop. */
export interface Air {
  mode: FilterMode
  tone: readonly [low: number, high: number]
  q?: number
  cycles: number[]
  /** How far it dies down between swells, 0 to 1. */
  depth: number
  gain: number
}

/** Steady notes in Hz. */
export interface Drone {
  notes: number[]
  wave: Wave
  cycles: number[]
  depth: number
  gain: number
}

/** Many small sounds, spread over the loop. */
export interface Grains {
  count: number
  make: (next: Random) => Float32Array
  gain: number
}

export interface Bed {
  seconds: number
  airs?: Air[]
  drones?: Drone[]
  grains?: Grains[]
}

/** Loops are kept at half the rate, nothing in them is that bright. */
export const LOOP_RATE = RATE / 2
export const LOOP_LOUDNESS = -26

const WARM = 6_400
const HALF_TOP = 6_000

/** A curve from 0 to 1 that ends where it began. */
function wander(length: number, cycles: number[], next: Random): Curve {
  const turns = cycles.map((count) => ({ count, start: next() }))
  return (t) => 0.5 + (0.5 / turns.length) * turns.reduce((sum, { count, start }) => sum + Math.sin(TAU * ((count * t) / length + start)), 0)
}

/** Filters a loop as if it had been playing forever. */
function filterLoop(loop: Float32Array, mode: FilterMode, tone: number | Curve, q?: number) {
  const run = new Float32Array(WARM + loop.length)
  run.set(loop.subarray(loop.length - WARM))
  run.set(loop, WARM)
  const length = loop.length / RATE
  filter(run, mode, typeof tone === 'number' ? tone : (t) => tone((t - WARM / RATE + length) % length), q)
  loop.set(run.subarray(WARM))
  return loop
}

/** Scales by a curve, sample by sample across blocks. */
function shape(loop: Float32Array, curve: Curve) {
  const step = 64
  for (let start = 0; start < loop.length; start += step) {
    const from = curve(start / RATE)
    const rise = (curve((start + step) / RATE) - from) / step
    for (let i = start; i < Math.min(loop.length, start + step); i++) loop[i]! *= from + rise * (i - start)
  }
  return loop
}

const lull = (curve: Curve, depth: number): Curve => (t) => 1 - depth + depth * curve(t) ** 1.6

function blow(frames: number, { mode, tone: [low, high], q, cycles, depth, gain }: Air, next: Random) {
  const length = frames / RATE
  const mood = wander(length, cycles, next)
  const drift = wander(length, cycles.map((count) => count + 1), next)
  // both sides share the weather, not the noise
  return [0, 1].map(() => {
    const air = filterLoop(noise(new Float32Array(frames), gain, next), mode, (t) => low * (high / low) ** (0.6 * mood(t) + 0.4 * drift(t)), q)
    return shape(air, lull(mood, depth))
  })
}

function hold(frames: number, { notes, wave, cycles, depth, gain }: Drone, next: Random) {
  const length = frames / RATE
  return [0, 1].map(() => {
    const sum = new Float32Array(frames)
    for (const note of notes) {
      const whole = Math.round(note * length + next() * 2) / length
      add(sum, shape(osc(new Float32Array(frames), wave, whole, gain, next()), lull(wander(length, cycles, next), depth)))
    }
    return sum
  })
}

function sprinkle(sides: Float32Array[], { count, make, gain }: Grains, next: Random) {
  const frames = sides[0]!.length
  for (let n = 0; n < count; n++) {
    const grain = make(next)
    const start = Math.floor(((n + next()) / count) * frames)
    const pan = next()
    const force = gain * (0.3 + 0.7 * next())
    sides.forEach((side, i) => {
      const share = force * Math.sqrt(i ? pan : 1 - pan)
      for (let k = 0; k < grain.length; k++) side[(start + k) % frames]! += grain[k]! * share
    })
  }
}

function halve(loop: Float32Array) {
  filterLoop(filterLoop(loop, 'low', HALF_TOP), 'low', HALF_TOP)
  return Float32Array.from({ length: loop.length / 2 }, (_, i) => loop[i * 2]!)
}

/** Renders a stereo bed that has no seam. */
export function renderBed({ seconds, airs = [], drones = [], grains = [] }: Bed, name: string): Float32Array[] {
  const next = random(hash(name))
  const frames = 2 * Math.round((seconds * RATE) / 2)
  const sides = [new Float32Array(frames), new Float32Array(frames)]
  for (const pair of [...airs.map((air) => blow(frames, air, next)), ...drones.map((drone) => hold(frames, drone, next))]) {
    pair.forEach((layer, i) => add(sides[i]!, layer))
  }
  for (const grain of grains) sprinkle(sides, grain, next)
  for (const side of sides) polish(side, true)
  const peak = Math.max(...sides.map((side) => side.reduce((most, value) => Math.max(most, Math.abs(value)), 0)))
  const gain = Math.min(CEILING / peak, 10 ** ((LOOP_LOUDNESS - loudness(sides)) / 20))
  return sides.map((side) => halve(side.map((value) => value * gain)))
}
