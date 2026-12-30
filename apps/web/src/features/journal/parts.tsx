import type { GoalView } from '@hollowtide/contracts'
import { pictureOf, type PictureName } from '../../lib/art'
import { Bar } from '../../ui/Bar'
import { Button } from '../../ui/Button'
import type { Claims } from './useClaims'

const MOST_KNOTS = 8

// One knot for each one done
export function Knots({ label, done, of }: { label: string; done: number; of: number }) {
  if (of > MOST_KNOTS) return <Bar label={label} value={done} max={of} color="var(--c-brass)" />
  return (
    <span className="log-rope" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={of} aria-valuenow={done}>
      {Array.from({ length: of }, (_, i) => <i key={i} data-tied={i < done} />)}
    </span>
  )
}

export const Progress = ({ goal: { title, progress, target } }: { goal: GoalView }) => (
  <div className="log-progress">
    <Knots label={`${title} progress`} done={progress} of={target} />
    <span className="num">{progress} / {target}</span>
  </div>
)

export const Logged = ({ fresh }: { fresh: boolean }) => <span className="log-logged" data-fresh={fresh}>Logged</span>

// Nothing here, said on a pinned note
export const Bare = ({ text, testId, picture }: { text: string; testId: string; picture?: PictureName }) => (
  <div className="log-bare" data-testid={testId}>
    {picture && <img src={pictureOf(picture)} alt="" draggable={false} />}
    <p>{text}</p>
  </div>
)

// Stands in for words on their way
const LINES = [40, 92, 86, 95, 60]
export const Pencilled = () => LINES.map((width) => <span key={width} className="log-line" style={{ width: `${width}%` }} />)

export function ClaimButton({ goal, claims, first = false }: { goal: GoalView; claims: Claims; first?: boolean }) {
  return (
    <Button
      weight="primary"
      className="log-claim"
      disabled={claims.busy}
      onClick={(event) => claims.collect([goal], event.currentTarget)}
      data-testid={`claim-${goal.id}`}
      data-focus-first={first || undefined}
      data-guide="claim"
    >
      Claim<span className="sr-only"> {goal.title}</span>
    </Button>
  )
}
