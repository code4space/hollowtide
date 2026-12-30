import type { RingView } from '@hollowtide/contracts'

// Told apart by brightness as well, for eyes that mix up colours
export const ZONE_INKS = { perfect: '#ffe27a', good: '#5fce6a', wait: '#9257e0' } as const

// Farther away than this a touch means nothing at all
const REACH = 2

export type ZoneAt = 'far' | 'early' | 'good' | 'perfect' | 'late'
type Windows = Pick<RingView, 'meets' | 'perfect' | 'good'>
export function zoneAt({ meets, perfect, good }: Windows, t: number): ZoneAt {
  const off = t - meets
  if (Math.abs(off) <= perfect) return 'perfect'
  if (Math.abs(off) <= good) return 'good'
  if (off > 0) return 'late'
  return off >= -good * REACH ? 'early' : 'far'
}

// From -1, much too early, to 1. The gold lies in the middle
export const leanAt = (off: number, { good }: Pick<Windows, 'good'>) => Math.max(-1, Math.min(1, off / (good * REACH)))
// How much of the whole timeline each half takes, in percent
export function sharesOf({ perfect, good }: Pick<Windows, 'perfect' | 'good'>) {
  const whole = good * REACH
  return { gold: (perfect / whole) * 50, green: (good / whole) * 50 }
}
