import { useNavigate } from 'react-router-dom'
import type { StartBattleBody } from '@hollowtide/contracts'
import { useStartBattleMutation } from '../../../api/endpoints'
import { isConflict } from '../../../api/errors'
import { useAppDispatch } from '../../../app/store'
import { battleStarted, teamSent } from '../battleSlice'

export function useStart() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, { isLoading, error }] = useStartBattleMutation()

  async function run(body: StartBattleBody) {
    const { data, error: refusal } = await start(body)
    if (data) {
      dispatch(battleStarted(data))
      dispatch(teamSent(body.creatureIds))
    }
    // a battle is open already
    if (data || isConflict(refusal)) navigate('/battle')
  }
  return { run, isLoading, error: isConflict(error) ? undefined : error }
}
