import type { RingView } from '@hollowtide/contracts'

// The glow for a guest of the second tier with everyday bait, a test compares it with the shore
export const GLOW = { perfect: 95, good: 246 }

const FIRST = 900
const TRAVEL = 1150
const HOLD = 700
type Kind = 'plain' | 'thorns' | 'long'
interface Beat { after: number; kind: Kind }
// Everything the lesson has shown, once more at the speed of the shore
const WHOLE: readonly Beat[] = [
  { after: 0, kind: 'plain' }, { after: 1150, kind: 'plain' }, { after: 1050, kind: 'thorns' }, { after: 1050, kind: 'plain' }, { after: 1200, kind: 'long' }, { after: HOLD + 1200, kind: 'plain' },
]

export function wholeApproach(): RingView[] {
  let meets = FIRST + TRAVEL
  return WHOLE.map(({ after, kind }) => {
    meets += after
    return { opens: meets - TRAVEL, meets, ...GLOW, pace: 'even', decoy: kind === 'thorns', hold: kind === 'long' ? HOLD : null }
  })
}
