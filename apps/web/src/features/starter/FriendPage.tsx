import type { Role, SpeciesView, Stats } from '@hollowtide/contracts'
import { roleIcon, statIcon } from '../../lib/art'
import { Bar } from '../../ui/Bar'
import { Icon } from '../../ui/Icon'
import { TypeList } from '../../ui/TypeBadge'

const ROLE_LINES: Record<Role, string> = {
  Tanker: 'Takes the hits so others need not.',
  Combat: 'Strikes hard and fast.',
  Support: 'Keeps everyone standing.',
}
const STATS: readonly { stat: keyof Stats; label: string }[] = [
  { stat: 'hp', label: 'Health' }, { stat: 'atk', label: 'Attack' }, { stat: 'def', label: 'Defence' }, { stat: 'spd', label: 'Speed' },
]

interface Props {
  species: SpeciesView
  // The highest value among the three, so the bars compare
  best: Stats
}

export function FriendPage({ species, best }: Props) {
  return (
    <div className="friend-page" key={species.id}>
      <h2>{species.name}</h2>
      <p className="friend-role">
        <Icon src={roleIcon(species.role)} />
        <span>
          <strong>{species.role}.</strong> {ROLE_LINES[species.role]}
        </span>
      </p>
      <TypeList elements={species.elements} label="Element" />
      <TypeList elements={species.weakTo} label="Watch out for" />
      <ul className="friend-stats">
        {STATS.map(({ stat, label }) => (
          <li key={stat}>
            <Icon src={statIcon(stat)} />
            <span>{label}</span>
            <Bar label={label} value={species.base[stat]} max={best[stat]} size="small" ticks={0} />
            <strong>{species.base[stat]}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
