import type { Kept } from '../practiceSlice'
import type { CoachState } from './coach'

const KEY = 'hollowtide.lesson'

// So a reload does not begin from the start
export function keep({ battleId, done, heard, bidden, quiet }: CoachState) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ battleId, done, heard, bidden, quiet }))
  } catch {
    // Then it begins again
  }
}

export function recall(battleId: string): Kept | undefined {
  try {
    const { battleId: of, ...kept } = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Kept & { battleId?: string }
    return of === battleId && Array.isArray(kept.done) && Array.isArray(kept.heard) ? kept : undefined
  } catch {
    return undefined
  }
}
