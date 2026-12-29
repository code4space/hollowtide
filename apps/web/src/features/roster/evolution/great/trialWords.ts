import type { Element, TrialView } from '@hollowtide/contracts'
import { effectOf } from '../../../../lib/elements'
import { ELEMENTS } from '../../../../lib/game'

// What hits the reflection hard
export const weaknessesOf = (elements: readonly Element[]): Element[] => ELEMENTS.filter((element) => effectOf(element, elements) === 'weak')

const CLOSE = 3
export type Footing = 'fine' | 'hard' | 'steep'
// How somebody of this level stands against it
export function footingOf(level: number, trial: Pick<TrialView, 'level'>): Footing {
  const behind = trial.level - level
  return behind <= 0 ? 'fine' : behind <= CLOSE ? 'hard' : 'steep'
}
export function warningOf(levels: readonly number[], trial: Pick<TrialView, 'level'>): string | null {
  const low = levels.filter((level) => footingOf(level, trial) === 'steep').length
  if (!low) return null
  return low === levels.length ? 'All of you are well below its level. It will be hard.' : low === 1 ? 'One of you is well below its level.' : `${low} of you are well below its level.`
}

export const triesText = ({ tries }: Pick<TrialView, 'tries'>) =>
  tries === 0 ? 'You have not tried it yet.' : tries === 1 ? 'Tried once.' : `Tried ${tries} times.`
