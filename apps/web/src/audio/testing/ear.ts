import { filter, RATE, TAU } from '../engine/dsp.ts'

const FRAME = 1024
const HOP = 512
// pitch is searched at a lower rate
const SLOW = 4
const PITCH_RATE = RATE / SLOW
const PITCH_WINDOW = 256
const LONGEST = 200
const SHORTEST = 4
const STEPS = 12

export const peak = (samples: Float32Array) => samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
export const mean = (samples: Float32Array) => samples.reduce((sum, value) => sum + value, 0) / samples.length
export const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length)

const WINDOW = Float64Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((TAU * i) / FRAME))
const COS = Float64Array.from({ length: FRAME / 2 }, (_, i) => Math.cos((TAU * i) / FRAME))
const SIN = Float64Array.from({ length: FRAME / 2 }, (_, i) => -Math.sin((TAU * i) / FRAME))

/** In place, one frame long. */
function fft(re: Float64Array, im: Float64Array) {
  const size = FRAME
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j]!, re[i]!]
      ;[im[i], im[j]] = [im[j]!, im[i]!]
    }
  }
  for (let span = 2; span <= size; span <<= 1) {
    const half = span >> 1
    for (let k = 0; k < half; k++) {
      const cos = COS[(k * size) / span]!
      const sin = SIN[(k * size) / span]!
      for (let i = k; i < size; i += span) {
        const j = i + half
        const a = re[j]! * cos - im[j]! * sin
        const b = re[j]! * sin + im[j]! * cos
        re[j] = re[i]! - a
        im[j] = im[i]! - b
        re[i]! += a
        im[i]! += b
      }
    }
  }
}

/** Power per frequency bin, one row for every `hop` samples. */
export function spectrogram(samples: Float32Array, hop = HOP) {
  const rows: Float64Array[] = []
  for (let start = 0; start < samples.length; start += hop) {
    const re = new Float64Array(FRAME)
    const im = new Float64Array(FRAME)
    for (let i = 0; i < FRAME; i++) re[i] = (samples[start + i] ?? 0) * WINDOW[i]!
    fft(re, im)
    rows.push(re.subarray(0, FRAME / 2).map((value, k) => value ** 2 + im[k]! ** 2))
  }
  return rows
}

/** Mean power per frequency bin. */
export function spectrum(samples: Float32Array) {
  const power = new Float64Array(FRAME / 2)
  for (const row of spectrogram(samples)) row.forEach((value, k) => { power[k]! += value })
  return power
}

export const hertz = (bin: number) => (bin * RATE) / FRAME

export function centroid(power: Float64Array) {
  let sum = 0
  let total = 0
  power.forEach((value, bin) => {
    sum += value * hertz(bin)
    total += value
  })
  return sum / total
}

export function shareAbove(power: Float64Array, limit: number) {
  const total = power.reduce((sum, value) => sum + value, 0)
  return power.reduce((sum, value, bin) => sum + (hertz(bin) >= limit ? value : 0), 0) / total
}

/** Pitch in Hz every 16 ms, or null where there is none. */
export function pitchTrack(samples: Float32Array): (number | null)[] {
  const soft = filter(samples.slice(), 'low', 3_000)
  const frames = Math.floor(soft.length / SLOW)
  const slow = new Float64Array(frames + PITCH_WINDOW + LONGEST + 1)
  for (let i = 0; i < frames; i++) slow[i] = soft[i * SLOW]!
  const loudest = slow.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
  const track: (number | null)[] = []
  for (let start = 0; start < frames; start += PITCH_WINDOW / 2) track.push(pitchAt(slow, start, loudest))
  return track
}

function energyOf(slow: Float64Array, start: number) {
  let energy = 0
  for (let i = start; i < start + PITCH_WINDOW; i++) energy += slow[i]! * slow[i]!
  return energy
}

function pitchAt(slow: Float64Array, start: number, loudest: number) {
  if (Math.sqrt(energyOf(slow, start) / PITCH_WINDOW) < loudest * 0.06) return null
  let running = 0
  let before = 1
  for (let lag = 1; lag <= LONGEST; lag++) {
    let sum = 0
    for (let i = start; i < start + PITCH_WINDOW; i++) {
      const step = slow[i]! - slow[i + lag]!
      sum += step * step
    }
    running += sum
    const difference = running ? (sum * lag) / running : 1
    // the first dip is the shortest period
    if (lag > SHORTEST && before < 0.25 && before <= difference) return PITCH_RATE / (lag - 1)
    before = difference
  }
  return null
}

/** Rise and fall of loudness every 16 ms, loudest is 1. */
export function envelopeOf(samples: Float32Array) {
  const size = HOP
  const levels = Array.from({ length: Math.ceil(samples.length / size) }, (_, i) => rms(samples.subarray(i * size, (i + 1) * size)))
  const most = Math.max(...levels)
  return levels.map((level) => level / most)
}

/** Times in seconds at which something starts. */
export function onsets(samples: Float32Array) {
  const levels = envelopeOf(samples)
  return levels.flatMap((level, i) => (level > 0.25 && level > 1.6 * (levels[i - 1] ?? 0) && !(level < 1.6 * (levels[i - 2] ?? 0)) ? [(i * HOP) / RATE] : []))
}

export interface Impression {
  /** Seconds. */
  length: number
  /** Octaves above 55 Hz. */
  pitch: number
  /** Semitones around the middle pitch, over the whole length. */
  melody: number[]
  /** Share of the sound that has a pitch. */
  voiced: number
  /** Octaves above 55 Hz. */
  colour: number
  /** Loudness in 12 steps over the first second. */
  rhythm: number[]
  onsets: number
}

const middle = (values: number[]) => values.toSorted((a, b) => a - b)[values.length >> 1] ?? 0
const octaves = (hz: number) => Math.log2(hz / 55)

export function listen(samples: Float32Array): Impression {
  const track = pitchTrack(samples)
  const heard = track.filter((hz) => hz !== null).map(octaves)
  const pitch = heard.length ? middle(heard) : 0
  let last = pitch
  const line = track.map((hz) => (last = hz === null ? last : octaves(hz)))
  const levels = envelopeOf(samples)
  const second = RATE / HOP
  return {
    length: samples.length / RATE,
    pitch,
    melody: Array.from({ length: STEPS }, (_, i) => 12 * (line[Math.floor((i * line.length) / STEPS)]! - pitch)),
    voiced: heard.length / track.length,
    colour: octaves(centroid(spectrum(samples))),
    rhythm: Array.from({ length: STEPS }, (_, i) => {
      const from = Math.floor((i * second) / STEPS)
      return Math.max(0, ...levels.slice(from, Math.max(from + 1, Math.floor(((i + 1) * second) / STEPS))))
    }),
    onsets: onsets(samples).length,
  }
}

const spreadOf = (a: number[], b: number[], apart = (steps: number) => Math.abs(steps)) =>
  Math.sqrt(a.reduce((sum, value, i) => sum + apart(value - b[i]!) ** 2, 0) / a.length)

/** Semitones, where notes an octave apart count as close. */
function interval(steps: number) {
  const size = Math.abs(steps)
  return Math.min(size, Math.abs(size - 12) + 4)
}

/** How unlike two sounds are. About 1 is clearly another animal. */
export function distance(a: Impression, b: Impression) {
  const parts = [
    (interval(12 * (a.pitch - b.pitch)) / 11) * Math.min(1, 2 * Math.min(a.voiced, b.voiced)),
    (a.colour - b.colour) * 0.9,
    Math.min(1.5, spreadOf(a.melody, b.melody, interval) / 7) * 0.8,
    (a.voiced - b.voiced) * 1.1,
    Math.log2(a.length / b.length) * 0.5,
    spreadOf(a.rhythm, b.rhythm) * 1.6,
    (a.onsets - b.onsets) * 0.12,
  ]
  return Math.sqrt(parts.reduce((sum, part) => sum + part * part, 0))
}
