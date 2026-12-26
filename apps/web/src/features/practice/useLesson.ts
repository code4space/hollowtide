import { useNavigate } from 'react-router-dom'
import type { PracticeId, PracticeView } from '@hollowtide/contracts'
import { useStartPracticeMutation } from '../../api/endpoints'
import { isConflict } from '../../api/errors'
import { useAppDispatch } from '../../app/store'
import { battleStarted } from '../battle/battleSlice'
import { PAGE_OF } from './lessons'

export function useLesson() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [start, { isLoading, error, originalArgs }] = useStartPracticeMutation()

  async function begin({ id, battle }: Pick<PracticeView, 'id' | 'battle'>, { replace = false } = {}) {
    if (!battle) return void navigate(PAGE_OF[id] ?? '/practice')
    const { data } = await start(id)
    if (!data) return
    dispatch(battleStarted(data))
    void navigate('/battle', { replace })
  }
  const starting: PracticeId | null = isLoading ? originalArgs ?? null : null
  return { begin, starting, error }
}

// Another fight is still open
export const isFighting = (error: unknown) => isConflict(error)
