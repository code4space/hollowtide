import type { Feature, PracticeId } from '@hollowtide/contracts'

export interface Offer {
  lesson: PracticeId
  // Offered once, where this feature is first used
  feature: Feature
  at: string
  battle: boolean
  tip: string
  task: string
}

export const OFFERS: readonly Offer[] = [
  { lesson: 'catching', feature: 'encounter', at: '/encounter', battle: false, tip: 'They are quick to say no out here. I know one that lets you practise.', task: 'Try the approach first?' },
  { lesson: 'captain', feature: 'captain', at: '/adventure', battle: true, tip: 'They listen to you now. It would help to know what to say.', task: 'Practise your commands first?' },
  { lesson: 'turns', feature: 'arena', at: '/prepare', battle: true, tip: 'Before you step into the ring: we can go through it once, just us.', task: 'Go over a turn first?' },
  { lesson: 'evolution', feature: 'evolution', at: '/collection', battle: false, tip: 'One of them is not finished yet. Better you see it once before it happens.', task: 'Watch somebody grow up?' },
]

export const offerAt = (pathname: string, open: readonly Feature[], offered: readonly Feature[]) =>
  OFFERS.find(({ at, feature }) => at === pathname && open.includes(feature) && !offered.includes(feature)) ?? null
