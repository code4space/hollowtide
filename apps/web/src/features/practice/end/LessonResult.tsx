import { useEffect, useRef } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { Screen } from '../../../ui/Screen'
import { LessonEnd } from './LessonEnd'

// Takes the place of the usual result after a practice fight
export function LessonResult({ battle }: { battle: BattleView }) {
  const page = useRef<HTMLDivElement>(null)
  const { lesson, winner, units, rewards } = battle
  useEffect(() => {
    page.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [])
  if (!lesson) return null
  return (
    <Screen title="Slack Water" back="/practice" testId="screen-result" scene="battle/drybell" track="cove">
      <div ref={page}>
        <LessonEnd lesson={lesson} won={winner === 0} team={units.filter(({ side }) => side === 0).map(({ sprite }) => sprite)} balances={rewards?.balances} />
      </div>
    </Screen>
  )
}
