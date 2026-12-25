import type { CSSProperties } from 'react'
import type { SpeciesView } from '@hollowtide/contracts'
import { KeyHint } from '../../ui/KeyCap'

interface Props {
  species: SpeciesView
  picked: boolean
  hint: string
  // Over the drawn creature, in screen pixels
  place: CSSProperties
  onPick: () => void
}

export function Candidate({ species, picked, hint, place, onPick }: Props) {
  return (
    <div className="candidate" style={place} data-testid="starter-card">
      <button
        type="button"
        aria-pressed={picked}
        aria-keyshortcuts={hint}
        onClick={onPick}
        data-focus-first={hint === '1' || undefined}
        data-testid={`starter-pick-${species.role.toLowerCase()}`}
      >
        <span className="candidate-name">
          {species.name}
          <KeyHint name={hint} />
        </span>
      </button>
    </div>
  )
}
