import type { EvolutionNeedView, EvolutionPathView } from '@hollowtide/contracts'

// Half way there is worth less than done
const HALFWAY = 0.6
const shareOf = ({ met, known, progress, target }: EvolutionNeedView) => (met ? 1 : known && target > 0 ? Math.min(1, progress / target) * HALFWAY : 0)

// How well the shape in the water can be seen, from 0 to 1
export function clarityOf({ needs, ready }: Pick<EvolutionPathView, 'needs' | 'ready'>): number {
  if (ready || needs.length === 0) return 1
  return needs.reduce((sum, need) => sum + shareOf(need), 0) / needs.length
}

const SIGHTS = [
  { from: 1, text: 'It is waiting for you.' },
  { from: 0.8, text: 'It looks back at you.' },
  { from: 0.55, text: 'You can almost make it out.' },
  { from: 0.3, text: 'It has a shape by now.' },
  { from: 0, text: 'Something stands down there.' },
]
export function sightOf(path: Pick<EvolutionPathView, 'needs' | 'ready' | 'species'>): string {
  if (!path.species) return path.ready ? 'The water is still. It is time to look.' : 'Only ripples. You have never met this one.'
  const clear = clarityOf(path)
  return SIGHTS.find(({ from }) => clear >= from)!.text
}
