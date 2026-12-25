import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { audio } from '../../../audio/AudioManager'
import { personOf, sceneOf } from '../../../lib/art'
import { StepProgress } from '../../guide/StepProgress'
import type { Call } from '../call'
import './call.css'

// Where the landmark stands: across in percent, first row to show
const VIEW = [50, 4] as const
const VIEWS: Record<string, readonly [number, number]> = { encounter: [84, 46], 'battle/arena': [50, 22], 'battle/stillwater': [50, 20] }

export function CallPanel({ call }: { call: Call }) {
  const { to, picture, kicker, title, text, action, testId, tip, step } = call
  return (
    <section className="tide-call" aria-label="Next step" data-tip={tip ? 'true' : undefined} data-step={step?.id}>
      <div className="pixel tide-call-card" data-cover>
        <div className="tide-call-view" style={{ '--view': `url(${sceneOf(picture)})`, '--across': `${(VIEWS[picture] ?? VIEW)[0]}%`, '--row': (VIEWS[picture] ?? VIEW)[1] } as CSSProperties} aria-hidden />
        <div className="tide-call-words">
          <p className="tide-call-kicker">{kicker}</p>
          <h3>{title}</h3>
          <p className="tide-call-text">{text}</p>
          {step && <StepProgress step={step} />}
        </div>
        <Link className="btn btn-yellow btn-big tide-call-go" to={to} data-focus-first onClick={() => audio.play('click')} data-testid={testId}>
          {action}
          <span className="sr-only">: {title}. {text}</span>
        </Link>
      </div>
      {tip && (
        <p className="pixel perrin-note" data-cover>
          <img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} />
          <span><strong>Perrin</strong> {tip}</span>
        </p>
      )}
    </section>
  )
}
