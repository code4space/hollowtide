import type { BattleRewards } from '@hollowtide/contracts'

export type TrialResult = NonNullable<BattleRewards['trial']>
export const trialTitle = ({ passed, kept }: TrialResult) => (passed ? 'PASSED' : kept ? 'NOT YET' : 'VOW BROKEN')
