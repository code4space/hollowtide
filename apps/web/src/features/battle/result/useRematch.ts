import { useNavigate } from 'react-router-dom'
import type { BattleView } from '@hollowtide/contracts'
import { useStartBattleMutation } from '../../../api/endpoints'
import { useAppDispatch, useAppSelector } from '../../../app/store'
import { battleStarted } from '../battleSlice'

// Only where nothing is at stake
export function useRematch({ mode, winner }: BattleView) {
  const team = useAppSelector((state) => state.battle.lastTeam)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [start, { isLoading }] = useStartBattleMutation()
  if (mode !== 'normal' || winner !== 1 || !team) return null

  return {
    isLoading,
    run: async () => {
      const { data } = await start({ mode, creatureIds: team })
      if (data) dispatch(battleStarted(data))
      else navigate('/prepare')
    },
  }
}
