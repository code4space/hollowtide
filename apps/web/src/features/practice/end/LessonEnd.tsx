import { useEffect, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Balances, PracticeId } from '@hollowtide/contracts'
import { useGetPlayerQuery, useGetPracticeQuery } from '../../../api/endpoints'
import { useAppSelector } from '../../../app/store'
import { audio } from '../../../audio/AudioManager'
import { personOf } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { pressed } from '../../../ui/feel'
import { Button } from '../../../ui/Button'
import { RewardList } from '../../../ui/RewardList'
import { ErrorAlert } from '../../../ui/states'
import { useHush } from '../../guide/hush'
import { NOTES } from '../lessons'
import { useLesson } from '../useLesson'
import './end.css'

interface Props {
  lesson: PracticeId
  // Nobody loses a rehearsal
  won?: boolean
  team?: readonly string[]
  balances?: Partial<Balances>
  onAgain?: () => void
}

const LINE_MS = 260

const LINES = {
  paid: 'That is in your head now. And this is for your trouble, the first time only.',
  won: 'Still in your head, I see. Good. That is the whole point.',
  lost: 'Off already? Nobody is hurt, nobody is cross. The water stands still here whenever you like.',
}

export function LessonEnd({ lesson, won = true, team, balances = {}, onAgain }: Props) {
  const lessons = useGetPracticeQuery().data?.lessons ?? []
  const { begin, starting, error } = useLesson()
  const before = useAppSelector((state) => state.practice.before)
  const real = won && before?.lesson === lesson ? before.to : null
  const own = lessons.find(({ id }) => id === lesson)
  const next = lessons.find(({ id, open, done }) => open && !done && id !== lesson)
  // The guide goes first, as long as there is one
  const { data: player } = useGetPlayerQuery()
  const step = won && !real ? player?.journey.step : null
  // Until the guide has heard of it
  const waits = step?.to === `/practice/${lesson}`
  const paid = Object.values(balances).some(Boolean)
  useHush(true, 'aside')
  const again = onAgain ?? (() => void begin({ id: lesson, battle: true }))

  useEffect(() => {
    audio.jingle(won ? 'victory' : 'defeat')
    NOTES[lesson].learned.forEach((_, index) => audio.play('tick', { delay: (index + 1) * LINE_MS, level: 0.6 }))
  }, [won, lesson])

  return (
    <section className="lesson-end" data-won={won} aria-labelledby="lesson-end-title" data-testid="lesson-end">
      <ul className="lesson-end-team" aria-hidden>
        {(team ?? [NOTES[lesson].form]).map((form) => (
          <li key={form}><Familiar form={form} seed={`end-${form}`} scene={{ place: 'result', outcome: won ? 'won' : 'lost' }} react={{ kind: won ? 'win' : 'lose', key: lesson }} /></li>
        ))}
      </ul>
      <div className="pixel panel lesson-end-slip">
        <header>
          <p className="type-label">{own?.title ?? 'Lesson'}</p>
          <h2 id="lesson-end-title">{won ? 'Learned' : 'Not this time'}</h2>
        </header>
        <ol className="lesson-end-lines" aria-label="What to remember">
          {NOTES[lesson].learned.map((line, index) => <li key={line} style={{ '--wait': `${(index + 1) * LINE_MS}ms` } as CSSProperties}>{line}</li>)}
        </ol>
        <div className="lesson-end-pay">
          <img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} />
          <p><strong>Perrin</strong> {!won ? LINES.lost : paid ? LINES.paid : LINES.won}</p>
          <RewardList balances={balances} />
        </div>
        {step && !waits && <p className="lesson-end-step"><strong>Next step</strong> {step.task}</p>}
        <ErrorAlert error={error} />
        <nav className="lesson-end-answers" aria-label="Next">
          <Link className="btn btn-orange" to="/practice" onClick={pressed} data-testid="lesson-board">All lessons</Link>
          <Button weight={real || step || (won && next) ? 'normal' : 'primary'} disabled={starting !== null} onClick={again} data-focus-first={(!real && !step && !(won && next)) || undefined} data-testid="lesson-again">{won ? 'Again' : 'Try again'}</Button>
          {step && <Link className="btn btn-yellow" to={step.to} aria-disabled={waits || undefined} onClick={waits ? (event) => event.preventDefault() : pressed} data-focus-first data-testid="lesson-onward">On we go</Link>}
          {!real && !step && won && next && <Button weight="primary" disabled={starting !== null} onClick={() => void begin(next)} data-focus-first data-testid="lesson-next">Next: {next.title}</Button>}
          {real && <Link className="btn btn-yellow" to={real} onClick={pressed} data-focus-first data-testid="lesson-real">Now for real</Link>}
        </nav>
      </div>
    </section>
  )
}
