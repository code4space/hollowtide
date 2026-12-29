import type { GachaState, PlaceView } from '@hollowtide/contracts'

const KEY = 'hollow.told'

// Nobody walks to the first hollow, so its own words come with the first look
export function homeTale({ places, place, encounter }: Pick<GachaState, 'places' | 'place' | 'encounter'>): PlaceView | null {
  const here = places.find(({ id }) => id === place)
  if (encounter || !here?.arrival?.length) return null
  try {
    return sessionStorage.getItem(KEY) === place ? null : here
  } catch {
    return null
  }
}
export function markTold(place: PlaceView['id']) {
  try {
    sessionStorage.setItem(KEY, place)
  } catch {
    // Told once more, then
  }
}
