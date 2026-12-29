import type { Ctx } from '../../hub/scene/canvas'

export type Draw = (ctx: Ctx, sprite: string, x: number, y: number, flip?: boolean) => void

const blinks = (time: number, beat: number) => (time + beat) % 4.3 > 4.14
const OILING = { round: 11, from: 6.4, until: 10.2 }
const GRUMBLE = { round: 16, from: 11, until: 15 }

// Passed by the clock since the frame before
const passes = (at: number, cycle: number) => (before: number, now: number) => Math.floor((now - at) / cycle) > Math.floor((before - at) / cycle)

// Not heard in every round, or nobody could bear it
const PRESSES = [7.7, 9.3].map((at) => passes(at, OILING.round * 3))
export const oils = (before: number, now: number) => PRESSES.some((pressed) => pressed(before, now))
export const grumbles = passes(GRUMBLE.from + 0.2, GRUMBLE.round * 4)

// Moth lifts the can, holds it to the axle and puts it down
export function mothAt(time: number, busy: boolean): string {
  const at = time % OILING.round
  if (busy && at > OILING.from && at < OILING.until) {
    const edge = Math.min(at - OILING.from, OILING.until - at)
    return edge < 0.22 ? 'moth-lift' : at % 1.6 > 1.3 ? 'moth-oil-1' : 'moth-oil'
  }
  return blinks(time, 1) ? 'moth-blink' : `moth-${Math.floor(time * 0.8) % 2}`
}
export const drips = (time: number) => {
  const at = time % OILING.round
  return at > OILING.from + 0.4 && at < OILING.until - 0.4
}

// Perrin only minds while it turns
export function keeperAt(time: number, turning: boolean): string {
  const at = time % GRUMBLE.round
  if (turning && at > GRUMBLE.from && at < GRUMBLE.until) return `keeper-ears${Math.floor(time * 1.4) % 2 ? '-1' : ''}`
  return blinks(time, 0) ? 'keeper-blink' : `keeper-${Math.floor(time * 0.7) % 2}`
}
