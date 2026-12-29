import type { EncounterView, PlaceId, ShadowView, Tier } from '@hollowtide/contracts'
import type { Spot } from '../../../stage/canvas'
import type { Play } from '../../../stage/useStage'
import type { RingStage, Seen } from '../approach/ringStage'
import type { Director } from '../show/Director'

// What the page needs from the scene of any hollow
export interface HollowScene extends Play, RingStage {
  // Still moving, or about to
  readonly busy: boolean
  // Where the page sees the light around the guest
  seen: () => Seen | null
  host: (guest: EncounterView | null) => void
  // The pointer in pixels of the page, null once it has left
  point: (at: Spot | null) => void
  // Two of the same tier under the water, until one is called
  shadows?: (pair: readonly ShadowView[] | null, tier?: Tier) => void
  // Middle of each shadow, in pixels of the page
  shadowSpots?: () => readonly Spot[]
  // Turns to the element the lens points at
  lens?: (element: EncounterView['species']['elements'][number] | null) => void
  // Something small to find once a day. Its middle in pixels of the page
  finding?: (there: boolean) => void
  findingSpot?: () => Spot | null
}
export type OpenHollow = (director: Director) => Promise<HollowScene>
export type Hollows = Record<PlaceId, OpenHollow>
