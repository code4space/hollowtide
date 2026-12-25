import { PEOPLE } from '../../people/cast.ts'
import type { RGB } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { bounds, render, viewOf } from '../../kit/render.ts'
import { paint, Rig, STILL, type Pose } from '../../kit/rig.ts'
import { sprite } from './kit.ts'
import { AIR } from './moods.ts'

const HEIGHT = 74
const navy = paint('#33497e')
const patch = paint('#d9593f', {}, ([x, y]) => (Math.abs(((x * 2.4 + 9) % 1) - 0.5) < 0.12 || Math.abs(((y * 2.4 + 9) % 1) - 0.5) < 0.12 ? ochre : null))
const ochre = paint('#e8b04a')
const cloth = paint('#6b5a66')
const boot = paint('#4a3345', { gloss: 0.2 })
const bust = PEOPLE.find(({ id }) => id === 'perrin')!

// The bust from the cast, given legs to stand on
function body(pose: Pose) {
  const k = new Rig()
  k.both((side) => {
    k.limb([0.24, 0.95, 0], [0.27, 0.2, 0.02], 0.2, 0.17, cloth)
    k.box([0.28, 0.1, 0.12 * (side === 1 ? 1 : 0.6)], [0.19, 0.12, 0.3], 0.09, boot)
  })
  k.soft(0.14, () => {
    k.limb([0, 1.5, 0], [0, 0.72, 0], 0.46, 0.56, navy)
    k.box([0, 0.66, 0], [0.54, 0.14, 0.4], 0.1, navy)
  })
  k.box([0.3, 0.92, 0.46], [0.15, 0.15, 0.05], 0.03, patch, [-8, 12, 6])
  k.box([-0.34, 1.2, 0.42], [0.12, 0.11, 0.05], 0.03, ochre, [0, -14, -9])
  k.at({ pos: [0, 1.28 + pose.breath * 0.025, 0], scale: 0.88 }, () => bust.build(k, pose))
  return k
}

const frames: Canvas[] = [0, 0.6, 1, 0.6, 0].map((breath, i) => {
  const pose: Pose = { ...STILL, breath, blink: i === 4 }
  const view = viewOf(STILL, 24)
  const rig = body(pose)
  const box = bounds(body(STILL), view)
  const zoom = (HEIGHT - 6) / (box.top - box.bottom)
  return render(rig, { view, zoom, width: 64, height: HEIGHT, centerX: 28, baseline: HEIGHT - 3 + box.bottom * zoom }, pose.blink)
})

const dressed = (color: readonly number[], hour: keyof typeof AIR) => [0, 1, 2].map((i) => Math.min(255, Math.round(color[i]! * AIR[hour].light[i]! + AIR[hour].ambient[i]!))) as RGB

export const PERRIN = [0, 1, 2, 4].map((frame, i) => sprite(['perrin-a', 'perrin-b', 'perrin-c', 'perrin-blink'][i]!, 64, HEIGHT, [28, HEIGHT - 2], (layer, mood) => {
  const image = frames[frame]!
  layer.fill(0, 0, 63, HEIGHT - 1, (x, y) => {
    const color = image.get(x, y)
    return color[3] ? dressed(color, mood.hour) : undefined
  })
}))
