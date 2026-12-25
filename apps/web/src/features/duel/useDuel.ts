import { useEffect } from 'react'
import type { BattleAction, DuelStep } from '@hollowtide/contracts'
import { useDuelActionMutation, useForfeitDuelMutation, useGetCurrentDuelQuery } from '../../api/endpoints'
import { isConflict } from '../../api/errors'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { usePlayback } from '../battle/usePlayback'
import { duelHeard, stepsShown } from './duelSlice'

// More missed steps than this are not replayed
const REPLAY_LIMIT = 3

export function useDuel() {
  const dispatch = useAppDispatch()
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const { view, steps, heardAt, missed, line } = useAppSelector((state) => state.duel)
  const current = useGetCurrentDuelQuery()
  const playback = usePlayback(speed)
  const { final, playing, follow, catchUp } = playback
  const [sendAction, acting] = useDuelActionMutation()
  const [sendForfeit, forfeiting] = useForfeitDuelMutation()

  useEffect(() => {
    if (!view) return
    if (steps.length <= REPLAY_LIMIT) for (const { duel, events, opening } of steps) follow({ battle: duel.battle, events, opening })
    catchUp(view.battle)
    if (steps.length) dispatch(stepsShown())
  }, [view, steps, follow, catchUp, dispatch])

  const behind = final?.version !== view?.battle.version
  const busy = playing || behind || acting.isLoading || forfeiting.isLoading

  async function run(request: PromiseLike<{ data?: DuelStep; error?: unknown }>) {
    const { data, error } = await request
    if (data) dispatch(duelHeard(data))
    else if (isConflict(error)) void current.refetch()
  }
  const act = (action: BattleAction) => {
    if (view && !busy) void run(sendAction({ duelId: view.id, version: view.battle.version, action }))
  }
  const forfeit = () => {
    if (view) void run(sendForfeit(view.id))
  }
  const error = acting.error ?? forfeiting.error

  return { ...playback, view, heardAt, missed, line, current, busy, act, forfeit, error: isConflict(error) ? undefined : error }
}
