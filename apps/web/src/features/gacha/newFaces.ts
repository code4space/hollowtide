import type { AlmanacEntry, GachaState, OddsResponse, Tier } from '@hollowtide/contracts'
import { drawsLeft } from './lanterns'

// Chance that the next guest is of a kind never met
export function chanceOfNew(odds: OddsResponse['encounter'], entries: readonly AlmanacEntry[], pity: GachaState['pity']): number {
  const sure = drawsLeft(pity) === 1
  const possible = odds.filter(({ tier }) => !sure || tier >= pity.rareTier)
  const total = possible.reduce((sum, { chance }) => sum + chance, 0)
  const metOf = (tier: Tier) => entries.filter(({ source, species }) => source === 'wild' && species?.tier === tier).length
  const unmet = possible.reduce((sum, { tier, chance, speciesCount }) => sum + (speciesCount ? (chance * Math.max(0, speciesCount - metOf(tier))) / speciesCount : 0), 0)
  return total ? (unmet / total) * 100 : 0
}
