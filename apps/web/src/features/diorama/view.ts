import type { Ctx } from './canvas'
import { PAINTING, type Frame } from './frame'
import type { Plane } from './places'

const HALF = PAINTING.width / 2
const LEAN: Record<Plane, number> = { back: 2, mid: 1, ground: 0, front: -3 }

// The painting as seen through one window, the gaze goes from -1 to 1
export interface View extends Frame { gaze: number }

function shiftOf({ width, gaze }: View, plane: Plane) {
  const shift = Math.round(gaze * LEAN[plane])
  if (plane === 'front') return shift
  const room = Math.floor((PAINTING.width - width) / 2)
  return Math.min(room, Math.max(-room, shift))
}

export function toView(view: View, plane: Plane, x: number, y: number): [number, number] {
  const { left, top, width, pull, inset } = view
  const shift = shiftOf(view, plane)
  const near = x < HALF
  if (plane === 'front') return [(near ? x - inset : x - PAINTING.width + width + inset) + shift, y - top]
  const inward = plane === 'mid' ? (near ? pull : -pull) : 0
  return [x - left + inward + shift, y - top]
}

const ROW: Record<Plane | 'light', number> = { back: 0, mid: 1, ground: 2, front: 3, light: 4 }

export function drawPlane(ctx: Ctx, sheet: HTMLImageElement, view: View, plane: Plane | 'light') {
  const { left, top, width, height } = view
  const row = ROW[plane] * PAINTING.height
  if (plane === 'light') {
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(sheet, left, row + top, width, height, 0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
    return
  }
  if (plane === 'back' || plane === 'ground') {
    ctx.drawImage(sheet, left - shiftOf(view, plane), row + top, width, height, 0, 0, width, height)
    return
  }
  // Each half keeps to its own side of the window
  for (const x of [HALF, 0]) ctx.drawImage(sheet, x, row + top, HALF, height, toView(view, plane, x, 0)[0], 0, HALF, height)
}

// Still water shivers row by row
export function drawWater(ctx: Ctx, sheet: HTMLImageElement, view: View, [from, to]: readonly [number, number], time: number) {
  const { top, width, height } = view
  const start = view.left - shiftOf(view, 'back')
  for (let y = Math.max(from, top); y < Math.min(to, top + height); y++) {
    const near = (y - from) / (to - from)
    const sway = Math.round(Math.sin(y * 1.9 + time * 1.5) * (0.5 + near * 0.9))
    const x = Math.min(PAINTING.width - width, Math.max(0, start + sway))
    ctx.drawImage(sheet, x, y, width, 1, 0, y - top, width, 1)
  }
}
