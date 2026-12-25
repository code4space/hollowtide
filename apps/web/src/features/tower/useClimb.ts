import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TowerStep } from '@hollowtide/contracts'
import { useChooseBoonMutation, useClimbTowerMutation, useLeaveTowerMutation, useStartTowerMutation } from '../../api/endpoints'
import { useAppDispatch } from '../../app/store'
import { battleStarted } from '../battle/battleSlice'

export function useClimb() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, starting] = useStartTowerMutation()
  const [climb, climbing] = useClimbTowerMutation()
  const [choose, choosing] = useChooseBoonMutation()
  const [leave, leaving] = useLeaveTowerMutation()
  const [error, setError] = useState<unknown>(null)
  const busy = [starting, climbing, choosing, leaving].some(({ isLoading }) => isLoading)

  async function run(request: PromiseLike<{ data?: TowerStep; error?: unknown }>) {
    const { data, error: failure } = await request
    setError(failure ?? null)
    if (!data?.battle) return
    dispatch(battleStarted(data.battle))
    navigate('/battle')
  }

  return { busy, error, run, start, climb, choose, leave }
}
