import { useState } from 'react'
import type { Balances, CreatureView, GoalView } from '@hollowtide/contracts'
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
  // Friends who joined, still waiting to be met
  joined: readonly CreatureView[]
  greet: () => void
  collect: (goals: GoalView[], from?: Element | null) => Promise<void>
  close: () => void
}

export function useClaims(): Claims {
  const [claim, { error }] = useClaimGoalMutation()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Claimed | null>(null)
  const [joined, setJoined] = useState<readonly CreatureView[]>([])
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
      const { balances, familiar } = data
      won.push({ goal, balances })
      if (familiar) setJoined((waiting) => [...waiting, familiar])
      audio.play('claim')
      setFresh((before) => new Set(before).add(goal.id))
      void flyToPurse(balances, start)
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

  return { busy, error, result, fresh, joined, greet: () => setJoined(([, ...rest]) => rest), collect, close: () => setResult(null) }
}
