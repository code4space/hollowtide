import type { JourneyStepView } from '@hollowtide/contracts'
import './progress.css'

export function StepProgress({ step: { progress, target } }: { step: JourneyStepView }) {
  if (target < 2) return null
  return (
    <span className="step-progress" role="meter" aria-label="Done so far" aria-valuemin={0} aria-valuemax={target} aria-valuenow={progress}>
      {Array.from({ length: target }, (_, i) => <i key={i} data-done={i < progress} />)}
      <span className="num">{progress} / {target}</span>
    </span>
  )
}
