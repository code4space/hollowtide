import { hash, level, random, RATE, type Random } from '../engine/dsp.ts'
import { CEILING, polish } from '../engine/master.ts'
import { reverb } from '../engine/space.ts'

export interface Recipe {
  /** Loudness in dB. */
  gain: number
  /** Reverb amount. */
  room?: number
  /** Seconds a wide open space rings on. */
  hall?: number
  make: (next: Random) => Float32Array
}

const REFERENCE = 0.28
const FULL_ROOM = { seconds: 1.3, dark: 0.35 }
const HALL = { seconds: 3.6, dark: 0.4 }

/** Turns a recipe into finished mono samples. */
export function cook({ gain, room, hall, make }: Recipe, name: string): Float32Array {
  const dry = make(random(hash(name)))
  const tail = hall ?? (room ? 0.5 : 0.01)
  const out = new Float32Array(2 * Math.ceil((dry.length + tail * RATE) / 2))
  out.set(dry)
  if (room) {
    const send = out.map((value) => value * room)
    reverb(send, [out, out], hall ? HALL : FULL_ROOM, false)
  }
  polish(out, false)
  level(out, REFERENCE * 10 ** (gain / 20))
  const fade = Math.min(out.length, Math.round(RATE * (hall ? hall * 0.8 : room ? 0.25 : 0.008)))
  let peak = 0
  for (let i = 0; i < out.length; i++) {
    const left = out.length - 1 - i
    if (left < fade) out[i]! *= left / fade
    peak = Math.max(peak, Math.abs(out[i]!))
  }
  if (peak > CEILING) for (let i = 0; i < out.length; i++) out[i]! *= CEILING / peak
  return out
}
