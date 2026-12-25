import type { CreatureView } from '@hollowtide/contracts'
import { stirringOf } from './evolution/needs'
import { RARITY_NAMES } from './rarity'

const SPOKEN = { ready: ', ready to evolve', stirring: ', close to evolving' }

export function tileLabel(creature: CreatureView, place: number | null = null) {
  const { species: { name, elements, role, tier }, level, star, power, bond } = creature
  const stirring = stirringOf(creature)
  return [
    name, ...(place === null ? [] : [`place ${place} in your team`]), `level ${level}`, `power ${power}`, role, elements.join(' and '),
    `${RARITY_NAMES[tier].toLowerCase()}, tier ${tier}`, `${star} ${star === 1 ? 'star' : 'stars'}`, bond.nature, bond.rankName.toLowerCase(),
  ].join(', ') + (stirring ? SPOKEN[stirring] : '')
}
