import type { CareAct } from '@hollowtide/contracts'

// The server never lists what already counted today
const KEY = 'hollowtide.care'
type Log = Record<string, { until: string; acts: CareAct[] }>

function read(now: number): Log {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Log
    return Object.fromEntries(Object.entries(kept).filter(([, { until }]) => Date.parse(until) > now))
  } catch {
    return {}
  }
}

export const doneToday = (creatureId: string, now = Date.now()): CareAct[] => read(now)[creatureId]?.acts ?? []

export function noteDone(creatureId: string, act: CareAct, until: string) {
  const log = read(Date.now())
  const acts = new Set([...(log[creatureId]?.acts ?? []), act])
  localStorage.setItem(KEY, JSON.stringify({ ...log, [creatureId]: { until, acts: [...acts] } }))
}
