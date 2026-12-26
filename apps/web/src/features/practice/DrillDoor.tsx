import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { PracticeId } from '@hollowtide/contracts'
import { useGetActiveBattleQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { ErrorState, Skeleton } from '../../ui/states'
import { isFighting, useLesson } from './useLesson'

// An address that leads straight into its drill
export function DrillDoor({ lesson }: { lesson: PracticeId }) {
  const navigate = useNavigate()
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  const { begin, error } = useLesson()
  const hasKnocked = useRef(false)
  const { isFetching, isSuccess } = active
  const fight = active.data?.battle
  const failure = active.error ?? error

  useEffect(() => {
    if (isFetching || !isSuccess || hasKnocked.current) return
    hasKnocked.current = true
    if (!fight) void begin({ id: lesson, battle: true }, { replace: true })
    // Their own drill goes on, any other fight comes first
    else void navigate(fight.lesson === lesson ? '/battle' : '/practice', { replace: true })
  })
  useEffect(() => {
    if (isFighting(error)) void navigate('/practice', { replace: true })
  }, [error, navigate])

  return (
    <Screen title="Slack Water" back="/practice" testId="screen-drill-door" scene="battle/drybell" track="cove">
      {failure
        ? <><ErrorState error={failure} onRetry={() => (error ? void begin({ id: lesson, battle: true }, { replace: true }) : void active.refetch())} /><Link className="btn" to="/practice">All lessons</Link></>
        : <Skeleton height={180} count={2} />}
    </Screen>
  )
}
