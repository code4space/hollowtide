import { useNavigate } from 'react-router-dom'
import { skipToken } from '@reduxjs/toolkit/query'
import type { BattleView } from '@hollowtide/contracts'
import { useGetCreatureQuery, useGetPlayerQuery, useStartBattleMutation, useStartTrialMutation } from '../../../api/endpoints'
import { useAppDispatch, useAppSelector } from '../../../app/store'
import { useDive } from '../../deep/useDive'
import { battleStarted } from '../battleSlice'

// Down again to the same one, with whoever went last time
function useSecondDive({ mode, winner, boss }: BattleView) {
  const last = useAppSelector((state) => state.battle.lastDive)
  const loadout = useGetPlayerQuery(undefined, { skip: mode !== 'deep' }).data?.loadout
  const dive = useDive()
  const sleeper = boss?.sleeper
  if (mode !== 'deep' || winner !== 1 || !sleeper) return null
  const { id: sleeperId, depth, restless } = sleeper
  const sameOne = last?.sleeperId === sleeperId && last.depth === depth
  const creatureIds = sameOne ? last.creatureIds : loadout
  const body = creatureIds?.length ? { sleeperId, depth, creatureIds, ...(restless && { restless }) } : null
  return body && { isLoading: dive.isLoading, error: dive.error, run: () => dive.run(body) }
}

// The same friends, before the same water
function useSecondLook({ rewards }: BattleView) {
  const trial = rewards?.trial
  const last = useAppSelector((state) => state.battle.lastTrial)
  const isKnown = last?.id === trial?.creatureId
  // After a reload the creature itself remembers
  const { data: creature } = useGetCreatureQuery(trial && !trial.passed && !isKnown ? trial.creatureId : skipToken)
  const [start, { isLoading, error }] = useStartTrialMutation()
  const dispatch = useAppDispatch()
  if (!trial || trial.passed) return null
  const path = creature?.evolutions.find((one) => one.trial && !one.trial.passed)
  const creatureIds = rewards.creatures.map(({ id }) => id)
  const body = isKnown ? last : path && creatureIds.includes(trial.creatureId) ? { id: trial.creatureId, targetSpeciesId: path.speciesId, creatureIds } : null
  return body && {
    isLoading,
    error,
    run: async () => {
      const { data } = await start(body)
      if (data) dispatch(battleStarted(data))
    },
  }
}

// Only where nothing is at stake
export function useRematch(battle: BattleView) {
  const { mode, winner } = battle
  const deeper = useSecondDive(battle)
  const closer = useSecondLook(battle)
  const team = useAppSelector((state) => state.battle.lastTeam)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [start, { isLoading }] = useStartBattleMutation()
  if (deeper) return deeper
  if (mode === 'trial') return closer
  if (mode !== 'normal' || winner !== 1 || !team) return null

  return {
    isLoading,
    error: undefined,
    run: async () => {
      const { data } = await start({ mode, creatureIds: team })
      if (data) dispatch(battleStarted(data))
      else navigate('/prepare')
    },
  }
}
