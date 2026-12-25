import { useState } from 'react'
import type { Balances, GoalView } from '@hollowtide/contracts'
import { useClaimGoalMutation } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { flyToPurse } from './flight'
import { addUp } from './goals'

export interface Claimed { id: number; goals: string[]; titles: string[]; balances: Partial<Balances> }
export interface Claims {
  busy: boolean
  error: unknown
  result: Claimed | null
  // Entries stamped since the journal was opened
  fresh: ReadonlySet<string>
  collect: (goals: GoalView[], from?: Element | null) => Promise<void>
  close: () => void
}

export function useClaims(): Claims {
  const [claim, { error }] = useClaimGoalMutation()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Claimed | null>(null)
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set())

  async function collect(goals: GoalView[], from?: Element | null) {
    if (busy || !goals.length) return
    setBusy(true)
    const start = from?.getBoundingClientRect()
    const won: { goal: GoalView; balances: Partial<Balances> }[] = []
    // One at a time, answers hold everything
    for (const goal of goals) {
      const { data } = await claim(goal.id)
      if (!data) break
      won.push({ goal, balances: data.balances })
      audio.play('claim')
      setFresh((before) => new Set(before).add(goal.id))
      void flyToPurse(data.balances, start)
    }
    setBusy(false)
    if (!won.length) return
    setResult((before) => ({
      id: (before?.id ?? 0) + 1,
      goals: won.map(({ goal }) => goal.title),
      titles: won.flatMap(({ goal }) => goal.titleReward ?? []),
      balances: addUp(won.map(({ balances }) => balances)),
    }))
  }

  return { busy, error, result, fresh, collect, close: () => setResult(null) }
}
