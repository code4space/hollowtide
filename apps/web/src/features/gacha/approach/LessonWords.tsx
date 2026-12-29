import { zoneIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TASKS, type Task } from './Drill'
import type { Lesson } from './Playing'
import { Timeline } from './Timeline'
import { lineFor } from './words'

export function LessonWords({ lesson: { task, done, say, answer, ring } }: { lesson: Lesson }) {
  const { title, text } = lineFor(task, say, answer)
  return (
    <span key={`${done} ${say}`} className="approach-lesson" data-say={say} data-task={task} data-verdict={answer?.verdict} data-testid="approach-lesson" aria-hidden>
      {title && <b>{title}</b>}
      <small>{text}</small>
      {answer && answer.verdict !== 'ignored' && <Timeline step={answer} ring={ring} large />}
    </span>
  )
}

const NAMES: Record<Task, string> = { perfect: 'Perfect', good: 'Good', wait: 'Not yet', thorns: 'Thorns', hold: 'Hold' }
const PICTURES: Partial<Record<Task, string>> = { perfect: zoneIcon('perfect'), good: zoneIcon('good'), wait: zoneIcon('wait') }

// What there is to try, and the way past all of it
export function LessonFoot({ lesson: { kind, done }, onSkip }: { lesson: Lesson; onSkip: () => void }) {
  return (
    <div className="lesson-foot">
      <p className="lesson-note">Only practice. Nothing counts yet.</p>
      <ol className="lesson-tasks" aria-label="What there is to try">
        {TASKS[kind].map((task, i) => (
          <li key={task} data-task={task} data-done={i < done || undefined} aria-current={i === done ? 'step' : undefined}>
            {PICTURES[task] ? <Icon src={PICTURES[task]} size={24} /> : <i className="lesson-sign" aria-hidden />}
            <span>{NAMES[task]}</span>
          </li>
        ))}
      </ol>
      <Button weight="quiet" size="small" onClick={onSkip} data-testid="lesson-skip">I know this</Button>
    </div>
  )
}
