import type { GachaState } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'

// Kinds in the crew, and the first partner is one of them
const FIRST_FRIEND = 2
const THIRD_FRIEND = 4

export interface Furniture {
  // Odds, timers and the way to the rare
  knows: boolean
  scatters: boolean
}

// A page for somebody new, with a little more on it after every friend
export function furnitureFor({ standing: { kinds }, balances, waiting }: Pick<GachaState, 'standing' | 'balances' | 'waiting'>, guided: boolean): Furniture {
  // Bait is the way on without searches
  const isStuck = balances.draw < 1 && waiting === 0
  return { knows: !guided || kinds >= FIRST_FRIEND, scatters: !guided || isStuck || kinds >= THIRD_FRIEND }
}

export const useFurniture = (state: GachaState) => furnitureFor(state, Boolean(useGetPlayerQuery().data?.journey.step))
