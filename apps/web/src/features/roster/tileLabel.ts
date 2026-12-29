import type { CreatureView } from '@hollowtide/contracts'
import { stirringOf } from './evolution/needs'
import { ORIGINS } from './creature/family/origins'
import { RARITY_NAMES } from './rarity'

export const RADIANT = 5
export const HOUSE_CREST = 5

const SPOKEN = { ready: ', ready to evolve', stirring: ', close to evolving' }

export function tileLabel(creature: CreatureView, place: number | null = null) {
  const { species: { name, elements, role, tier }, level, star, power, bond, origin, mastery, awayUntil } = creature
  const stirring = stirringOf(creature)
  return [
    name, ...(place === null ? [] : [`place ${place} in your team`]), `level ${level}`, `power ${power}`, role, elements.join(' and '),
    `${RARITY_NAMES[tier].toLowerCase()}, tier ${tier}`, `${star} ${star === 1 ? 'star' : 'stars'}`, bond.nature, bond.rankName.toLowerCase(),
    ...(star >= RADIANT ? ['radiant'] : []), ...(origin ? [ORIGINS[origin].name.toLowerCase()] : []), ...(mastery.rank === HOUSE_CREST ? ['wears its house crest'] : []), ...(awayUntil === null ? [] : ['at the mill']),
  ].join(', ') + (stirring ? SPOKEN[stirring] : '')
}
