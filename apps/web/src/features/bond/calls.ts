import type { CareAct, CareOutcome } from '@hollowtide/contracts'

export type Call = 'idle' | 'happy' | 'curious' | 'sleepy' | 'attack' | 'skill' | 'hurt' | 'grow'

const LIKED: Partial<Record<CareAct, Call>> = { rest: 'sleepy', talk: 'curious', practise: 'skill' }

export function callFor(outcome: CareOutcome, act: CareAct): Call {
  if (outcome === 'liked') return LIKED[act] ?? 'happy'
  if (outcome === 'loved') return 'happy'
  return outcome === 'shy' ? 'curious' : 'idle'
}
