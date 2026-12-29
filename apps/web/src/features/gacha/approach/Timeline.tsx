import type { CSSProperties } from 'react'
import type { RingView } from '@hollowtide/contracts'
import type { Step } from './Round'
import { leanOf } from './words'
import { sharesOf } from './zones'

interface Props { step: Step; ring: RingView; large?: boolean }

// One touch against the gold: left of it was early, right of it was late
export function Timeline({ step, ring, large = false }: Props) {
  const lean = step.verdict === 'ignored' ? null : leanOf(step, ring)
  const { gold, green } = sharesOf(ring)
  const style = { '--gold': `${gold}%`, '--green': `${green}%`, '--lean': lean ?? 1 } as CSSProperties
  return (
    <span className="timeline" style={style} data-large={large || undefined} data-thorns={ring.decoy || undefined} aria-hidden data-testid="timeline">
      <i className="timeline-bar" />
      {lean !== null && <i className="timeline-you" />}
      {large && <span className="timeline-ends"><span>Early</span><span>Late</span></span>}
    </span>
  )
}
