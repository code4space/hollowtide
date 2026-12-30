import type { NatureId } from '@hollowtide/contracts'
import { LOOKS_BACK, partingOf } from '../scene/partings'

// Somebody leaves: it turns, and its steps light up
export const PART = { turns: 0.5, trail: 1.2 } as const
const SOONEST = 1.9

// Off the stone and into the water, on the stair
const DIPS = 0.35
export function dipsAt(nature: NatureId | null): number {
  const { waits, lasts } = partingOf(nature)
  return waits + lasts * DIPS
}

// Nobody reads while it still looks back
export function wordsAfter(nature: NatureId | null): number {
  const { waits, lasts, back } = partingOf(nature)
  return Math.max(SOONEST, waits + lasts * (back === undefined ? 1 : LOOKS_BACK[1]))
}
