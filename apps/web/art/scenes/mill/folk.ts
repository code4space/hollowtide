import type { RGB } from '../../kit/color.ts'
import { bounds, render, viewOf } from '../../kit/render.ts'
import { paint, Rig, STILL } from '../../kit/rig.ts'
import type { V3 } from '../../kit/math.ts'
import { PEOPLE } from '../../people/cast.ts'
import { sprite, type Sprite } from '../home/kit.ts'
import { AIR, type Hour } from '../home/moods.ts'

const bustOf = (name: string) => PEOPLE.find(({ id }) => id === name)!
const dressed = (color: readonly number[], hour: Hour) => [0, 1, 2].map((i) => Math.min(255, Math.round(color[i]! * AIR[hour].light[i]! + AIR[hour].ambient[i]!))) as RGB

interface Frame { name: string; rig: Rig; blink?: boolean }
interface Cast { width: number; height: number; tall: number; turn: number }

// The first frame sets the size for all
function cast(frames: readonly Frame[], { width, height, tall, turn }: Cast): Sprite[] {
  const view = viewOf(STILL, turn)
  const box = bounds(frames[0]!.rig, view)
  const zoom = tall / (box.top - box.bottom)
  const floor = height - 5
  return frames.map(({ name, rig, blink = false }) => {
    const image = render(rig, { view, zoom, width, height, centerX: width / 2, baseline: floor + box.bottom * zoom }, blink)
    return sprite(name, width, height, [width / 2, floor], (layer, { hour }) => layer.fill(0, 0, width - 1, height - 1, (x, y) => {
      const color = image.get(x, y)
      return color[3] ? dressed(color, hour) : undefined
    }))
  })
}

const legs = (k: Rig, cloth: ReturnType<typeof paint>, boot: ReturnType<typeof paint>, tall: number) => k.both(() => {
  k.limb([0.24, tall, 0], [0.26, 0.2, 0.02], 0.2, 0.17, cloth)
  k.box([0.28, 0.1, 0.1], [0.19, 0.12, 0.28], 0.09, boot)
})

const cape = paint('#a5627a', { grain: 0.05 })
const apron = paint('#5f6f8c')
const boots = paint('#4a3345', { gloss: 0.2 })
const cocoa = paint('#8a5a44')
const tin = paint('#c9ced6', { gloss: 0.6 })
const brass = paint('#d9a441', { gloss: 0.5 })

// `lift` brings the can up to the axle
function mothRig(breath: number, lift: number) {
  const k = new Rig()
  legs(k, apron, boots, 0.7)
  k.soft(0.14, () => {
    k.limb([0, 1.2, 0], [0, 0.62, 0], 0.46, 0.56, cape)
    k.box([0, 0.56, 0], [0.52, 0.12, 0.4], 0.1, cape)
  })
  k.at({ pos: [0, 0.98 + breath * 0.025, 0], scale: 0.86 }, () => bustOf('moth').build(k, { ...STILL, breath }))
  const hand: V3 = [0.98, 0.96 + lift * 0.86, 0.5]
  k.limb([0.44, 1.34, 0.2], [0.78, 1.04 + lift * 0.5, 0.42], 0.13, 0.11, cape)
  k.limb([0.78, 1.04 + lift * 0.5, 0.42], hand, 0.11, 0.09, cocoa)
  k.ball(hand, 0.13, cocoa)
  k.at({ pos: [hand[0] + 0.12, hand[1] + 0.02, hand[2] + 0.06], rot: [0, 0, -lift * 28] }, () => {
    k.limb([0, -0.12, 0], [0, 0.2, 0], 0.24, 0.17, tin)
    k.limb([0, 0.2, 0], [0, 0.32, 0], 0.09, 0.07, brass)
    k.limb([0.08, 0.16, 0], [0.62, 0.52, 0], 0.06, 0.035, tin)
    k.ring([-0.24, 0.06, 0], 0.13, 0.035, brass, [90, 0, 0])
  })
  return k
}
const MOTH = cast([
  { name: 'moth-0', rig: mothRig(0, 0) }, { name: 'moth-1', rig: mothRig(1, 0) }, { name: 'moth-blink', rig: mothRig(0, 0), blink: true },
  { name: 'moth-lift', rig: mothRig(0.5, 0.55) }, { name: 'moth-oil', rig: mothRig(1, 1) }, { name: 'moth-oil-1', rig: mothRig(0.6, 1), blink: true },
], { width: 84, height: 74, tall: 60, turn: 18 })

const navy = paint('#33497e')
const ochre = paint('#e8b04a')
const patch = paint('#d9593f', {}, ([x, y]) => (Math.abs(((x * 2.4 + 9) % 1) - 0.5) < 0.12 || Math.abs(((y * 2.4 + 9) % 1) - 0.5) < 0.12 ? ochre : null))
const cloth = paint('#6b5a66')
const tan = paint('#d2976b', { grain: 0.05 })

// He helped to build the wheel, and cannot stand it
function perrinRig(breath: number, ears: number) {
  const k = new Rig()
  legs(k, cloth, boots, 0.95)
  k.soft(0.14, () => {
    k.limb([0, 1.5, 0], [0, 0.72, 0], 0.46, 0.56, navy)
    k.box([0, 0.66, 0], [0.54, 0.14, 0.4], 0.1, navy)
  })
  k.box([0.3, 0.92, 0.46], [0.15, 0.15, 0.05], 0.03, patch, [-8, 12, 6])
  k.at({ pos: [0, 1.28 + breath * 0.025 - ears * 0.05, 0], scale: 0.88, rot: [ears * 7, 0, 0] }, () => bustOf('perrin').build(k, { ...STILL, breath }))
  if (ears) k.both(() => {
    k.limb([0.44, 1.72, 0.12], [0.88, 1.98, 0.3], 0.17, 0.14, navy)
    k.limb([0.88, 1.98, 0.3], [0.5, 2.38, 0.34], 0.14, 0.11, navy)
    k.ball([0.45, 2.42, 0.34], [0.13, 0.19, 0.17], tan)
  })
  return k
}
const PERRIN = cast([
  { name: 'keeper-0', rig: perrinRig(0, 0) }, { name: 'keeper-1', rig: perrinRig(1, 0) }, { name: 'keeper-blink', rig: perrinRig(0, 0), blink: true },
  { name: 'keeper-ears', rig: perrinRig(0, 1), blink: true }, { name: 'keeper-ears-1', rig: perrinRig(1, 1), blink: true },
], { width: 72, height: 84, tall: 72, turn: 20 })

export const FOLK: readonly Sprite[] = [...MOTH, ...PERRIN]
