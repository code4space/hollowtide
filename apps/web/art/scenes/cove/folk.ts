import type { RGB } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { bounds, render, viewOf } from '../../kit/render.ts'
import { paint, Rig, STILL } from '../../kit/rig.ts'
import { PEOPLE } from '../../people/cast.ts'
import { DRIFTER_FRAMES, drifter, FACINGS, type Facing } from '../../people/drifter.ts'
import { sprite, type Sprite } from '../home/kit.ts'
import { AIR, type Hour } from '../home/moods.ts'

const FRAME = { width: 68, height: 84, tall: 74, floor: 79 }

const dressed = (color: readonly number[], hour: Hour) => [0, 1, 2].map((i) => Math.min(255, Math.round(color[i]! * AIR[hour].light[i]! + AIR[hour].ambient[i]!))) as RGB

// One drawing, worn in the light of each hour
function figure(name: string, image: Canvas, foot: readonly [number, number]): Sprite {
  return sprite(name, image.width, image.height, foot, (layer, { hour }) => layer.fill(0, 0, image.width - 1, image.height - 1, (x, y) => {
    const color = image.get(x, y)
    return color[3] ? dressed(color, hour) : undefined
  }))
}

// All frames share one zoom and one floor
const measures = Object.fromEntries((Object.keys(FACINGS) as Facing[]).map((facing) => {
  const box = bounds(drifter(), viewOf(STILL, FACINGS[facing]))
  return [facing, { zoom: FRAME.tall / (box.top - box.bottom), bottom: box.bottom }]
})) as Record<Facing, { zoom: number; bottom: number }>

const DRIFTER = DRIFTER_FRAMES.map(({ name, facing, stance, blink }) => {
  const { zoom, bottom } = measures[facing]
  const shot = { view: viewOf(STILL, FACINGS[facing]), zoom, width: FRAME.width, height: FRAME.height, centerX: FRAME.width / 2, baseline: FRAME.floor + bottom * zoom }
  return figure(name, render(drifter(stance), shot, blink), [FRAME.width / 2, FRAME.floor])
})

const tweed = paint('#8f7a5c')
const cord = paint('#6a5248')
const shoe = paint('#4a3345', { gloss: 0.2 })
const bust = PEOPLE.find(({ id }) => id === 'odd')!

// The collector stands behind the plank, so the legs stay short
function oddment(breath: number) {
  const k = new Rig()
  k.both(() => {
    k.limb([0.24, 0.7, 0], [0.26, 0.2, 0.02], 0.2, 0.17, cord)
    k.box([0.28, 0.1, 0.1], [0.19, 0.12, 0.28], 0.09, shoe)
  })
  k.soft(0.14, () => {
    k.limb([0, 1.3, 0], [0, 0.68, 0], 0.5, 0.6, tweed)
    k.box([0, 0.58, 0], [0.56, 0.14, 0.42], 0.1, tweed)
  })
  k.at({ pos: [0, 1.06 + breath * 0.025, 0], scale: 0.86 }, () => bust.build(k, { ...STILL, breath }))
  return k
}
const ODDMENT = [0, 1].map((breath) => {
  const view = viewOf(STILL, 14)
  const box = bounds(oddment(0), view)
  const zoom = 72 / (box.top - box.bottom)
  return figure(`oddment-${breath}`, render(oddment(breath), { view, zoom, width: 72, height: 80, centerX: 36, baseline: 76 + box.bottom * zoom }), [36, 76])
})

export const FOLK: readonly Sprite[] = [...DRIFTER, ...ODDMENT]
