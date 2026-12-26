import type { Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { sizeOf, type Size } from '../scene/layout'

// Dots of the stage that should be seen, across on a phone and from top to bottom elsewhere
const SEEN: Record<Size, number> = { tall: 125, low: 118, wide: 180 }
// Where the ground lies on the canvas
const GROUND: Record<Size, number> = { tall: 0.53, low: 0.66, wide: 0.62 }
// Where it is seen in the picture, during the story and beside the plate
const SHOWN: Record<Size, readonly [number, number]> = { tall: [0.66, 0.43], low: [0.88, 0.88], wide: [0.8, 0.8] }
// Nobody may lose their ears to the top of the page
const HEADROOM = 96
// How far the plate pushes the picture aside
const ASIDE: Record<Size, number> = { tall: 0, low: 0.2, wide: 0.18 }

export interface Booth {
  size: Size
  zoom: number
  // The part of the canvas that is seen
  width: number
  height: number
  // The ground between the feet
  x: number
  y: number
}

export function boothOf(view: View): Booth {
  const size = sizeOf(view)
  const wanted = (size === 'tall' ? view.width : view.height) / SEEN[size]
  const zoom = Math.max(1, Math.round(view.scale * wanted) / view.scale)
  return { size, zoom, width: view.width / zoom, height: view.height / zoom, x: Math.round(view.width / 2), y: Math.round(view.height * GROUND[size]) }
}

// Beside is 0 while the story runs and 1 once the plate has come
export function shotOf({ size, zoom, width, height, x, y }: Booth, beside: number, punch = 0): Shot {
  const [story, plate] = SHOWN[size]
  const share = size === 'tall' ? story + (Math.max(plate, Math.min(0.62, HEADROOM / height)) - story) * beside : story
  const at = [x + width * ASIDE[size] * beside, y - share * height + height / 2] as const
  return { zoom: zoom * (1 + punch), at, loose: punch !== 0, steady: true }
}
