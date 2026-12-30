import type { RefObject } from 'react'
import { KeyCap } from '../../../ui/KeyCap'
import type { Target } from '../targets'

interface Props { target: Target | null; onUse: () => void; box: RefObject<HTMLDivElement | null> }

// Hangs over whatever Enter would answer to
export const Prompt = ({ target, onUse, box }: Props) => (
  <div ref={box} className="cove-prompt" aria-live="polite">
    {target && (
      <button type="button" className="btn btn-dark" data-done={target.done || undefined} onClick={onUse} data-guide="cove-prompt" data-testid="cove-prompt">
        <span className="cove-key" aria-hidden><KeyCap name="Enter" /></span>
        <span>
          <small>{target.verb}</small> {target.name}
        </span>
      </button>
    )}
  </div>
)
