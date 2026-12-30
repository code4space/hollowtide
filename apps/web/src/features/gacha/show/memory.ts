import type { ApproachView, Charm, EncounterView, GachaState, Press } from '@hollowtide/contracts'
import type { DrillKind } from '../approach/Drill'

// What must survive a reload: who was seen arriving, and touches nobody has answered yet
export interface Offered { guest: EncounterView; charm: Charm; touches: Press[] | null }

const SEEN = 'glade.seen'
const OFFER = 'glade.offer'
const LEARNT = 'glade.learnt'

// For browsers that refuse to store anything
const spare = new Map<string, unknown>()

function read<T>(store: () => Storage, key: string): T | null {
  if (spare.has(key)) return spare.get(key) as T | null
  try {
    return JSON.parse(store().getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}
function write(store: () => Storage, key: string, value: unknown) {
  spare.delete(key)
  try {
    if (value === null) store().removeItem(key)
    else store().setItem(key, JSON.stringify(value))
  } catch {
    spare.set(key, value)
  }
}

const browser = () => localStorage
const tab = () => sessionStorage

export const wasSeen = ({ id }: { id: string }) => read<string>(browser, SEEN) === id
export const markSeen = ({ id }: { id: string }) => write(browser, SEEN, id)
export const openOffer = () => read<Offered>(tab, OFFER)
export const markOffer = (offer: Offered | null) => write(tab, OFFER, offer)

const learnt = () => read<DrillKind[]>(browser, LEARNT) ?? []
export const learn = (kind: DrillKind) => write(browser, LEARNT, [...new Set([...learnt(), kind])])
// Nobody with a full harbour is taught to press, but long rings are new to everybody once
export function drillFor({ rings }: Pick<ApproachView, 'rings'>, { newcomer }: GachaState['standing']): DrillKind | null {
  if (!rings.length) return null
  const known = learnt()
  if (newcomer > 0 && !known.includes('touch')) return 'touch'
  return rings.some(({ hold }) => hold !== null) && !known.includes('hold') ? 'hold' : null
}
