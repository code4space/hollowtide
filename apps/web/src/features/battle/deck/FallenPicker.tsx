import type { UnitView } from '@hollowtide/contracts'
import { portraitOf } from '../../../lib/art'
import type { Deck } from './useDeck'

// Nobody lying down has a body to press
export function FallenPicker({ units, deck }: { units: UnitView[]; deck: Deck }) {
  return (
    <div className="fallen-row" role="group" aria-label="Who stands up again?">
      {units.map((unit) => (
        <button
          key={unit.id}
          type="button"
          className="fallen-face"
          data-unit-button={unit.id}
          data-on={deck.state.target === unit.id}
          data-element={unit.elements[0]}
          aria-label={`Target ${unit.name}`}
          data-testid={`command-target-${unit.id}`}
          onClick={() => deck.press(unit)}
          onFocus={() => deck.pointAt(unit, 'focus')}
          onPointerMove={(event) => event.pointerType === 'mouse' && deck.pointAt(unit, 'hover')}
        >
          <span className="fallen-portrait"><img src={portraitOf(unit.sprite)} alt="" width={144} height={144} draggable={false} /></span>
          <span className="fallen-text"><strong>{unit.name}</strong><small>Lv. {unit.level}</small></span>
        </button>
      ))}
    </div>
  )
}
