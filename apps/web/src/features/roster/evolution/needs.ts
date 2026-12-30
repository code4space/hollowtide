import type { Balances, CreatureView, EvolutionNeedView, EvolutionPathView } from '@hollowtide/contracts'

// A knot is tied, still loose, or only a pencil sketch
export type KnotState = 'tied' | 'loose' | 'sketch'
export const knotOf = ({ known, met }: EvolutionNeedView): KnotState => (!known ? 'sketch' : met ? 'tied' : 'loose')

export type PathState = 'ready' | 'known' | 'unknown'
export const stateOf = ({ ready, species, changes }: EvolutionPathView): PathState => {
  if (!species) return 'unknown'
  return ready && changes ? 'ready' : 'known'
}

// The server counts to the target only, the purse knows the rest
export const ownedOf = ({ cost, progress }: EvolutionNeedView, balances: Balances | undefined) =>
  cost && cost !== 'echoes' && balances ? balances[cost] : progress

const leftToDo = ({ needs }: EvolutionPathView) => needs.filter(({ met }) => !met)
const nearly = (path: EvolutionPathView) => path.needs.every(({ known }) => known) && leftToDo(path).length <= 1

export type Stirring = 'ready' | 'stirring' | null
export function stirringOf({ evolutions }: Pick<CreatureView, 'evolutions'>): Stirring {
  if (evolutions.some(({ ready }) => ready)) return 'ready'
  return evolutions.some(nearly) ? 'stirring' : null
}
