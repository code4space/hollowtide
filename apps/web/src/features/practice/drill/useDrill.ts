import { useState } from 'react'
import type { BattleAction, BattleView, DrillNumber, DrillPage, DrillResult, DrillView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import type { Gate, Spot } from '../../battle/deck/gate'
import type { Answer } from '../../battle/useBattle'
import { spotOf } from './places'

export type Speech = { kind: 'result'; result: DrillResult } | { kind: 'page'; page: DrillPage; at: number; of: number }

interface Options {
  battle: BattleView | null
  // Sending, or still showing the last turn
  busy: boolean
  act: (action: BattleAction) => Promise<Answer>
}

interface Said { turn: string; at: Spot; text: string; count: number }

// What came of the last turn, then what comes next
export function speechesOf({ result, pages }: DrillView): Speech[] {
  return [
    ...(result ? [{ kind: 'result' as const, result }] : []),
    ...pages.map((page, index) => ({ kind: 'page' as const, page, at: index + 1, of: pages.length })),
  ]
}
export const comparesOf = (speech: Speech): DrillNumber[] => (speech.kind === 'result' ? speech.result : speech.page).compare

// Leads through a drill, and says what is open meanwhile
export function useDrill({ battle, busy, act }: Options) {
  const [heard, setHeard] = useState({ turn: '', count: 0 })
  const [refusal, setRefusal] = useState<Said | null>(null)
  const [praise, setPraise] = useState<{ turn: string; at: Spot; step: number } | null>(null)

  const drill = battle?.drill ?? null
  const turn = battle ? `${battle.id} ${battle.version}` : ''
  const speeches = drill ? speechesOf(drill) : []
  const count = heard.turn === turn ? heard.count : 0
  const speech = busy ? null : (speeches[count] ?? null)
  const asks = !busy && !speech ? (drill?.asks ?? null) : null

  const refuse = (at: Spot, text: string) => setRefusal((last) => ({ turn, at, text, count: (last?.count ?? 0) + 1 }))
  const gate: Gate | null = asks && { cards: asks.cards, targets: asks.targets, reason: asks.refusal, refuse: (at) => refuse(at, asks.refusal) }

  async function perform(action: BattleAction) {
    setRefusal(null)
    setPraise(null)
    const at = battle && spotOf(battle, action)
    const { isTaken, refusal: reason } = await act(action)
    if (!asks || !at || !drill) return
    if (reason) {
      audio.play('miss')
      refuse(at, reason)
    } else if (isTaken) {
      audio.play('claim')
      setPraise({ turn, at, step: drill.at })
    }
  }

  return {
    battle, drill, speech, asks, gate, act: perform,
    refusal: !busy && refusal?.turn === turn ? refusal : null,
    forget: () => setRefusal(null),
    // Shown while the turn it earned plays
    praise: busy ? praise : null,
    goOn: () => setHeard({ turn, count: count + 1 }),
    again: () => setHeard({ turn, count: drill?.result ? 1 : 0 }),
  }
}

export type Drill = ReturnType<typeof useDrill>
