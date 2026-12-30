import { useCallback, useEffect, useRef, useState } from 'react'
import type { BattleAction, BattleStep, Stance } from '@hollowtide/contracts'
import {
  api, useBattleActionMutation, useForfeitBattleMutation, useGetActiveBattleQuery, useLeadBattleMutation,
} from '../../api/endpoints'
import { codeOf, errorMessage, isConflict, isUnreached } from '../../api/errors'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { toast } from '../../ui/toast'
import { openingConsumed } from './battleSlice'
import type { Led } from './mate/useHelm'
import { usePlayback } from './usePlayback'

export interface Answer { isTaken: boolean; refusal: string | null; step?: BattleStep; error?: unknown }
const NO_ANSWER: Answer = { isTaken: false, refusal: null }

// The page is gone, the fight still ended
const tellAfar = (won: boolean) => toast(won ? 'The fight ended without you there. You won, and everything is saved.' : 'The fight ended without you there. This one was lost.', { tone: won ? 'good' : 'plain' })

export function useBattle() {
  const dispatch = useAppDispatch()
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const opening = useAppSelector((state) => state.battle.opening)
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  const playback = usePlayback(speed)
  const { final, playing, play, reset, clear } = playback
  const [sendAction, actionState] = useBattleActionMutation()
  const [sendForfeit, forfeitState] = useForfeitBattleMutation()
  const [sendLead, leadState] = useLeadBattleMutation()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState<unknown>()
  const started = useRef(false)
  const here = useRef(true)
  const [mountedAt] = useState(Date.now)
  // ignore cache from earlier visits
  const fresh = (active.fulfilledTimeStamp ?? 0) >= mountedAt

  const refreshAll = useCallback(
    () => dispatch(api.util.invalidateTags(['Player', 'Gacha', 'Roster', 'Creature', 'Battle', 'Adventure', 'Tower', 'Almanac', 'Journal', 'Deep'])),
    [dispatch],
  )
  const settle = useCallback((step: BattleStep) => { if (step.battle.winner !== null) refreshAll() }, [refreshAll])

  useEffect(() => {
    here.current = true
    return () => { here.current = false }
  }, [])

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

  const busy = playing || actionState.isLoading || forfeitState.isLoading || leadState.isLoading

  async function resume() {
    const { data, isSuccess } = await active.refetch()
    // A failed answer still carries the old board
    if (!isSuccess) return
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
    setError(undefined)
    const result = await request()
    if (result.data) {
      play(final, result.data)
      settle(result.data)
      if (!here.current && result.data.battle.winner !== null) tellAfar(result.data.battle.winner === 0)
      return { isTaken: true, refusal: null, step: result.data }
    }
    if (!here.current) return NO_ANSWER
    if (!isConflict(result.error)) setError(result.error)
    if (codeOf(result.error) === 'drill_step') {
      return { isTaken: false, refusal: errorMessage(result.error) }
    }
    if (isConflict(result.error)) await resume()
    return { ...NO_ANSWER, error: result.error }
  }

  const act = (action: BattleAction) =>
    run(() => sendAction({ battleId: final!.id, version: final!.version, action }))
  const forfeit = () => run(() => sendForfeit(final!.id))

  // A move may count although its answer got lost
  async function catchUp(): Promise<Led> {
    const { data, isSuccess } = await active.refetch()
    if (!isSuccess) return { way: 'missed' }
    if (!data.battle) {
      await resume()
      return { way: 'stopped' }
    }
    if (data.battle.version === final!.version) return { way: 'missed' }
    reset(data.battle)
    setNotice('The line went dead for a moment. The fight went on.')
    return { way: 'missed' }
  }
  // One move of the first mate
  async function lead(stance: Stance): Promise<Led> {
    const { isTaken, step, error: trouble } = await run(() => sendLead({ battleId: final!.id, version: final!.version, stance }))
    if (isTaken) return { way: 'played', note: step?.mate }
    return isUnreached(trouble) ? catchUp() : { way: 'stopped' }
  }

  return {
    ...playback,
    active,
    loading: active.isFetching || (!fresh && !active.isError),
    busy,
    notice,
    error,
    act,
    lead,
    forfeit,
  }
}
