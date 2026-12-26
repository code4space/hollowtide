import type { Tier } from '@hollowtide/contracts'

// The game calls tier 6 and up rare
export const RARITY_NAMES: Record<Tier, string> = {
  1: 'Common', 2: 'Frequent', 3: 'Uncommon', 4: 'Unusual', 5: 'Scarce', 6: 'Rare', 7: 'Legendary', 8: 'Mythic',
}
export const TIERS = Object.keys(RARITY_NAMES).map(Number) as Tier[]
