import { useCallback, useEffect, useRef, useState } from 'react'
import type { BattleAction, BattleStep } from '@hollowtide/contracts'
import {
  api, useBattleActionMutation, useForfeitBattleMutation, useGetActiveBattleQuery,
} from '../../api/endpoints'
import { codeOf, errorMessage, isConflict } from '../../api/errors'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { openingConsumed } from './battleSlice'
import { usePlayback } from './usePlayback'

export interface Answer { isTaken: boolean; refusal: string | null }
const NO_ANSWER: Answer = { isTaken: false, refusal: null }

export function useBattle() {
  const dispatch = useAppDispatch()
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const opening = useAppSelector((state) => state.battle.opening)
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  const playback = usePlayback(speed)
  const { final, playing, play, reset, clear } = playback
  const [sendAction, actionState] = useBattleActionMutation()
  const [sendForfeit, forfeitState] = useForfeitBattleMutation()
  const [notice, setNotice] = useState('')
  const started = useRef(false)
  const [mountedAt] = useState(Date.now)
  // ignore cache from earlier visits
  const fresh = (active.fulfilledTimeStamp ?? 0) >= mountedAt

  const refreshAll = useCallback(
    () => dispatch(api.util.invalidateTags(['Player', 'Gacha', 'Roster', 'Creature', 'Battle', 'Adventure', 'Tower', 'Almanac', 'Journal', 'Deep'])),
    [dispatch],
  )
  const settle = useCallback((step: BattleStep) => { if (step.battle.winner !== null) refreshAll() }, [refreshAll])

  useEffect(() => {
    // a rematch opens over the finished one
    if (opening) {
      started.current = true
      const { battle, opening: board } = opening
      play(board ? { ...board, order: battle.order } : battle, opening)
      settle(opening)
      dispatch(openingConsumed())
    } else if (!started.current && fresh && !active.isFetching && active.data?.battle) {
      started.current = true
      reset(active.data.battle)
    }
  }, [opening, fresh, active.isFetching, active.data, play, reset, settle, dispatch])

  const busy = playing || actionState.isLoading || forfeitState.isLoading

  async function resume() {
    const { data } = await active.refetch()
    if (!data) return
    if (data.battle) {
      reset(data.battle)
      setNotice('The battle had moved on. Resumed from the server.')
    } else {
      clear()
      refreshAll()
      setNotice('This battle has already ended. Anything you earned was saved.')
    }
  }

  // Answers with the reason when a drill wants something else
  async function run(request: () => Promise<{ data?: BattleStep; error?: unknown }>): Promise<Answer> {
    if (!final || busy) return NO_ANSWER
    setNotice('')
    const result = await request()
    if (result.data) {
      play(final, result.data)
      settle(result.data)
      return { isTaken: true, refusal: null }
    }
    if (codeOf(result.error) === 'drill_step') {
      return { isTaken: false, refusal: errorMessage(result.error) }
    }
    if (isConflict(result.error)) await resume()
    return NO_ANSWER
  }

  const act = (action: BattleAction) =>
    run(() => sendAction({ battleId: final!.id, version: final!.version, action }))
  const forfeit = () => run(() => sendForfeit(final!.id))

  const error = actionState.error ?? forfeitState.error

  return {
    ...playback,
    active,
    loading: active.isFetching || (!fresh && !active.isError),
    busy,
    notice,
    error: isConflict(error) ? undefined : error,
    act,
    forfeit,
  }
}
