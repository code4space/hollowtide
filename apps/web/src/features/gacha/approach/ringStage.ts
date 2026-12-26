import type { Touch } from '@hollowtide/contracts'
import { clamp } from '../../../stage/canvas'
import type { Playing } from './Playing'

// Where the page sees the middle of the light, in its own pixels
export interface Seen { x: number; y: number; glow: number }

// Whoever paints the rings, together with the guest in the middle of them
export interface RingStage {
  attend: (rings: Playing | null) => void
  heed?: (verdicts: readonly Touch[]) => void
}

// How much closer than the glade an approach is seen at first
export const CLOSER = 4 / 3

const MARGIN = 9
const PLAIN = { half: 32, tall: 68 }
// The light fits around the body it belongs to
export function reachOf(body: { half: number; tall: number } | null) {
  const { half, tall } = body ?? PLAIN
  return { glow: Math.round(clamp(Math.max(half, tall / 2) + MARGIN, 40, 53)), chest: Math.round(tall / 2) }
}
