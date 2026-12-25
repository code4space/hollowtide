import { multiply, rotate, type M34, type V3 } from '../../kit/math.ts'
import type { Canvas } from '../../kit/png.ts'
import { bounds, render } from '../../kit/render.ts'
import { Rig } from '../../kit/rig.ts'

// A moment of a thing: how it is turned, in degrees, and how far its own movement is, 0 to 1
export interface Moment { turn?: V3; t?: number }

export interface Prop {
  id: string
  // Height of the drawing in creature pixels. A creature is about 72
  tall: number
  // Seen from here in every frame
  view?: V3
  frames?: readonly Moment[]
  build: (k: Rig, t: number) => void
}
export const prop = (one: Prop) => one

const FROM_ABOVE: V3 = [10, -24, 0]
export const steps = (count: number): Moment[] => Array.from({ length: count }, (_, i) => ({ t: count === 1 ? 0 : i / (count - 1) }))
// Once around an axis
export const turning = (count: number, axis: 0 | 1 | 2): Moment[] =>
  Array.from({ length: count }, (_, i) => ({ turn: [0, 1, 2].map((one) => (one === axis ? (i * 360) / count : 0)) as V3 }))

const viewOf = ({ view = FROM_ABOVE }: Prop, { turn = [0, 0, 0] }: Moment): M34 => multiply(multiply(rotate([view[0], 0, 0]), rotate([0, view[1], view[2]])), rotate(turn))

export interface Drawn { id: string; frames: Canvas[]; w: number; h: number }

// All frames share one size, so nothing jumps
export function draw(one: Prop): Drawn {
  const moments = one.frames ?? [{}]
  const shots = moments.map((moment) => {
    const rig = new Rig()
    one.build(rig, moment.t ?? 0)
    const view = viewOf(one, moment)
    return { rig, view, box: bounds(rig, view) }
  })
  const edge = (pick: 'left' | 'right' | 'top' | 'bottom', of: typeof Math.min) => of(...shots.map(({ box }) => box[pick]))
  const [left, right, bottom, top] = [edge('left', Math.min), edge('right', Math.max), edge('bottom', Math.min), edge('top', Math.max)]
  const zoom = (one.tall - 2) / (top - bottom)
  const [w, h] = [Math.ceil((right - left) * zoom) + 2, one.tall]
  return {
    id: one.id, w, h,
    frames: shots.map(({ rig, view }) => render(rig, { view, zoom, width: w, height: h, centerX: 1 - left * zoom, baseline: h - 1 + bottom * zoom })),
  }
}
