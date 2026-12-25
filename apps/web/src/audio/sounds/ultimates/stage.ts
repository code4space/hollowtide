import { decibels, hash, random, RATE, seconds, type Curve, type Random } from '../../engine/dsp.ts'
import { limit, polish, shortLoudness } from '../../engine/master.ts'
import { reverb, type Stereo } from '../../engine/space.ts'
import type { Part } from './beats.ts'

/** Sound, gain, start in seconds, and place from -1 on the left to 1 on the right. */
export type Placed = readonly [sound: Float32Array, gain?: number, start?: number, pan?: number | Curve]

export interface Scene {
  /** Whole length in seconds, with its tail. */
  length: number
  /** Loudness in dB beside the usual one. */
  gain?: number
  room?: number
  /** Seconds the room rings. */
  hall?: number
  /** 0 is a bright room, 1 a muffled one. */
  dark?: number
  make: (next: Random) => Placed[]
}

export interface Ultimate {
  rise: Scene
  strike: Scene
}

const LOUDNESS: Record<Part, number> = { rise: -16, strike: -9.5 }
const HALL = 1.1
const DARK = 0.4
const FADE: Record<Part, number> = { rise: 0.05, strike: 0.35 }
const TURN = 64
// samples until a part may be loud
const EDGE = 24

function place(out: Stereo, [sound, gain = 1, start = 0, pan = 0]: Placed) {
  const [left, right] = out
  const from = Math.round(start * RATE)
  const count = Math.min(sound.length, left.length - from)
  for (let block = 0; block < count; block += TURN) {
    const side = typeof pan === 'number' ? pan : pan(block / RATE)
    const angle = ((Math.min(1, Math.max(-1, side)) + 1) * Math.PI) / 4
    const near = gain * Math.cos(angle) * Math.SQRT2
    const far = gain * Math.sin(angle) * Math.SQRT2
    for (let i = block; i < Math.min(block + TURN, count); i++) {
      left[from + i]! += sound[i]! * near
      right[from + i]! += sound[i]! * far
    }
  }
}

/** From one side to the other in `length` seconds. */
export const across = (length: number, from = -0.9, to = 0.9): Curve => (t) => from + (to - from) * Math.min(1, t / length)

/** Mixes one half of an ultimate and brings it to its loudness. */
export function perform({ length, gain = 0, room = 0.2, hall = HALL, dark = DARK, make }: Scene, name: string, part: Part): Stereo {
  // the reverb works on pairs of samples
  const frames = () => new Float32Array(2 * Math.ceil(seconds(length).length / 2))
  const out: Stereo = [frames(), frames()]
  for (const placed of make(random(hash(`${name} ${part}`)))) place(out, placed)
  if (room) reverb(out[0].map((value, i) => (value + out[1][i]!) * 0.5 * room), out, { seconds: hall, dark }, false)
  for (const side of out) polish(side, false)
  for (const side of out) for (let i = 0; i < EDGE; i++) side[i]! *= i / EDGE
  const fade = FADE[part] * RATE
  for (const side of out) for (let i = Math.max(0, Math.floor(side.length - fade)); i < side.length; i++) side[i]! *= ((side.length - 1 - i) / fade) ** 1.5
  // a second pass makes up for limited peaks
  for (let pass = 0; pass < 2; pass++) {
    const lift = decibels(LOUDNESS[part] + gain - shortLoudness(...out))
    for (const side of out) for (let i = 0; i < side.length; i++) side[i]! *= lift
    limit(out, null, false)
  }
  return out
}
