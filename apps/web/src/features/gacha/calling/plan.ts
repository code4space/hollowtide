import type { AlmanacEntry, Balances, CallPlan, Charm, GachaState, PlaceId, SpeciesView, Tier } from '@hollowtide/contracts'
import { CHARMS } from '../../../lib/game'

// The server keeps the plan, the page keeps the purse
export interface Limits { searches: number; bait: number }
export interface Draft { plan: CallPlan; limits: Limits }
export type Bounds = Pick<GachaState, 'balances' | 'places' | 'place'>

export const MOST_OFFERS = 5
export const MOST_SEARCHES = 100
export const MOST_BAIT = 200
export const STOP_TIERS: readonly Tier[] = [4, 5, 6, 7, 8]
const KEY = 'mate.plan'

const firstDraft = (place: PlaceId): Draft => ({ plan: { place, tier: 6, species: null, bait: ['reed', 'shell'], offers: 2 }, limits: { searches: 10, bait: 20 } })
const within = (value: unknown, least: number, most: number, otherwise: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(most, Math.max(least, Math.round(value))) : otherwise)
const isOpen = ({ places }: Pick<GachaState, 'places'>, id: unknown): id is PlaceId => places.some((place) => place.open && place.id === id)

// Whatever was stored may be older than this page
export function repaired(stored: Partial<{ plan: Partial<CallPlan>; limits: Partial<Limits> }> | null, bounds: Bounds): Draft {
  const usual = firstDraft(bounds.place)
  const { plan, limits } = stored ?? {}
  if (!plan) return usual
  const tier = STOP_TIERS.find((one) => one === plan.tier) ?? null
  const bait = Array.isArray(plan.bait) ? [...new Set(plan.bait)].filter((charm) => CHARMS.includes(charm)) : usual.plan.bait
  return {
    plan: { place: isOpen(bounds, plan.place) ? plan.place : bounds.place, tier, species: typeof plan.species === 'number' ? plan.species : null, bait, offers: within(plan.offers, 0, MOST_OFFERS, usual.plan.offers) as CallPlan['offers'] },
    limits: { searches: within(limits?.searches, 1, MOST_SEARCHES, usual.limits.searches), bait: within(limits?.bait, 0, MOST_BAIT, usual.limits.bait) },
  }
}

export function loadDraft(bounds: Bounds): Draft {
  try {
    return repaired(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Draft> | null, bounds)
  } catch {
    return repaired(null, bounds)
  }
}
export function saveDraft(draft: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // It asks again next time
  }
}

// Whoever has been met and is born at this hollow
export const hopesAt = (entries: readonly AlmanacEntry[] | undefined, place: PlaceId): SpeciesView[] =>
  (entries ?? []).flatMap(({ species, places }) => (species && places?.includes(place) ? [species] : [])).sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name))

const heldOf = (balances: Balances, bait: readonly Charm[]) => bait.reduce((sum, charm) => sum + balances[charm], 0)

// What a run can cost at the very worst
export function costOf({ plan: { bait, offers }, limits }: Draft, balances: Balances): Limits {
  const searches = Math.min(limits.searches, balances.draw)
  return { searches, bait: Math.min(limits.bait, offers * searches, heldOf(balances, bait)) }
}
// Why it cannot begin, in words
export function hindrance(draft: Draft, balances: Balances): string | null {
  if (balances.draw < 1) return 'You have no searches left'
  if (draft.plan.offers === 0) return null
  if (!draft.plan.bait.length) return 'Choose at least one bait, or no offers at all'
  if (draft.limits.bait < 1) return 'Allow some bait, or no offers at all'
  return heldOf(balances, draft.plan.bait) < 1 ? 'You carry none of that bait' : null
}
