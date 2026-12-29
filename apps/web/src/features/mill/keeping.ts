import { useCallback, useState } from 'react'
import type { ProgramId } from '@hollowtide/contracts'

// What this browser remembers of the mill
export interface Kept { welcomed: boolean; program: ProgramId; hours: number }
const FIRST: Kept = { welcomed: false, program: 'wheel', hours: 4 }

const keyOf = (playerId: string) => `hollowtide.mill.${playerId}`
function read(key: string): Kept {
  try {
    return { ...FIRST, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Kept>) }
  } catch {
    return FIRST
  }
}

export function useKept(playerId: string) {
  const key = keyOf(playerId)
  const [kept, setKept] = useState(() => read(key))
  const keep = useCallback((change: Partial<Kept>) => setKept((old) => {
    const next = { ...old, ...change }
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Refused storage only forgets a habit
    }
    return next
  }), [key])
  return [kept, keep] as const
}
