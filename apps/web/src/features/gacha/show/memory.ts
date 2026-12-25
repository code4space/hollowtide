import type { Charm, EncounterView } from '@hollowtide/contracts'

// What must survive a reload: who was seen arriving, and a charm still in the air
export interface Offered { guest: EncounterView; charm: Charm }

const SEEN = 'glade.seen'
const OFFER = 'glade.offer'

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

type Guests = readonly { id: string }[]
export function wereSeen(guests: Guests) {
  const seen = read<string[]>(browser, SEEN) ?? []
  return guests.some(({ id }) => seen.includes(id))
}
export const markSeen = (guests: Guests) => write(browser, SEEN, guests.map(({ id }) => id))
export const openOffer = () => read<Offered>(tab, OFFER)
export const markOffer = (offer: Offered | null) => write(tab, OFFER, offer)
