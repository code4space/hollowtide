import type { Balances, Resource } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { RESOURCE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import './loot.css'

// Rewards in one short row
export function Loot({ balances }: { balances: Partial<Balances> }) {
  const gains = Object.entries(balances).filter(([, amount]) => amount) as [Resource, number][]
  return (
    <ul className="loot">
      {gains.map(([resource, amount]) => (
        <li key={resource} title={RESOURCE_NAMES[resource]}>
          <Icon src={resourceIcon(resource)} />
          <span className="num">{amount}</span>
          <span className="sr-only">{RESOURCE_NAMES[resource]}</span>
        </li>
      ))}
    </ul>
  )
}
