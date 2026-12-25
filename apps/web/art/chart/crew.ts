import { bounds, render, viewOf } from '../kit/render.ts'
import { Canvas } from '../kit/png.ts'
import { Rig, STILL, type Creature, type Pose } from '../kit/rig.ts'

export const CREW = { size: 28, frames: 4 }
// Two breaths, a crouch and a leap
const FRAMES: Partial<Pose>[] = [{ breath: -1 }, { t: 0.5, breath: 1 }, { t: 0.25, wind: 0.9 }, { t: 0.75, strike: 0.45, breath: 1 }]

export function renderCrew(creature: Creature): Canvas {
  const { size, frames } = CREW
  const shots = FRAMES.map((frame) => {
    const pose: Pose = { ...STILL, ...frame }
    const rig = new Rig()
    creature.build(rig, pose)
    const view = viewOf(pose)
    return { rig, view, box: bounds(rig, view) }
  })
  const still = shots[0]!.box
  const room = (size - 3) * (0.84 + creature.size * 0.16)
  const zoom = Math.min(room / (still.right - still.left), room / (still.top - Math.min(0, still.bottom)))
  const strip = new Canvas(size * frames, size)
  shots.forEach(({ rig, view }, i) => strip.paste(render(rig, {
    view, zoom, width: size, height: size, centerX: size / 2 - ((still.left + still.right) / 2) * zoom, baseline: size - 2 + Math.min(0, still.bottom) * zoom,
  }), i * size, 0))
  return strip
}
