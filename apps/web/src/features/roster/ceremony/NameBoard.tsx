import type { SpeciesView } from '@hollowtide/contracts'
import { roleIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TypeBadge } from '../../../ui/TypeBadge'

// Wood for the many, night glass for the few, brass for legends
const boardOf = (tier: number) => (tier >= 6 ? 'brass' : tier >= 4 ? 'pixel night' : 'timber')

export function NameBoard({ species, epithet }: { species: SpeciesView; epithet: string | null | undefined }) {
  return (
    <header className={`evo-rite-name ${boardOf(species.tier)}`} data-testid="evolved-name">
      <h2>{species.name}</h2>
      {epithet && <p className="evo-rite-epithet">{epithet}</p>}
      <p className="evo-rite-traits">
        <span><Icon src={roleIcon(species.role)} />{species.role}</span>
        {species.elements.map((element) => <TypeBadge key={element} element={element} />)}
      </p>
    </header>
  )
}
