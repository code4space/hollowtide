import type { MasteryView } from '@hollowtide/contracts'

// How far the next name of the family is, from the last one
export function wayTo({ earned, next, gifts }: Pick<MasteryView, 'earned' | 'next' | 'gifts'>): number {
  if (next === null) return 1
  const from = gifts.reduce((most, { at }) => (at <= earned ? Math.max(most, at) : most), 0)
  return (earned - from) / (next - from)
}
