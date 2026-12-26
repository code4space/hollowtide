import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AdventureStep, ExpeditionView, IslandView } from '@hollowtide/contracts'
import { useChooseOptionMutation, useJoinExpeditionMutation, useLeaveExpeditionMutation, useMoveExpeditionMutation, useStartExpeditionMutation } from '../../api/endpoints'
import { useAppDispatch } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { wait } from '../../lib/motion'
import { battleStarted } from '../battle/battleSlice'
import { FERRY } from './map/pier'

export interface Scene { island: IslandView; expedition: ExpeditionView | null }
type Request = PromiseLike<{ data?: AdventureStep; error?: unknown }>

export function useExpeditionSteps(latest: Scene, onStep: () => void) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, starting] = useStartExpeditionMutation()
  const [join, joining] = useJoinExpeditionMutation()
  const [move, moving] = useMoveExpeditionMutation()
  const [choose, choosing] = useChooseOptionMutation()
  const [leave, leaving] = useLeaveExpeditionMutation()
  const [result, setResult] = useState<AdventureStep['result']>(null)
  const [error, setError] = useState<unknown>(null)
  // The map as it was, until the party arrives
  const [walk, setWalk] = useState<{ to: string; scene: Scene } | null>(null)
  const { island, expedition } = walk?.scene ?? latest

  async function run(request: Request, arrival = 0) {
    const [{ data, error: failure }] = await Promise.all([request, arrival ? wait(arrival) : null])
    setError(failure ?? null)
    if (!data?.battle) setWalk(null)
    if (!data) return
    onStep()
    setResult(data.result)
    if (data.result && Object.keys(data.result.balances).length) audio.play('reward', { delay: 0.4 })
    if (data.battle) {
      dispatch(battleStarted(data.battle))
      navigate('/battle')
    }
  }

  return {
    island, expedition, result, error,
    partyAt: expedition && (walk?.to ?? expedition.nodeId ?? FERRY),
    busy: walk !== null || [starting, joining, moving, choosing, leaving].some(({ isLoading }) => isLoading),
    start: (campId: string | null, creatureIds: string[]) => run(start({ islandId: island.id, campId, creatureIds })),
    // Whatever was just found stays on the slip
    join: async (creatureId: string) => setError((await join({ id: expedition!.id, creatureId })).error ?? null),
    move: (nodeId: string, arrival: number) => {
      setWalk({ to: nodeId, scene: latest })
      return run(move({ id: expedition!.id, nodeId }), arrival)
    },
    choose: (choiceId: string) => run(choose({ id: expedition!.id, choiceId })),
    leave: () => run(leave(expedition!.id)),
  }
}
