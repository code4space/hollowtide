import { Navigate, useParams } from 'react-router-dom'
import type { PracticeBoard } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetGuideQuery, useGetPracticeQuery } from '../../api/endpoints'
import { personOf } from '../../lib/art'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { ResumeBattle } from '../battle/ResumeBattle'
import { Slate } from './board/Slate'
import { CatchingLesson } from './catching/CatchingLesson'
import { ElementsLesson } from './elements/ElementsLesson'
import { EvolutionLesson } from './evolution/EvolutionLesson'
import { isFighting, useLesson } from './useLesson'
import './board/slate.css'

const PAGES = { elements: ElementsLesson, evolution: EvolutionLesson, catching: CatchingLesson }

// Some lessons have a door, and so an address, of their own
export default function PracticePage({ lesson: fixed }: { lesson?: keyof typeof PAGES }) {
  const { id } = useParams()
  const lesson = fixed ?? id
  if (!lesson) return <Board />
  const Page = Object.hasOwn(PAGES, lesson) ? PAGES[lesson as keyof typeof PAGES] : null
  return Page ? <Page /> : <Navigate to="/practice" replace />
}

function Greeting({ lessons }: PracticeBoard) {
  const done = lessons.filter((lesson) => lesson.done).length
  return (
    <header className="pixel shallows-greeting">
      <img src={personOf('perrin')} alt="" width={64} height={64} draggable={false} />
      <div>
        <p><strong>Perrin</strong> Between two tides the water stands still for an hour. Nothing you do in it counts, so make your mistakes here. They are cheaper.</p>
        <p className="shallows-count" data-testid="practice-count">{done === lessons.length ? 'You know all of it. They still like the company.' : `${done} of ${lessons.length} learned`}</p>
      </div>
    </header>
  )
}

function Board() {
  const board = useGetPracticeQuery()
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  const { begin, starting, error } = useLesson()
  const hasLocked = board.data?.lessons.some(({ open }) => !open) ?? false
  const locks = useGetGuideQuery(undefined, { skip: !hasLocked }).data?.locks ?? []
  const fight = active.data?.battle

  return (
    <Screen title="Slack Water" testId="screen-practice" scene="battle/drybell" track="cove">
      <QueryState query={board} skeleton={<Skeleton height={180} count={3} />}>
        {({ lessons }) => {
          const next = lessons.find(({ open, done }) => open && !done)
          return (
            <>
              <Greeting lessons={lessons} />
              {(fight || isFighting(error)) && <ResumeBattle mode={fight?.mode ?? 'practice'} />}
              {!isFighting(error) && <ErrorAlert error={error} />}
              <ol className="slates" aria-label="Lessons">
                {lessons.map((lesson, index) => (
                  <Slate
                    key={lesson.id}
                    lesson={lesson}
                    index={index}
                    isNext={lesson === next && !fight}
                    isStarting={starting === lesson.id}
                    isBusy={starting !== null || (lesson.battle && Boolean(fight))}
                    opensWith={locks.find(({ feature }) => feature === lesson.feature)?.opensWith}
                    onStart={() => void begin(lesson)}
                  />
                ))}
              </ol>
            </>
          )
        }}
      </QueryState>
    </Screen>
  )
}
