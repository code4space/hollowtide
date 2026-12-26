import { audio } from '../../../audio/AudioManager'
import { personOf, uiIcon } from '../../../lib/art'
import type { Drill } from './useDrill'

const turns = (count: number) => (count === 1 ? 'One turn left.' : `${count} turns left.`)

function wordsOf({ drill, asks, speech, praise }: Drill) {
  if (praise) return 'Right. Watch what it does.'
  if (asks) return asks.task
  if (speech || !drill) return drill?.title ?? ''
  return drill.free ? `Your own choice now. ${turns(drill.free)}` : 'Your own choice now.'
}

// The task, on a strip above the cards
export function DrillStrip({ lesson }: { lesson: Drill }) {
  const { drill, asks, praise, again } = lesson
  if (!drill) return null
  const { of, pages } = drill
  // The server is one step ahead of the show
  const at = praise?.step ?? drill.at
  const state = praise ? 'right' : asks ? 'asks' : 'rests'
  const face = <img src={personOf(pages[0]?.portrait ?? 'perrin')} alt="" width={48} height={48} draggable={false} />
  return (
    <div className="drill-strip" data-state={state} data-testid="drill-strip">
      {asks && pages.length > 0
        ? (
          <button type="button" className="drill-again" aria-label="Hear it again" title="Hear it again" onClick={() => { audio.play('page'); again() }} data-testid="drill-again">
            {face}
          </button>
        )
        : <span className="drill-mark" aria-hidden>{praise ? <img src={uiIcon('check')} alt="" width={24} height={24} /> : face}</span>}
      <div className="drill-task">
        <p className="drill-steps" data-testid="drill-step">
          <span>Step {at} of {of}</span>
          <span className="drill-dots" aria-hidden>{Array.from({ length: of }, (_, index) => <i key={index} data-on={index < at - 1} data-now={index === at - 1} />)}</span>
        </p>
        <p className="drill-ask" role="status" data-testid="drill-task">{wordsOf(lesson)}</p>
      </div>
    </div>
  )
}
