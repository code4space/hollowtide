import type { Frame } from './frame'
import type { Places } from './stage/layout'

export interface View { x: number; y: number; zoom: number }
interface Size { width: number; height: number }
interface Point { x: number; y: number }

export const STILL: View = { x: 0, y: 0, zoom: 1 }
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

// Middle of everybody the camera looks at
export function focusOf(ids: readonly string[], places: Places): Point | null {
  const bodies = ids.flatMap((id) => (places[id] ? [places[id].body] : []))
  if (!bodies.length) return null
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  return { x: mean(bodies.map(({ x, w }) => x + w / 2)), y: mean(bodies.map(({ y, h }) => y + h * 0.45)) }
}

// Brings the focus towards the middle, and never shows what is beyond an edge
export function viewOn(focus: Point, zoom: number, { width, height }: Size): View {
  const along = (at: number, length: number) => Math.round(clamp(length / 2 - at * zoom, length * (1 - zoom), 0))
  return { x: along(focus.x, width), y: along(focus.y, height), zoom }
}

export function viewOf(frame: Frame | undefined, places: Places, size: Size): View {
  const shot = frame?.camera
  const focus = shot && focusOf(shot.on, places)
  return focus && shot.zoom > 1 ? viewOn(focus, shot.zoom, size) : STILL
}

// The far picture moves with it, a little less
const DEPTH = 0.6
export function sceneView(view: View, top: number, screen: Size): View {
  if (view.zoom === 1) return STILL
  const zoom = 1 + (view.zoom - 1) * DEPTH
  // The point that stays where it is under the near camera
  const fixed = { x: view.x / (1 - view.zoom), y: view.y / (1 - view.zoom) + top }
  const along = (at: number, length: number) => Math.round(clamp(at * (1 - zoom), length * (1 - zoom), 0))
  return { x: along(fixed.x, screen.width), y: along(fixed.y, screen.height), zoom }
}
export const cssOf = ({ x, y, zoom }: View) => (zoom === 1 ? 'none' : `translate(${x}px, ${y}px) scale(${zoom})`)
