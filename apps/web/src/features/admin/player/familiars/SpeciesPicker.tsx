import { useState } from 'react'
import type { CatalogueSpecies } from '@hollowtide/contracts/admin'
import { ELEMENTS } from '../../../../lib/game'
import { SearchBox, Select } from '../../parts/Controls'
import { Creature } from './Creature'

const SHOWN = 24
const ELEMENT_OPTIONS = [{ value: 'all', label: 'Every element' }, ...ELEMENTS.map((element) => ({ value: element as string, label: element.charAt(0).toUpperCase() + element.slice(1) }))]
const TIER_OPTIONS = [{ value: 0, label: 'Every tier' }, ...[1, 2, 3, 4, 5, 6, 7].map((tier) => ({ value: tier, label: `Tier ${tier}` }))]
const stageOf = ({ stage }: CatalogueSpecies) => (stage.of > 1 ? `, form ${stage.at} of ${stage.of}` : '')

// Every form of every family can be found by name
export function SpeciesPicker({ species, chosen, onChoose }: { species: readonly CatalogueSpecies[]; chosen: CatalogueSpecies | null; onChoose: (species: CatalogueSpecies) => void }) {
  const [search, setSearch] = useState('')
  const [element, setElement] = useState('all')
  const [tier, setTier] = useState(0)
  const wanted = search.toLowerCase()
  const found = species.filter((one) => one.name.toLowerCase().includes(wanted) && (element === 'all' || one.elements.some((each) => each === element)) && (!tier || one.tier === tier))

  return (
    <fieldset className="adm-picker">
      <legend className="sr-only">Which Familiar</legend>
      <div className="adm-filters">
        <SearchBox label="Search all Familiars" value={search} placeholder="Name, for example Miren" onSearch={setSearch} testId="species-search" />
        <Select quiet label="Element" value={element} options={ELEMENT_OPTIONS} onChange={setElement} testId="species-element" />
        <Select quiet label="Tier" value={tier} options={TIER_OPTIONS} onChange={setTier} testId="species-tier" />
      </div>
      <ul data-testid="species-list">
        {found.slice(0, SHOWN).map((one) => (
          <li key={one.id}>
            <button type="button" className="slot" aria-pressed={one.id === chosen?.id} onClick={() => onChoose(one)} data-testid={`species-${one.id}`}><Creature familiar={one} note={`Tier ${one.tier}, ${one.role}${stageOf(one)}`} /></button>
          </li>
        ))}
      </ul>
      <p className="muted" role="status">{found.length ? `${Math.min(SHOWN, found.length)} of ${found.length} shown${found.length > SHOWN ? '. Type a name to narrow it down.' : ''}` : 'No kind fits.'}</p>
    </fieldset>
  )
}
