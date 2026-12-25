import { RATE } from './dsp.ts'

export interface Room {
  seconds: number
  /** 0 is open, 1 is muffled. */
  dark: number
}

const LINES = [647, 743, 839, 953, 1051, 1163, 1289, 1429]
const DIFFUSERS = [113, 179, 263]
const PREDELAY = 320
// room runs at half rate
const HALF = RATE / 2

export type Stereo = [Float32Array, Float32Array]

/** Eight-line feedback delay network; loops are warmed with their own tail. */
export function reverb(send: Float32Array, out: Stereo, { seconds, dark }: Room, loop: boolean) {
  const half = send.length >> 1
  const starts = Int32Array.from(LINES, (_, i) => LINES.slice(0, i).reduce((sum, size) => sum + size, 0))
  const lines = new Float32Array(LINES.reduce((sum, size) => sum + size, 0))
  const gains = LINES.map((size) => 10 ** ((-3 * size) / (seconds * HALF)))
  const spots = new Int32Array(8)
  const damp = new Float64Array(8)
  const read = new Float64Array(8)
  const write = new Float64Array(8)
  const early = DIFFUSERS.map((size) => new Float32Array(size))
  const earlyAt = new Int32Array(3)
  const softness = 0.15 + dark * 0.65
  const [left, right] = out
  const warm = loop ? Math.min(half, Math.round(seconds * 1.1 * HALF)) : 0
  let lastLeft = 0
  let lastRight = 0

  for (let step = -warm; step < half; step++) {
    let source = step - PREDELAY
    if (source < 0) source = loop ? (source + half * 2) % half : -1
    let input = source < 0 ? 0 : (send[source * 2]! + send[source * 2 + 1]!) * 0.5
    for (let d = 0; d < 3; d++) {
      const line = early[d]!
      const at = earlyAt[d]!
      const held = line[at]!
      const fed = input + held * 0.6
      line[at] = fed
      input = held - fed * 0.6
      earlyAt[d] = at + 1 === line.length ? 0 : at + 1
    }
    for (let i = 0; i < 8; i++) {
      const value = lines[starts[i]! + spots[i]!]!
      damp[i] = value + (damp[i]! - value) * softness
      read[i] = damp[i]! * gains[i]!
    }
    const a0 = read[0]! + read[1]!, a1 = read[0]! - read[1]!, a2 = read[2]! + read[3]!, a3 = read[2]! - read[3]!
    const a4 = read[4]! + read[5]!, a5 = read[4]! - read[5]!, a6 = read[6]! + read[7]!, a7 = read[6]! - read[7]!
    const b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3, b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7
    const scale = 0.35355339
    write[0] = (b0 + b4) * scale + input
    write[1] = (b1 + b5) * scale - input
    write[2] = (b2 + b6) * scale + input
    write[3] = (b3 + b7) * scale - input
    write[4] = (b0 - b4) * scale + input
    write[5] = (b1 - b5) * scale + input
    write[6] = (b2 - b6) * scale - input
    write[7] = (b3 - b7) * scale - input
    for (let i = 0; i < 8; i++) {
      const at = spots[i]!
      lines[starts[i]! + at] = write[i]!
      spots[i] = at + 1 === LINES[i] ? 0 : at + 1
    }

    const wetLeft = (read[0]! - read[2]! + read[4]! - read[6]!) * 0.5
    const wetRight = (read[1]! - read[3]! + read[5]! - read[7]!) * 0.5
    if (step >= 0) {
      left[step * 2]! += (lastLeft + wetLeft) * 0.5
      left[step * 2 + 1]! += wetLeft
      right[step * 2]! += (lastRight + wetRight) * 0.5
      right[step * 2 + 1]! += wetRight
    }
    lastLeft = wetLeft
    lastRight = wetRight
  }
}

/** Ping-pong delay that softens with each repeat. */
export function echo(send: Float32Array, out: Stereo, time: number, feedback: number, loop: boolean, room?: Float32Array) {
  const size = Math.round(time * RATE)
  const near = new Float32Array(size)
  const far = new Float32Array(size)
  const [left, right] = out
  const warm = loop ? Math.min(send.length, size * 6) : 0
  let at = 0
  let softNear = 0
  let softFar = 0
  const across = Math.sqrt(feedback)
  for (let step = -warm; step < send.length; step++) {
    const input = send[step < 0 ? step + send.length : step]!
    softNear += (near[at]! - softNear) * 0.42
    softFar += (far[at]! - softFar) * 0.42
    near[at] = input + softFar * feedback
    far[at] = softNear * across
    if (step >= 0) {
      left[step]! += softNear * 0.85 + softFar * 0.2
      right[step]! += softFar * 0.85 + softNear * 0.2
      if (room) room[step]! += (softNear + softFar) * 0.2
    }
    at = at + 1 === size ? 0 : at + 1
  }
}
