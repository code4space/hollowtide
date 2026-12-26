import type { Feature, PracticeId } from '@hollowtide/contracts'

export interface Offer {
  lesson: PracticeId
  // Offered once, where this feature is first used
  feature: Feature
  at: string
  tip: string
  task: string
}

export const OFFERS: readonly Offer[] = [
  { lesson: 'catching', feature: 'encounter', at: '/encounter', tip: 'They are quick to say no out here. I know one that lets you practise.', task: 'Try the approach first?' },
  { lesson: 'evolution', feature: 'evolution', at: '/collection', tip: 'One of them is not finished yet. Better you see it once before it happens.', task: 'Watch somebody grow up?' },
]

export const offerAt = (pathname: string, open: readonly Feature[], offered: readonly Feature[]) =>
  OFFERS.find(({ at, feature }) => at === pathname && open.includes(feature) && !offered.includes(feature)) ?? null
