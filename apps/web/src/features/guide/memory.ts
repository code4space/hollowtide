import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { Feature, JourneyView, PlayerView } from '@hollowtide/contracts'
import { HINTS } from './hints'

// What this browser has already shown to a player
export interface GuideMemory {
  // Unlocks that were announced
  seen: Feature[]
  // Places that were entered
  visited: Feature[]
  hints: string[]
  // Features whose lesson was offered
  offered: Feature[]
  // Last step the player was told about
  told: string | null
  folded: boolean
  goodbye: boolean
}

const keyOf = (playerId: string) => `hollowtide.guide.${playerId}`
const listeners = new Set<() => void>()
// Stands in where storage is refused
const spare = new Map<string, string>()

function readRaw(key: string): string | null {
  const refused = spare.get(key)
  if (refused !== undefined) return refused
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeRaw(key: string, raw: string) {
  try {
    localStorage.setItem(key, raw)
    spare.delete(key)
  } catch {
    spare.set(key, raw)
  }
  listeners.forEach((listener) => listener())
}

// Somebody met here for the first time has no news waiting
export const firstMemory = ({ open, step }: JourneyView): GuideMemory => ({
  seen: open,
  visited: open,
  hints: HINTS.filter(({ at }) => step === null || at < step.at).map(({ key }) => key),
  offered: open,
  told: null,
  folded: false,
  goodbye: step === null,
})

function parse(raw: string | null, journey: JourneyView): GuideMemory {
  const first = firstMemory(journey)
  if (!raw) return first
  try {
    const kept = JSON.parse(raw) as Partial<GuideMemory>
    const complete = Array.isArray(kept.seen) && Array.isArray(kept.visited) && Array.isArray(kept.hints)
    return complete ? { ...first, ...kept } : first
  } catch {
    return first
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useGuideMemory({ id, journey }: PlayerView) {
  const key = keyOf(id)
  const raw = useSyncExternalStore(subscribe, () => readRaw(key))
  const memory = useMemo(() => parse(raw, journey), [raw, journey])
  const remember = useCallback((change: (old: GuideMemory) => Partial<GuideMemory>) => {
    const old = parse(readRaw(key), journey)
    writeRaw(key, JSON.stringify({ ...old, ...change(old) }))
  }, [key, journey])

  useEffect(() => {
    if (raw === null) remember(() => ({}))
  }, [raw, remember])

  return [memory, remember] as const
}

export const withMore = <T,>(old: readonly T[], ...more: T[]): T[] => [...new Set([...old, ...more])]
