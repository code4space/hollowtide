import { BLOCK, clamp, noise, RATE, TABLE, TAU, waveTable, type Curve, type Random, type Wave } from '../engine/dsp.ts'
import type { Metal, Source } from './voice.ts'

const LOWEST = 24
const HIGHEST = 7_000
// noise values per period of the pitch
const GRAINS = 9

function wave(out: Float32Array, kind: Wave, pitch: Curve, gain: number) {
  let position = 0
  for (let start = 0; start < out.length; start += BLOCK) {
    const freq = clamp(pitch(start / RATE), LOWEST, HIGHEST)
    const table = waveTable(kind, freq)
    const step = (freq * TABLE) / RATE
    const end = Math.min(start + BLOCK, out.length)
    for (let i = start; i < end; i++) {
      const index = position | 0
      const low = table[index]!
      out[i]! += gain * (low + (table[index + 1]! - low) * (position - index))
      position += step
      if (position >= TABLE) position -= TABLE
    }
  }
}

function metal(out: Float32Array, { ratio, index }: Metal, pitch: Curve, gain: number) {
  const span = out.length / RATE
  const sine = waveTable('sine', LOWEST)
  const turn = TABLE / TAU
  // table sizes are powers of two
  const wrap = TABLE - 1
  let carrier = 0
  let bender = 0
  for (let start = 0; start < out.length; start += BLOCK) {
    const time = start / RATE
    const freq = clamp(pitch(time), LOWEST, HIGHEST)
    const step = (freq * TABLE) / RATE
    // keeps sidebands below the top
    const bright = Math.min(index * Math.exp((-3 * time) / span), Math.max(0, (9_000 / freq - 1) / ratio))
    const end = Math.min(start + BLOCK, out.length)
    for (let i = start; i < end; i++) {
      const place = carrier + bright * turn * sine[bender & wrap]!
      const index = Math.floor(place)
      const low = sine[index & wrap]!
      out[i]! += gain * (low + (sine[(index & wrap) + 1]! - low) * (place - index))
      carrier += step
      bender += step * ratio
    }
  }
}

function grain(out: Float32Array, pitch: Curve, gain: number, next: Random) {
  let held = 0
  let clock = 1
  for (let start = 0; start < out.length; start += BLOCK) {
    const step = Math.min(1, (pitch(start / RATE) * GRAINS) / RATE)
    const end = Math.min(start + BLOCK, out.length)
    for (let i = start; i < end; i++) {
      clock += step
      if (clock >= 1) {
        clock -= 1
        held = next() * 2 - 1
      }
      out[i]! += gain * held
    }
  }
}

/** Adds one source that follows a pitch curve in Hz. */
export function sound(out: Float32Array, source: Source, pitch: Curve, gain: number, next: Random) {
  if (source === 'air') noise(out, gain, next)
  else if (source === 'grain') grain(out, pitch, gain, next)
  else if (typeof source === 'object') metal(out, source, pitch, gain)
  else wave(out, source, pitch, gain)
}
