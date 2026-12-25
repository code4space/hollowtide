import type { CSSProperties } from 'react'
import type { AlmanacMilestone } from '@hollowtide/contracts'
import { CAMPS, walkedTo } from './trail'

interface Props { befriended: number; total: number; milestones: readonly AlmanacMilestone[] }

export function TrailMap({ befriended, total, milestones }: Props) {
  const walked = walkedTo(befriended, total, milestones.map(({ at }) => at))
  return (
    <div className="trail" role="img" aria-label={`A map of the road so far, ${befriended} of ${total} driftkin befriended`}>
      <span className="trail-walked" style={{ clipPath: `inset(0 ${100 - walked}% 0 0)` }} />
      {milestones.map(({ at, state }, i) => (
        <span key={at} className="trail-camp" data-state={state} style={{ left: `${CAMPS[i]?.x}%`, top: `${CAMPS[i]?.y}%`, '--i': i } as CSSProperties}>{at}</span>
      ))}
    </div>
  )
}
