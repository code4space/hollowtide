import type { Balances, Resource } from '@hollowtide/contracts'
import { resourceIcon } from '../lib/art'
import { isKeepsake, KEEPSAKES, RESOURCE_NAMES } from '../lib/game'
import { Icon } from './Icon'

interface Props {
  balances: Balances
  show: Resource[]
  // Adds the keepsakes the player owns
  keepsakes?: boolean
}

export function Purse({ balances, show, keepsakes = false }: Props) {
  const wanted = keepsakes ? [...new Set([...show, ...KEEPSAKES])] : show
  // an unowned keepsake stays a secret
  const shown = wanted.filter((resource) => !isKeepsake(resource) || balances[resource] > 0)
  return (
    <ul className="purse" aria-label="Your supplies">
      {shown.map((resource) => (
        <li key={resource} className="pill" title={RESOURCE_NAMES[resource]} data-testid={`balance-${resource}`}>
          <Icon src={resourceIcon(resource)} label={RESOURCE_NAMES[resource]} />
          <span className="num">{balances[resource]}</span>
        </li>
      ))}
    </ul>
  )
}
