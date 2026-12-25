import type { Balances, Resource } from '@hollowtide/contracts'
import { resourceIcon } from '../lib/art'
import { RESOURCE_NAMES } from '../lib/game'
import './rewards.css'

export function RewardList({ balances }: { balances: Partial<Balances> }) {
  const gains = Object.entries(balances).filter(([, amount]) => amount) as [Resource, number][]
  if (!gains.length) return null
  return (
    <ul className="rewards">
      {gains.map(([resource, amount]) => (
        <li key={resource}>
          <img src={resourceIcon(resource)} alt="" />
          <span>{RESOURCE_NAMES[resource]}</span>
          <span className="num">+{amount}</span>
        </li>
      ))}
    </ul>
  )
}
