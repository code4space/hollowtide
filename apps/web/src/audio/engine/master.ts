import { RATE, TAU } from './dsp.ts'

export const CEILING = 0.86

interface Biquad {
  b0: number
  b1: number
  b2: number
  a1: number
  a2: number
}

type BiquadMode = 'low' | 'high'

function pass(mode: BiquadMode, freq: number, q: number): Biquad {
  const angle = (TAU * freq) / RATE
  const cos = Math.cos(angle)
  const alpha = Math.sin(angle) / (2 * q)
  const a0 = 1 + alpha
  const edge = mode === 'low' ? 1 - cos : 1 + cos
  return { b0: edge / 2 / a0, b1: (mode === 'low' ? edge : -edge) / a0, b2: edge / 2 / a0, a1: (-2 * cos) / a0, a2: (1 - alpha) / a0 }
}

const WARM = 6400
const SMOOTH = [pass('low', 9200, 0.54), pass('low', 9200, 1.31)] as const
const RUMBLE = 1 - (TAU * 24) / RATE

/** Removes rumble and rolls off harsh highs, starting from the state the tail leaves. */
export function polish(buffer: Float32Array, loop: boolean) {
  const [one, two] = SMOOTH
  let last = 0, clean = 0, a = 0, b = 0, c = 0, d = 0
  const frames = buffer.length
  for (let step = loop ? -Math.min(frames, WARM) : 0; step < frames; step++) {
    const input = buffer[step < 0 ? step + frames : step]!
    clean = input - last + RUMBLE * clean
    last = input
    const middle = one.b0 * clean + a
    a = one.b1 * clean - one.a1 * middle + b
    b = one.b2 * clean - one.a2 * middle
    const output = two.b0 * middle + c
    c = two.b1 * middle - two.a1 * output + d
    d = two.b2 * middle - two.a2 * output
    if (step >= 0) buffer[step] = output
  }
}

function weighting(): [Biquad, Biquad] {
  const tilt = Math.tan((Math.PI * 1681.974) / RATE)
  const high = 10 ** (3.99984 / 20)
  const mid = high ** 0.4996667
  const a0 = 1 + tilt / 0.7071752 + tilt * tilt
  const shelf = {
    b0: (high + (mid * tilt) / 0.7071752 + tilt * tilt) / a0,
    b1: (2 * (tilt * tilt - high)) / a0,
    b2: (high - (mid * tilt) / 0.7071752 + tilt * tilt) / a0,
    a1: (2 * (tilt * tilt - 1)) / a0,
    a2: (1 - tilt / 0.7071752 + tilt * tilt) / a0,
  }
  return [shelf, pass('high', 38.135, 0.5003)]
}

const WEIGHTING = weighting()

/** Power of overlapping windows, weighted like an ear. */
function windows(channels: Float32Array[], windowSeconds: number) {
  const hop = Math.round((windowSeconds / 4) * RATE)
  const count = Math.floor(channels[0]!.length / hop)
  const hops = new Array<number>(count).fill(0)
  const [one, two] = WEIGHTING
  for (const channel of channels) {
    let a = 0, b = 0, c = 0, d = 0
    for (let block = 0; block < count; block++) {
      let sum = 0
      const end = (block + 1) * hop
      for (let i = block * hop; i < end; i++) {
        const input = channel[i]!
        const middle = one.b0 * input + a
        a = one.b1 * input - one.a1 * middle + b
        b = one.b2 * input - one.a2 * middle
        const output = two.b0 * middle + c
        c = two.b1 * middle - two.a1 * output + d
        d = two.b2 * middle - two.a2 * output
        sum += output * output
      }
      hops[block]! += sum / hop
    }
  }
  if (hops.length < 4) return [hops.reduce((sum, value) => sum + value, 0) / Math.max(1, hops.length)]
  return hops.slice(3).map((_, i) => (hops[i]! + hops[i + 1]! + hops[i + 2]! + hops[i + 3]!) / 4)
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

/** Gated loudness in LUFS, after ITU-R BS.1770. */
export const loudness = (channels: Float32Array[]) => gated(windows(channels, 0.4))

function gated(blocks: number[]) {
  if (blocks.length === 1) return toLoudness(blocks[0]!)
  const open = blocks.filter((power) => toLoudness(power) > -70)
  if (!open.length) return -Infinity
  const gate = toLoudness(mean(open)) - 10
  return toLoudness(mean(open.filter((power) => toLoudness(power) > gate)))
}

/** Loudness of a short sound, halfway between all of it and its loudest moment. */
export function shortLoudness(...channels: Float32Array[]) {
  const blocks = windows(channels, 0.1)
  return (gated(blocks) + toLoudness(Math.max(...blocks))) / 2
}

const toLoudness = (power: number) => (power > 0 ? -0.691 + 10 * Math.log10(power) : -Infinity)

const GRAIN = 128

function grainPeak(channel: Float32Array, layers: readonly Float32Array[], from: number, to: number) {
  let high = 0
  let low = 0
  for (let i = from; i < to; i++) {
    let sum = channel[i]!
    if (sum > high) high = sum
    if (sum < low) low = sum
    for (const layer of layers) {
      sum += layer[i]!
      if (sum > high) high = sum
      if (sum < low) low = sum
    }
  }
  return Math.max(high, -low)
}

/**
 * Linked look-ahead limiter. Each channel stays under the ceiling alone and with
 * one layer after another on top, and all share one gain so the stems keep their balance.
 */
export function limit(channels: Float32Array[], layers: readonly Float32Array[], loop: boolean) {
  const targets = [...channels, ...layers]
  const frames = targets[0]!.length
  const count = Math.ceil(frames / GRAIN)
  const needed = new Float32Array(count).fill(1)
  for (const channel of channels) {
    for (let grain = 0; grain < count; grain++) {
      const peak = grainPeak(channel, layers, grain * GRAIN, Math.min(frames, (grain + 1) * GRAIN))
      if (peak * needed[grain]! > CEILING) needed[grain] = CEILING / peak
    }
  }
  if (needed.every((gain) => gain === 1)) return
  const at = (index: number) => needed[loop ? (index + count) % count : Math.min(count - 1, Math.max(0, index))]!
  const reach = 6
  const held = needed.map((_, grain) => {
    let least = 1
    for (let i = -reach - 1; i <= reach + 1; i++) least = Math.min(least, at(grain + i))
    return least
  })
  const smooth = held.map((_, grain) => {
    let sum = 0
    for (let i = -reach; i <= reach; i++) sum += held[loop ? (grain + i + count) % count : Math.min(count - 1, Math.max(0, grain + i))]!
    return sum / (2 * reach + 1)
  })
  for (const target of targets) {
    for (let grain = 0; grain < count; grain++) {
      const from = smooth[grain]!
      const to = smooth[loop ? (grain + 1) % count : Math.min(count - 1, grain + 1)]!
      if (from === 1 && to === 1) continue
      const end = Math.min(frames, (grain + 1) * GRAIN)
      for (let i = grain * GRAIN; i < end; i++) target[i]! *= from + ((to - from) * (i - grain * GRAIN)) / GRAIN
    }
  }
}
