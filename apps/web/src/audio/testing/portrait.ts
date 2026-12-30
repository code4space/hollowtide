import { RATE } from '../engine/dsp.ts'
import { hertz, spectrogram } from './ear.ts'

const HOP = 1024
const LOWEST = 70
const PER_OCTAVE = 6
const BANDS = 42
// quieter than this below the peak is silence
const FLOOR = 40
/** Two takes of one recipe are closer than this. */
export const SAME = 0.07
const PACES = [0.8, 0.84, 0.89, 0.94, 1, 1.06, 1.12, 1.19, 1.25]

/** What stays in the ear: loudness from 0 to 1 per moment and band, row by row. */
export interface Portrait {
  rows: number
  levels: Float32Array
}

export const mono = (sides: readonly Float32Array[]) =>
  sides.length === 1 ? sides[0]! : sides[0]!.map((value, i) => (value + sides[1]![i]!) / 2)

const edge = (band: number) => (LOWEST * 2 ** (band / PER_OCTAVE)) / hertz(1)

/** Power around one band. Low bands are narrower than a bin. */
function powerIn(row: Float64Array, band: number) {
  const from = edge(band - 0.5)
  const to = edge(band + 0.5)
  if (to - from < 1) {
    const middle = (from + to) / 2
    const bin = Math.floor(middle)
    return row[bin]! * (1 - middle + bin) + (row[bin + 1] ?? 0) * (middle - bin)
  }
  const inside = row.subarray(Math.ceil(from), Math.floor(to) + 1)
  return inside.reduce((sum, value) => sum + value, 0) / inside.length
}

function blur(levels: number[][]) {
  return levels.map((row, at) => row.map((_, band) => {
    let sum = 0
    for (let t = -1; t <= 1; t++) for (let b = -1; b <= 1; b++) sum += (levels[at + t]?.[band + b] ?? 0) * (t ? 1 : 2) * (b ? 1 : 2)
    return sum / 16
  }))
}

export function portrait(sides: readonly Float32Array[]): Portrait {
  const powers = spectrogram(mono(sides), HOP).map((row) => Array.from({ length: BANDS }, (_, band) => powerIn(row, band)))
  const peak = Math.max(...powers.flat())
  const levels = powers.map((row) => row.map((power) => Math.max(0, 1 + (10 * Math.log10(power / peak + 1e-12)) / FLOOR)))
  return { rows: levels.length, levels: Float32Array.from(blur(levels).flat()) }
}

/** One minus the correlation, with `b` moved by some bands and played at another pace. */
function gap(a: Portrait, b: Portrait, shift: number, pace: number) {
  const rows = Math.max(a.rows, Math.ceil(b.rows / pace))
  const from = Math.max(0, -shift)
  const to = Math.min(BANDS, BANDS - shift)
  let sumA = 0
  let sumB = 0
  let squareA = 0
  let squareB = 0
  let both = 0
  for (let at = 0; at < rows; at++) {
    const other = Math.round(at * pace)
    for (let band = from; band < to; band++) {
      const x = at < a.rows ? a.levels[at * BANDS + band]! : 0
      const y = other < b.rows ? b.levels[other * BANDS + band + shift]! : 0
      sumA += x
      sumB += y
      squareA += x * x
      squareB += y * y
      both += x * y
    }
  }
  const count = rows * (to - from)
  return 1 - (both - (sumA * sumB) / count) / Math.sqrt((squareA - sumA ** 2 / count) * (squareB - sumB ** 2 / count) + 1e-12)
}

/**
 * How unlike two sounds are, from 0 to 1. The best fit within an octave and a quarter of the pace
 * counts, so the same recipe in another key stays below SAME.
 */
export function unlike(a: Portrait, b: Portrait) {
  let best = { apart: Infinity, shift: 0, pace: 0 }
  const attempt = (shift: number, pace: number) => {
    if (Math.abs(shift) > PER_OCTAVE || !PACES[pace]) return
    const apart = gap(a, b, shift, PACES[pace])
    if (apart < best.apart) best = { apart, shift, pace }
  }
  for (let shift = -PER_OCTAVE; shift <= PER_OCTAVE; shift += 2) for (const pace of [1, 4, 7]) attempt(shift, pace)
  const { shift, pace } = best
  for (let s = shift - 1; s <= shift + 1; s++) for (let p = pace - 1; p <= pace + 1; p++) attempt(s, p)
  return best.apart
}

/** Every pair, the most alike first. */
export function closest(faces: ReadonlyMap<string, Portrait>) {
  const all = [...faces]
  return all
    .flatMap(([name, face], i) => all.slice(i + 1).map(([other, second]) => [Number(unlike(face, second).toFixed(3)), `${name} and ${other}`] as const))
    .sort((a, b) => a[0] - b[0])
}

/** The same sound played faster and so higher, or slower and lower. */
export const copyOf = (samples: Float32Array, pace: number) =>
  Float32Array.from({ length: Math.floor(samples.length / pace) }, (_, i) => {
    const at = Math.floor(i * pace)
    return samples[at]! + ((samples[at + 1] ?? 0) - samples[at]!) * (i * pace - at)
  })

/** Seconds until it has fallen 30 dB below its loudest moment for good. */
export function lasting(samples: Float32Array) {
  const size = Math.round(RATE * 0.02)
  const levels = Array.from({ length: Math.ceil(samples.length / size) }, (_, i) =>
    Math.sqrt(samples.subarray(i * size, (i + 1) * size).reduce((sum, value) => sum + value * value, 0) / size))
  const most = Math.max(...levels)
  return ((levels.findLastIndex((level) => level > most / 31) + 1) * size) / RATE
}
