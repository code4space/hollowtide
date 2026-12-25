import type { UnitView } from '@hollowtide/contracts'
import { CreatureImage } from '../../../ui/CreatureImage'

// The team's big moment
export function CutIn({ unit, name }: { unit: UnitView; name: string }) {
  return (
    <div className="cutin" data-side={unit.side} data-element={unit.elements[0]} data-testid="cut-in" aria-hidden>
      <div className="cutin-band">
        <span className="cutin-face">
          <CreatureImage sprite={unit.sprite} name={unit.name} element={unit.elements[0]!} size="portrait" look={unit.look} alt="" />
        </span>
        <p>
          <small>{unit.name}</small>
          <strong>{name}</strong>
        </p>
      </div>
    </div>
  )
}
