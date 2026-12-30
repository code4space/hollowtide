export const RATE = 32_000
export const TAU = Math.PI * 2

// control-rate step
export const BLOCK = 32
export const TABLE = 2048
// keeps the highs soft
const TOP = 9_000

export type Random = () => number
export type Curve = (seconds: number) => number

export function random(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function hash(text: string) {
  let value = 2_166_136_261
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16_777_619)
  return value >>> 0
}

export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const decibels = (db: number) => 10 ** (db / 20)
export const seconds = (time: number) => new Float32Array(Math.max(1, Math.round(time * RATE)))
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

const SINE = Float32Array.from({ length: TABLE }, (_, i) => Math.sin((TAU * i) / TABLE))
const COSINE = Float32Array.from({ length: TABLE }, (_, i) => Math.cos((TAU * i) / TABLE))

type Classic = 'sine' | 'triangle' | 'saw' | 'square' | 'pulse' | 'thin'
/** A drawn wave: 4-bit steps written as hex digits. */
type Drawn = `#${string}`
export type Wave = Classic | Drawn

const HARMONIC: Record<Classic, (k: number) => number> = {
  sine: (k) => (k === 1 ? 1 : 0),
  triangle: (k) => (k % 2 ? ((k % 4 === 1 ? 1 : -1) * 0.81) / (k * k) : 0),
  saw: (k) => ((k % 2 ? 1 : -1) * 0.64) / k,
  square: (k) => (k % 2 ? 1.27 / k : 0),
  pulse: (k) => (1.27 / k) * Math.sin(k * Math.PI * 0.25),
  thin: (k) => (1.7 / k) * Math.sin(k * Math.PI * 0.125),
}

const isDrawn = (wave: Wave): wave is Drawn => wave.startsWith('#')

/** Harmonics of a staircase as [sine, cosine]. */
function traced(wave: Drawn, k: number): readonly [number, number] {
  const count = wave.length - 1
  const edge = (Math.PI * k) / count
  let sine = 0
  let cosine = 0
  for (let i = 0; i < count; i++) {
    const height = parseInt(wave[i + 1]!, 16) / 7.5 - 1
    sine += height * Math.sin(edge * (2 * i + 1))
    cosine += height * Math.cos(edge * (2 * i + 1))
  }
  const scale = ((2 / count) * Math.sin(edge)) / edge
  return [sine * scale, cosine * scale]
}

function harmonic(wave: Wave, k: number): readonly [number, number] {
  if (isDrawn(wave)) return traced(wave, k)
  const height = HARMONIC[wave](k)
  return wave === 'pulse' || wave === 'thin' ? [0, height] : [height, 0]
}

const tables = new Map<Wave, Float32Array[]>()

function harmonicsFor(freq: number) {
  const limit = Math.max(1, Math.floor(TOP / freq))
  if (limit <= 16) return limit
  return Math.floor(16 * 1.15 ** Math.floor(Math.log(limit / 16) / Math.log(1.15)))
}

export function waveTable(wave: Wave, freq: number) {
  const count = wave === 'sine' ? 1 : harmonicsFor(freq)
  let known = tables.get(wave)
  if (!known) tables.set(wave, (known = []))
  const cached = known[count]
  if (cached) return cached
  const table = new Float32Array(TABLE + 1)
  for (let k = 1; k <= count; k++) {
    const soften = 1 - (k / (count + 1)) ** 2
    const [sine, cosine] = harmonic(wave, k)
    for (const [height, source] of [[sine, SINE], [cosine, COSINE]] as const) {
      const level = height * soften
      if (!level) continue
      for (let i = 0; i < TABLE; i++) table[i]! += level * source[(i * k) % TABLE]!
    }
  }
  table[TABLE] = table[0]!
  known[count] = table
  return table
}

/** Adds an oscillator; `bend` returns a frequency ratio. */
export function osc(out: Float32Array, wave: Wave, freq: number, gain: number, phase = 0, bend?: Curve) {
  const table = waveTable(wave, freq)
  const step = (freq * TABLE) / RATE
  let position = (phase % 1) * TABLE
  for (let start = 0; start < out.length; start += BLOCK) {
    const end = Math.min(start + BLOCK, out.length)
    const move = bend ? Math.min(TABLE - 1, step * bend(start / RATE)) : step
    for (let i = start; i < end; i++) {
      const index = position | 0
      const low = table[index]!
      out[i]! += gain * (low + (table[index + 1]! - low) * (position - index))
      position += move
      if (position >= TABLE) position -= TABLE
    }
  }
  return out
}

export function noise(out: Float32Array, gain: number, next: Random) {
  for (let i = 0; i < out.length; i++) out[i]! += gain * (next() * 2 - 1)
  return out
}

/** Adds an exponentially fading sine; `fade` is the time to -60 dB. */
export function ring(out: Float32Array, freq: number, gain: number, fade: number, start = 0) {
  if (freq > TOP) return out
  const decay = 10 ** (-3 / (fade * RATE))
  const angle = (TAU * freq) / RATE
  const a = 2 * decay * Math.cos(angle)
  const b = decay * decay
  let last = -Math.sin(angle) / decay
  let now = 0
  const from = Math.round(start * RATE)
  const end = Math.min(out.length, from + Math.ceil(fade * 1.3 * RATE))
  for (let i = from; i < end; i++) {
    out[i]! += gain * now
    const next = a * now - b * last
    last = now
    now = next
  }
  return out
}

export type FilterMode = 'low' | 'band' | 'high'

/** Zero-delay state variable filter, in place. */
export function filter(buffer: Float32Array, mode: FilterMode, cutoff: number | Curve, q = 0.7) {
  const k = 1 / q
  let first = 0
  let second = 0
  let g = 0
  let a1 = 0
  let a2 = 0
  let a3 = 0
  const tune = (freq: number) => {
    g = Math.tan((Math.PI * clamp(freq, 15, 14_000)) / RATE)
    a1 = 1 / (1 + g * (g + k))
    a2 = g * a1
    a3 = g * a2
  }
  const moving = typeof cutoff === 'function'
  if (!moving) tune(cutoff)
  for (let start = 0; start < buffer.length; start += BLOCK) {
    if (moving) tune(cutoff(start / RATE))
    const end = Math.min(start + BLOCK, buffer.length)
    for (let i = start; i < end; i++) {
      const input = buffer[i]!
      const v3 = input - second
      const band = a1 * first + a2 * v3
      const low = second + a2 * first + a3 * v3
      first = 2 * band - first
      second = 2 * low - second
      buffer[i] = mode === 'low' ? low : mode === 'band' ? band * k : input - k * band - low
    }
  }
  return buffer
}

export interface Shape {
  attack: number
  decay?: number
  sustain?: number
  release: number
}

/** Applies an envelope that lets go after `gate` seconds. */
export function envelope(buffer: Float32Array, gate: number, { attack, decay = 0.2, sustain = 1, release }: Shape) {
  const rise = Math.max(1, Math.round(attack * RATE))
  const held = Math.round(gate * RATE)
  const fall = 10 ** (-1 / (Math.max(0.001, decay) * RATE))
  const drop = 10 ** (-3 / (Math.max(0.002, release) * RATE))
  const tail = Math.min(256, buffer.length)
  let level = 0
  let extra = 1 - sustain
  for (let i = 0; i < buffer.length; i++) {
    if (i >= held) level *= drop
    else if (i < rise) level = 1 - (1 - i / rise) ** 2
    else {
      level = sustain + extra
      extra *= fall
    }
    const left = buffer.length - i
    buffer[i]! *= left < tail ? (level * left) / tail : level
  }
  return buffer
}

export function gainCurve(buffer: Float32Array, curve: Curve) {
  for (let start = 0; start < buffer.length; start += BLOCK) {
    const from = curve(start / RATE)
    const step = (curve((start + BLOCK) / RATE) - from) / BLOCK
    const end = Math.min(start + BLOCK, buffer.length)
    for (let i = start; i < end; i++) buffer[i]! *= from + step * (i - start)
  }
  return buffer
}

export function add(out: Float32Array, source: Float32Array, gain = 1, start = 0) {
  const from = Math.round(start * RATE)
  const end = Math.min(out.length, from + source.length)
  for (let i = from; i < end; i++) out[i]! += source[i - from]! * gain
  return out
}

/** Soft saturation, in place. */
export function drive(buffer: Float32Array, amount: number) {
  for (let i = 0; i < buffer.length; i++) {
    const value = buffer[i]! * amount
    buffer[i] = value / (1 + Math.abs(value))
  }
  return buffer
}

/** Coarse steps in height and time, in place. Expects peaks near 1. */
export function crush(buffer: Float32Array, bits: number, hold: number) {
  const steps = 2 ** (bits - 1) - 1
  for (let i = 0; i < buffer.length; i += hold) {
    const value = Math.round(buffer[i]! * steps) / steps
    buffer.fill(value, i, i + hold)
  }
  return buffer
}

/** Evens out note loudness by its loudest 50 ms. */
export function level(buffer: Float32Array, target = 0.2) {
  const size = Math.min(buffer.length, Math.round(RATE * 0.05))
  let loudest = 0
  for (let start = 0; start + size <= buffer.length; start += size) {
    let sum = 0
    for (let i = start; i < start + size; i++) sum += buffer[i]! ** 2
    loudest = Math.max(loudest, sum / size)
  }
  if (loudest === 0) return buffer
  const gain = target / Math.sqrt(loudest)
  for (let i = 0; i < buffer.length; i++) buffer[i]! *= gain
  return buffer
}
