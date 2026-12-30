import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { PracticeId } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetPracticeQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { ErrorState, Skeleton } from '../../ui/states'
import { isFighting, useLesson } from './useLesson'

// The guide may just have opened it
const AFRESH = { refetchOnMountOrArgChange: true }

// An address that leads straight into its drill
export function DrillDoor({ lesson }: { lesson: PracticeId }) {
  const navigate = useNavigate()
  const active = useGetActiveBattleQuery(undefined, AFRESH)
  const board = useGetPracticeQuery(undefined, AFRESH)
  const { begin, error } = useLesson()
  const hasKnocked = useRef(false)
  const isKnown = [active, board].every(({ isFetching, isSuccess }) => isSuccess && !isFetching)
  const fight = active.data?.battle
  const isOpen = board.data?.lessons.some(({ id, open }) => id === lesson && open)
  const failure = active.error ?? board.error ?? error

  useEffect(() => {
    if (!isKnown || hasKnocked.current) return
    hasKnocked.current = true
    if (!fight && isOpen) void begin({ id: lesson, battle: true }, { replace: true })
    // The board says what comes first
    else void navigate(fight?.lesson === lesson ? '/battle' : '/practice', { replace: true })
  })
  useEffect(() => {
    if (isFighting(error)) void navigate('/practice', { replace: true })
  }, [error, navigate])

  const retry = () => {
    if (error) return void begin({ id: lesson, battle: true }, { replace: true })
    if (active.error) void active.refetch()
    if (board.error) void board.refetch()
  }

  return (
    <Screen title="Slack Water" back="/practice" testId="screen-drill-door" scene="battle/drybell" track="cove">
      {failure
        ? <><ErrorState error={failure} onRetry={retry} /><Link className="btn" to="/practice">All lessons</Link></>
        : <Skeleton height={180} count={2} />}
    </Screen>
  )
}
