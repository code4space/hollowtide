import { useLocation, useNavigate } from 'react-router-dom'
import type { StartSleeperBody } from '@hollowtide/contracts'
import { useStartSleeperMutation } from '../../api/endpoints'
import { isConflict } from '../../api/errors'
import { useAppDispatch } from '../../app/store'
import { battleStarted, diveSent } from '../battle/battleSlice'
import { diveTo } from './sleepers'

// Down to a Sleeper, from its page or once more after a defeat
export function useDive() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const dispatch = useAppDispatch()
  const [start, { isLoading, error }] = useStartSleeperMutation()

  async function run(body: StartSleeperBody) {
    const { data, error: refusal } = await start(body)
    if (data) {
      dispatch(battleStarted(data))
      dispatch(diveSent(body))
    }
    if (data) navigate('/battle')
    // Another fight is open already. From its own result, the team step says so
    else if (isConflict(refusal)) navigate(pathname === '/battle' ? diveTo(body.sleeperId, body.restless ? 'restless' : body.depth) : '/battle')
    return !refusal
  }
  return { run, isLoading, error: isConflict(error) ? undefined : error }
}
