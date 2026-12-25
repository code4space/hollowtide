import type { UnitView } from '@hollowtide/contracts'
import { factIcon } from '../../../lib/art'
import { CreatureImage } from '../../../ui/CreatureImage'
import { partsOf } from '../../../ui/factParts'

const SHOWN = 4
const LONG_NAME = 20
// Details are in the ability sheet
function inShort(text: string) {
  const { head, reach } = partsOf(text)
  return head + reach
}

// Whose moment it is, and what is about to happen
export function CutIn({ unit, name }: { unit: UnitView; name: string }) {
  const facts = unit.ultimate?.facts.slice(0, SHOWN) ?? []
  return (
    <div className="cutin" data-side={unit.side} data-element={unit.ultimate?.element ?? unit.elements[0]} data-testid="cut-in" aria-hidden>
      <div className="cutin-band">
        <span className="cutin-face">
          <CreatureImage sprite={unit.sprite} name={unit.name} element={unit.elements[0]!} size="portrait" look={unit.look} alt="" />
        </span>
        <div className="cutin-words">
          <small>{unit.name}</small>
          <strong data-long={name.length > LONG_NAME || undefined}>{name}</strong>
          {facts.length > 0 && (
            <ul>
              {facts.map(({ icon, text }) => (
                <li key={text}><img src={factIcon(icon)} alt="" width={24} height={24} onError={(event) => { event.currentTarget.hidden = true }} />{inShort(text)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
