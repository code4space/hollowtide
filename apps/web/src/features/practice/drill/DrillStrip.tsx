import { audio } from '../../../audio/AudioManager'
import { personOf, uiIcon } from '../../../lib/art'
import type { Drill } from './useDrill'

const turnsLeft = (count: number) => (count === 0 ? 'Take your time' : count === 1 ? 'One turn left' : `${count} turns left`)

function wordsOf({ drill, asks, speech, praise }: Drill) {
  if (praise) return 'Right. Watch what it does.'
  if (asks) return asks.task
  if (!drill?.goal) return drill?.title ?? ''
  return drill.goal.done && !speech ? 'You have done it. The rest is your own choice.' : drill.goal.task
}
function stateOf({ drill, asks, praise }: Drill) {
  if (praise) return 'right'
  if (asks) return 'asks'
  return drill?.goal ? (drill.goal.done ? 'done' : 'goal') : 'rests'
}

// The task, on a strip above the cards
export function DrillStrip({ lesson }: { lesson: Drill }) {
  const { drill, asks, praise, again } = lesson
  if (!drill) return null
  const { of, pages, free } = drill
  // The server is one step ahead of the show
  const at = praise?.step ?? drill.at
  const state = stateOf(lesson)
  const face = <img src={personOf(pages[0]?.portrait ?? 'perrin')} alt="" width={48} height={48} draggable={false} />
  return (
    <div className="drill-strip" data-state={state} data-testid="drill-strip">
      {asks && pages.length > 0
        ? (
          <button type="button" className="drill-again" aria-label="Hear it again" title="Hear it again" onClick={() => { audio.play('page'); again() }} data-testid="drill-again">
            {face}
          </button>
        )
        : <span className="drill-mark" aria-hidden>{state === 'goal' ? <i className="drill-box" /> : state === 'right' || state === 'done' ? <img src={uiIcon('check')} alt="" width={24} height={24} /> : face}</span>}
      <div className="drill-task">
        <p className="drill-steps" data-testid="drill-step">
          <span>Step {at} of {of}</span>
          {state === 'goal' || state === 'done'
            ? (state === 'goal' || free !== 0) && <span className="drill-left" data-testid="drill-left">{turnsLeft(free ?? 0)}</span>
            : <span className="drill-dots" aria-hidden>{Array.from({ length: of }, (_, index) => <i key={index} data-on={index < at - 1} data-now={index === at - 1} />)}</span>}
        </p>
        <p className="drill-ask" role="status" data-testid="drill-task">{state === 'goal' && <span className="sr-only">Still to do: </span>}{wordsOf(lesson)}</p>
      </div>
    </div>
  )
}
