import type { Tier } from '@hollowtide/contracts'

// The game calls tier 6 and up rare
export const RARITY_NAMES: Record<Tier, string> = {
  1: 'Common', 2: 'Usual', 3: 'Uncommon', 4: 'Seldom', 5: 'Scarce', 6: 'Rare', 7: 'Fabled', 8: 'Mythic',
}
