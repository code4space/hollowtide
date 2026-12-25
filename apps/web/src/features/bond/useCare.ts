import { useRef, useState } from 'react'
import type { CareAct, CareResult, Treat } from '@hollowtide/contracts'
import { useCareMutation } from '../../api/endpoints'
import { answerTo, type Reaction } from '../../life/reactions'
import { useRankUps } from './useRankUps'

export type CareAnswer = Pick<CareResult, 'act' | 'outcome' | 'text' | 'gained' | 'wish' | 'learned'> & { spent: boolean }
export interface CareEvents {
  // Lets the stage play the reaction, voice and all
  onReact?: (kinds: readonly Reaction[]) => void
}

export const treatFor = (act: CareAct) => (act === 'feed' || act === 'gift' ? act : null)

export function useCare(creatureId: string, { onReact }: CareEvents = {}) {
  const [send, { error, reset }] = useCareMutation()
  const [doing, setDoing] = useState<CareAct | null>(null)
  const [answered, setAnswered] = useState<{ by: string; answer: CareAnswer } | null>(null)
  const { celebrate, ...ranks } = useRankUps()
  const asking = useRef(false)

  async function doAct(act: CareAct, item?: Treat): Promise<CareResult | null> {
    // State alone lets a double click through
    if (asking.current) return null
    asking.current = true
    setDoing(act)
    setAnswered(null)
    const { data } = await send({ id: creatureId, act, ...(item && { item }) })
    asking.current = false
    setDoing(null)
    if (!data) return null

    const { companion, outcome, gained } = data
    const { text, wish, learned } = data
    setAnswered({ by: creatureId, answer: { act, outcome, text, gained, wish, learned, spent: !gained && outcome !== 'disliked' } })
    const grew = celebrate(companion, companion.creature.bond.affinity - gained)
    onReact?.(answerTo(act, outcome, grew))
    return data
  }

  return {
    doAct, doing, error, celebrate, ...ranks,
    answer: answered?.by === creatureId ? answered.answer : null,
    dismiss: () => {
      setAnswered(null)
      reset()
    },
  }
}
