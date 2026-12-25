import type { Feature, JourneyView } from '@hollowtide/contracts'
import type { GuideMemory } from './memory'

// More at once are told on one card
const MOST_CARDS = 3

export type News =
  | { kind: 'one'; feature: Feature; more: number }
  | { kind: 'many'; features: Feature[] }
  | { kind: 'goodbye' }

// Compared with what was told, so reloads and other devices change nothing
export function nextNews({ open, step }: JourneyView, { seen, goodbye }: Pick<GuideMemory, 'seen' | 'goodbye'>): News | null {
  const waiting = open.filter((feature) => !seen.includes(feature))
  if (waiting.length > MOST_CARDS) return { kind: 'many', features: waiting }
  if (waiting.length) return { kind: 'one', feature: waiting[0]!, more: waiting.length - 1 }
  return step === null && !goodbye ? { kind: 'goodbye' } : null
}
