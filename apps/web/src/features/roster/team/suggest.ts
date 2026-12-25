import type { CreatureView, TeamView } from '@hollowtide/contracts'
import { powerOf, weaknessesOf } from './insight'

export type Trio = readonly CreatureView[]
const PER_ROLE = 4
// Bonuses are worth about this much in a fight
const WORTH = { bonus: 0.08, bond: 0.03, sharedFear: 0.06 }

const sharedFears = (trio: Trio) => weaknessesOf(trio).filter(([, names]) => names.length === trio.length).length
export const guessOf = (trio: Trio, view?: TeamView) =>
  powerOf(trio) * (1 + (view ? view.bonuses.length * WORTH.bonus + view.bonds.length * WORTH.bond : 0) - sharedFears(trio) * WORTH.sharedFear)

// One of each role, best guess first
export function triosOf(roles: readonly Trio[]): Trio[] {
  const pools = roles.map((pool) => pool.slice(0, PER_ROLE)).filter((pool) => pool.length > 0)
  const trios = pools.reduce<Trio[]>((made, pool) => made.flatMap((trio) => pool.map((creature) => [...trio, creature])), [[]])
  return trios.filter(({ length }) => length > 0).sort((a, b) => guessOf(b) - guessOf(a))
}

export function reasonFor(trio: Trio, view: TeamView): string {
  const roles = new Set(trio.map(({ species }) => species.role)).size
  const help = [...view.bonuses.map((label) => label.split(': ')[0]!), ...new Set(view.bonds.map(({ name }) => name))]
  return [
    roles === 3 ? 'One of each role, and strong ones.' : 'The strongest you have for this.',
    ...(help.length ? [`Together they have ${help.slice(0, 3).join(', ')}.`] : []),
    ...(sharedFears(trio) === 0 && trio.length > 1 ? ['No element hurts all of them.'] : []),
  ].join(' ')
}
