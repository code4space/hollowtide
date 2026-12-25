import type { GachaState } from '@hollowtide/contracts'

type Way = Pick<GachaState['pity'], 'drawsSinceRare' | 'guaranteedAt'>

export const LANTERNS = 10
// Drawn states between dark and alight
const STATES = 3

// Each lantern stands for an equal share of the way to the sure one
export function lanternStates({ drawsSinceRare, guaranteedAt }: Way): number[] {
  const lit = guaranteedAt > 0 ? (drawsSinceRare / guaranteedAt) * LANTERNS : 0
  return Array.from({ length: LANTERNS }, (_, i) => Math.floor(Math.min(1, Math.max(0, lit - i)) * STATES + 0.001))
}

export const drawsLeft = ({ drawsSinceRare, guaranteedAt }: Way) => Math.max(1, guaranteedAt - drawsSinceRare)
