import { useNavigate } from 'react-router-dom'
import type { StartSleeperBody } from '@hollowtide/contracts'
import { useStartSleeperMutation } from '../../api/endpoints'
import { isConflict } from '../../api/errors'
import { useAppDispatch } from '../../app/store'
import { battleStarted, diveSent } from '../battle/battleSlice'

// Down to a Sleeper, from its page or once more after a defeat
export function useDive() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, { isLoading, error }] = useStartSleeperMutation()

  async function run(body: StartSleeperBody) {
    const { data, error: refusal } = await start(body)
    if (data) {
      dispatch(battleStarted(data))
      dispatch(diveSent(body))
    }
    // a battle is open already
    if (data || isConflict(refusal)) navigate('/battle')
    return !refusal
  }
  return { run, isLoading, error: isConflict(error) ? undefined : error }
}
