import type { SoundName } from '../../../../audio/AudioManager'
import type { Ctx, Spot } from '../../../../stage/canvas'
import { chance, dot } from '../../../../stage/strokes'
import type { Cue } from '../../show/cues'
import type { Arrival } from '../arrivals'
import type { Body } from '../ways'
import { FLAT } from './ripples'

// Out of the water in a way of its own. The stone comes up below it
export interface Rising extends Arrival {
  alone: true
  // Shares of the way in which the stone rises
  stone: readonly [number, number]
  cues: (length: number) => Cue[]
}

const { sin, cos, PI, round, max, min } = Math
export const INKS = ['#ffffff', '#bff0f2', '#6fc0cc', '#2f7f98'] as const
// Above the water, until the stone is there
export const standsAt = ([x, y]: Spot, more: Partial<Body> = {}): Partial<Body> => ({ x, y, afloat: true, ...more })
export const heard = (length: number, cues: readonly [share: number, sound: SoundName, pitch?: number, level?: number][]): Cue[] => cues.map(([share, sound, pitch, level]) => ({ at: share * length, sound, pitch, level }))

// As high as the view allows, a head has to fit
export const upTo = (lift: number, tall: number, room = Infinity) => max(0, min(lift, room - tall - 6))

// Water thrown up in a ring, share runs from the blow to the last drop
export function crown(ctx: Ctx, x: number, y: number, reach: number, high: number, share: number, salt = 0) {
  if (share <= 0 || share >= 1) return
  const count = round(reach * 0.9)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * PI * 2
    const own = 0.6 + chance(i, salt) * 0.6
    const far = reach * (0.35 + share * 0.65) * own
    const up = sin(min(1, share * 1.15) * PI) * high * own
    dot(ctx, x + cos(angle) * far, y + sin(angle) * far * FLAT - up, share < 0.6 && i % 3 === 0 ? 2 : 1, INKS[i % 3]!)
  }
}
// Water that runs off whoever has just come out of it
export function runs(ctx: Ctx, x: number, y: number, half: number, tall: number, share: number, time: number) {
  if (share <= 0 || share >= 1) return
  for (let i = 0; i < 26; i++) {
    const fall = (time * 1.9 + chance(i, 7)) % 1
    const px = x + (chance(i, 8) - 0.5) * half * 2
    ctx.globalAlpha = 1 - share
    ctx.fillStyle = INKS[i % 3]!
    ctx.fillRect(round(px), round(y - tall * (1 - fall) * (0.4 + chance(i, 9) * 0.6)), 1, 2 + (i % 3))
  }
  ctx.globalAlpha = 1
}
// The surface bulges, lit from inside
export function bulge(ctx: Ctx, x: number, y: number, wide: number, high: number) {
  if (high < 1) return
  for (let row = 0; row <= high; row++) {
    const half = round(wide * Math.sqrt(1 - (row / (high + 0.5)) ** 2))
    ctx.fillStyle = row > high - 2 ? '#d8f8f4' : row > high * 0.66 ? '#4d9fb0' : row > high * 0.3 ? '#236a86' : '#164a68'
    ctx.fillRect(round(x) - half, round(y) - row, half * 2, 1)
    ctx.fillStyle = '#86c4bd'
    ctx.fillRect(round(x) - half, round(y) - row, 2, 1)
  }
}
