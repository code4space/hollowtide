import type { Target } from '../targets'
import { Button } from '../../../ui/Button'
import { uiIcon } from '../../../lib/art'

interface Props { open: boolean; targets: readonly Target[]; onToggle: () => void; onGo: (target: Target) => void }

// Everything in reach as a plain list, for eyes, keys and screen readers
export const Places = ({ open, targets, onToggle, onGo }: Props) => (
  <nav className="cove-places" aria-label="What is in the Cove">
    {open && (
      <div className="pixel" id="cove-places-list">
        <ul>
          {targets.map((target) => (
            <li key={target.id}>
              <button type="button" onClick={() => onGo(target)} data-done={target.done || undefined} data-testid={`cove-go-${target.id}`}>
                <strong>{target.name}</strong>
                <span>{target.verb}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )}
    <Button tone="dark" icon={uiIcon('compass')} hint="l" aria-expanded={open} aria-controls="cove-places-list" onClick={onToggle} data-guide="cove-places" data-testid="cove-places">
      Look around
    </Button>
  </nav>
)
