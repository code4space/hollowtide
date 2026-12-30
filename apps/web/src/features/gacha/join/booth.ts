import type { Spot } from '../../../stage/canvas'
import type { Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { sizeOf, type Size } from '../scene/layout'

// Dots of the stage that should be seen, across on a phone and from top to bottom elsewhere
const SEEN: Record<Size, number> = { tall: 125, low: 118, wide: 180 }
// Where the ground lies on the canvas
const GROUND: Record<Size, number> = { tall: 0.53, low: 0.66, wide: 0.62 }
// Where it is seen in the picture, during the story and beside the plate
const SHOWN: Record<Size, readonly [number, number]> = { tall: [0.66, 0.385], low: [0.88, 0.88], wide: [0.8, 0.8] }
// Nobody may lose their ears to the top of the page. Common ones are small
const HEADROOM = { stage: 96, meadow: 60 }
// How far the plate pushes the picture aside
const ASIDE: Record<Size, number> = { tall: 0, low: 0.2, wide: 0.18 }

// As low as feet may stand above a plate
const LOWEST = 0.46
// How far up the ground may move before the picture steps back instead
const HIGHEST = 0.4

export interface Booth {
  size: Size
  zoom: number
  // The zoom beside the plate
  retreat: number
  // The part of the canvas that is seen
  width: number
  height: number
  // The ground between the feet
  x: number
  y: number
  headroom: number
}

export function boothOf(view: View): Booth {
  const size = sizeOf(view)
  const wanted = (size === 'tall' ? view.width : view.height) / SEEN[size]
  const zoom = Math.max(1, Math.round(view.scale * wanted) / view.scale)
  const furthest = Math.floor((view.scale * view.height * HIGHEST) / HEADROOM.stage) / view.scale
  const y = Math.round(view.height * GROUND[size])
  return { size, headroom: HEADROOM.stage, x: Math.round(view.width / 2), y, ...seenAt(view, zoom), retreat: size === 'tall' ? Math.max(Math.min(zoom, furthest), leastFor(view, y)) : zoom }
}

// Close enough that the ground still fills the page below the plate
const leastFor = ({ scale, height }: View, y: number) => Math.ceil((scale * height * (1 - LOWEST)) / (height - y)) / scale

// Out in the glade
export function meadowOf(view: View, [x, y]: Spot): Booth {
  const { size, zoom } = boothOf(view)
  return { size, headroom: HEADROOM.meadow, x, y, ...seenAt(view, size === 'tall' ? Math.max(zoom, leastFor(view, y)) : zoom) }
}

const seenAt = (view: View, zoom: number) => ({ zoom, retreat: zoom, width: view.width / zoom, height: view.height / zoom })

// Beside is 0 while the story runs and 1 once the plate has come
export function shotOf({ size, zoom, retreat, x, y, headroom, ...near }: Booth, beside: number, punch = 0): Shot {
  const [story, plate] = SHOWN[size]
  const now = zoom + (retreat - zoom) * beside
  const [width, height] = [(near.width * zoom) / now, (near.height * zoom) / now]
  const share = size === 'tall' ? story + (Math.max(plate, Math.min(LOWEST, headroom / height)) - story) * beside : story
  const at = [x + width * ASIDE[size] * beside, y - share * height + height / 2] as const
  return { zoom: now * (1 + punch), at, loose: punch !== 0 || (now !== zoom && now !== retreat), steady: true }
}
