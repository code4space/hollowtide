import type { CreatureView } from '@hollowtide/contracts'
import { stirringOf } from './evolution/needs'

const SPOKEN = { ready: ', ready to evolve', stirring: ', close to evolving' }

export function tileLabel(creature: CreatureView) {
  const { species, level, star } = creature
  const stirring = stirringOf(creature)
  return `${species.name}, level ${level}, tier ${species.tier}, ${star} stars, ${species.role}${stirring ? SPOKEN[stirring] : ''}`
}
