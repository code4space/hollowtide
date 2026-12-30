import { useState } from 'react'
import type { BondStep, CompanionView, CreatureView } from '@hollowtide/contracts'

export interface RankUpNews { creature: CreatureView; step: BondStep }

export const stepsBetween = (ladder: readonly BondStep[], before: number, after: number) => ladder.filter(({ at }) => at > before && at <= after)

// One at a time, in the order they came
export function useRankUps() {
  const [queue, setQueue] = useState<RankUpNews[]>([])

  function celebrate({ creature, ladder }: CompanionView, before: number) {
    const steps = stepsBetween(ladder, before, creature.bond.affinity)
    setQueue((waiting) => [...waiting, ...steps.map((step) => ({ creature, step }))])
    return steps.length > 0
  }

  return {
    rankUp: queue[0] ?? null,
    waiting: Math.max(0, queue.length - 1),
    nextRank: () => setQueue((waiting) => waiting.slice(1)),
    skipRanks: () => setQueue([]),
    celebrate,
  }
}
