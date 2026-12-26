import { hex } from '../kit/color.ts'
import { apply, multiply, rotate, type V3 } from '../kit/math.ts'
import { Canvas } from '../kit/png.ts'
import { render, type Lamp, type Shot } from '../kit/render.ts'
import { Rig } from '../kit/rig.ts'

// Spots of the sculpture the browser wants to know, such as where a hand is
export interface Pose {
  spots?: Record<string, V3>
  // Drawn once more on a sheet of its own, to lay over whoever stands in between
  front?: (k: Rig) => void
  // Last touch on the finished picture, such as glass one can see through
  finish?: (picture: Canvas) => void
}
export interface Giant {
  name: string
  width: number
  height: number
  // Pixels per unit. 30 keeps the pixels as large as everybody else's
  zoom: number
  centerX: number
  baseline: number
  turn?: V3
  lamps?: Lamp[]
  frames: Record<string, (k: Rig) => Pose | void>
  // Has the last word on every picture, such as to lay it on water
  finish?: (draw: Draw) => Canvas
}
// Draws the frame once more, with something around it
export type Draw = (around?: (k: Rig, build: () => void) => void) => Canvas
export interface Face { sprite: string; build: (k: Rig) => Pose | void; middle: V3; radius: number; portrait: { middle: V3; radius: number }; lamps?: Lamp[] }
export interface SleeperArt {
  id: string
  giants: Giant[]
  faces: Face[]
  // Layers of its arena and other flat pictures
  pictures: Record<string, () => Canvas>
}

// Never read by the browser as more than numbers
export interface SheetFacts {
  width: number
  height: number
  centerX: number
  baseline: number
  columns: number
  frames: Record<string, Record<string, [x: number, y: number]>>
  front: string[]
}

export const COLUMNS = 5
const TURN: V3 = [9, -20, 0]
export const viewFrom = ([pitch, yaw, roll]: V3 = TURN) => multiply(rotate([pitch, 0, roll]), rotate([0, yaw, 0]))
// Light of the moon, from behind on the right
export const MOON: Lamp = { color: hex('#9fd8ff'), amount: 0.55, from: [0.85, 0.45, -0.5], above: 0.55 }

function sculpt(build: (k: Rig) => Pose | void) {
  const pose = build(new Rig()) ?? {}
  const rig = new Rig({ worn: pose.front })
  build(rig)
  if (pose.front) rig.wear([0, 0, 0], 1)
  return { rig, pose }
}

// All of it, on the small sheet of paper everybody has in the Almanac
const PAGE = { size: 96, rim: 2 }
export function showFigure(giant: Giant, { build, lamps }: Face): Canvas {
  const whole = { ...giant, lamps, frames: { whole: build } }
  const { image } = showFrame(whole, 'whole')
  let [left, top, right, bottom] = [image.width, image.height, 0, 0]
  for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
    if (image.get(x, y)[3] > 0) [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  }
  const room = PAGE.size - PAGE.rim * 2
  const share = room / Math.max(right - left + 1, bottom - top + 1)
  return showFrame({
    ...whole, zoom: giant.zoom * share, width: PAGE.size, height: PAGE.size,
    centerX: PAGE.size / 2 - ((left + right + 1) / 2 - giant.centerX) * share,
    baseline: PAGE.size - PAGE.rim - (bottom + 1 - giant.baseline) * share,
  }, 'whole').image
}

export interface Shown { image: Canvas; front: Canvas | null; spots: Record<string, [number, number]> }
export function showFrame(giant: Giant, name: string): Shown {
  const { width, height, zoom, centerX, baseline, lamps = [MOON] } = giant
  const view = viewFrom(giant.turn)
  const { rig, pose } = sculpt(giant.frames[name]!)
  const shot: Shot = { view, zoom, centerX, baseline, width, height, swift: true, lamps }
  const spots = Object.entries(pose.spots ?? {}).map(([spot, at]) => {
    const [x, y] = apply(view, at)
    return [spot, [Math.round(centerX + x * zoom), Math.round(baseline - y * zoom)] as [number, number]] as const
  })
  const draw: Draw = (around) => {
    if (!around) return render(rig, shot)
    const again = new Rig()
    around(again, () => { giant.frames[name]!(again) })
    return render(again, shot)
  }
  const image = giant.finish ? giant.finish(draw) : draw()
  pose.finish?.(image)
  return { image, front: pose.front ? render(rig, shot, false, 'worn') : null, spots: Object.fromEntries(spots) }
}

export function showFace({ build, middle, radius, lamps = [MOON] }: Pick<Face, 'build' | 'middle' | 'radius' | 'lamps'>, size: number): Canvas {
  const view = viewFrom()
  const [x, y] = apply(view, middle)
  const zoom = size / 2 / radius
  const { rig, pose } = sculpt(build)
  const image = render(rig, { view, zoom, width: size, height: size, centerX: size / 2 - x * zoom, baseline: size / 2 + y * zoom, swift: true, lamps })
  pose.finish?.(image)
  return image
}
