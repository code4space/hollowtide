import { Link } from 'react-router-dom'
import type { GuideView, JourneyStepView, LessonView } from '@hollowtide/contracts'
import { useGetGuideQuery, useGetPracticeQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { menuIcon, personOf } from '../../lib/art'
import { ErrorState } from '../../ui/states'
import { StepProgress } from '../guide/StepProgress'
import { Pencilled } from './parts'
import './lessons.css'

const HERE = '/journal'
interface Learned extends LessonView { number: number }

const Lines = ({ text }: { text: string[] }) => <ul className="lesson-lines">{text.map((line) => <li key={line}>{line}</li>)}</ul>

function Now({ step, text }: { step: JourneyStepView; text: string[] }) {
  return (
    <article className="lesson-now" data-testid="lesson-now">
      <header>
        <img src={personOf('perrin')} alt="" width={64} height={64} draggable={false} />
        <div>
          <p className="type-label">Step {step.at} of {step.of}</p>
          <h2>{step.title}</h2>
        </div>
      </header>
      <p className="lesson-tip">{step.tip}</p>
      <Lines text={text} />
      <div className="lesson-task">
        <strong>{step.task}</strong>
        <StepProgress step={step} />
        {step.to !== HERE && <Link className="btn btn-orange" to={step.to} onClick={() => audio.play('click')} data-focus-first data-testid="lesson-go">Take me there</Link>}
      </div>
    </article>
  )
}

const Lesson = ({ id, number, title, text }: Learned) => (
  <article className="lesson-past" data-testid={`lesson-${id}`}>
    <p className="type-label">Step {number}</p>
    <h3>{title}</h3>
    <Lines text={text} />
  </article>
)

// The same things, played instead of read
function Played() {
  const { data } = useGetPracticeQuery()
  if (!data) return null
  const done = data.lessons.filter((lesson) => lesson.done).length
  const next = data.lessons.find((lesson) => lesson.open && !lesson.done)
  return (
    <aside className="lesson-played" aria-label="Lessons to play" data-testid="lessons-played">
      <img src={menuIcon('practice')} alt="" width={48} height={48} draggable={false} />
      <div>
        <strong>Rather play than read?</strong>
        <p>{next ? `Next at Slack Water: ${next.title}. ${done} of ${data.lessons.length} learned.` : `${done} of ${data.lessons.length} learned. All of them can be played again.`}</p>
      </div>
      <nav aria-label="Lessons to play">
        <Link className="btn btn-dark btn-small" to="/practice" onClick={() => audio.play('click')} data-testid="lessons-practice">To Slack Water</Link>
        <Link className="btn btn-white btn-small" to="/practice/elements" onClick={() => audio.play('click')} data-testid="lessons-elements">The wheel of elements</Link>
      </nav>
    </aside>
  )
}

function Book({ journey: { step }, lessons }: GuideView) {
  const learned = lessons.map((lesson, i) => ({ ...lesson, number: i + 1 })).filter(({ state }) => state === 'done').reverse()
  // The current step fills about two lessons
  const onLeft = Math.max(0, Math.ceil(learned.length / 2) - (step ? 1 : 0))
  const [left, right] = [learned.slice(0, onLeft), learned.slice(onLeft)]
  return (
    <>
      <section className="log-page" data-side="left" aria-label={step ? 'Now, and lately' : 'Lately'}>
        {step && <Now step={step} text={lessons.find(({ state }) => state === 'now')?.text ?? []} />}
        <Played />
        {left.map((lesson) => <Lesson key={lesson.id} {...lesson} />)}
      </section>
      <section className="log-page" data-side="right" aria-label="Before that">
        {right.map((lesson) => <Lesson key={lesson.id} {...lesson} />)}
      </section>
    </>
  )
}

export function LessonsPage() {
  const guide = useGetGuideQuery()
  if (guide.data) return <Book {...guide.data} />
  return (
    <section className="log-page lesson-wait">
      {guide.isError ? <ErrorState error={guide.error} onRetry={guide.refetch} /> : (
        <div role="status" data-testid="skeleton">
          <span className="sr-only">Loading</span>
          <Pencilled />
        </div>
      )}
    </section>
  )
}
