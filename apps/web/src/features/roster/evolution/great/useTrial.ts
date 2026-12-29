import { useNavigate } from 'react-router-dom'
import type { TrialBody } from '@hollowtide/contracts'
import { useStartTrialMutation } from '../../../../api/endpoints'
import { isConflict } from '../../../../api/errors'
import { useAppDispatch } from '../../../../app/store'
import { battleStarted } from '../../../battle/battleSlice'

// Down to the still water, by hand and as often as one likes
export function useTrial(id: string) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, { isLoading, error }] = useStartTrialMutation()

  async function run(body: TrialBody) {
    const { data } = await start({ id, ...body })
    if (!data) return
    dispatch(battleStarted(data))
    navigate('/battle')
  }
  return { run, isLoading, error, busyElsewhere: isConflict(error) }
}
