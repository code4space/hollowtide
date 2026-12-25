import type { RGB } from '../../kit/color.ts'
import { CREATURES } from '../../creatures/index.ts'
import { PEOPLE } from '../../people/cast.ts'
import { bounds, render, viewOf } from '../../kit/render.ts'
import { paint, Rig, STILL } from '../../kit/rig.ts'
import { mix, pick, spread } from '../kit/color.ts'
import { Layer } from '../kit/layer.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

const coat = paint('#3d6f9a')
const coatDark = paint('#2a4d78')
const hair = paint('#6d3f4a', { grain: 0.05 }, ([x, y]) => (Math.abs(Math.sin(x * 9 + y * 2.2)) < 0.26 ? hairDark : null))
const hairDark = paint('#4b2a40')
const skin = paint('#e3a184')
const leather = paint('#8a5a44')
const buckle = paint('#e8b04a', { gloss: 0.5 })
const boot = paint('#4a3345', { gloss: 0.2 })
const scarfRed = paint('#d9593f')

// The player, seen from behind: coat, satchel, wind in the hair
function drifter() {
  const k = new Rig()
  k.both((side) => {
    k.limb([0.22, 0.9, 0], [0.25, 0.24, side * 0.05], 0.17, 0.15, leather)
    k.limb([0.25, 0.42, side * 0.05], [0.26, 0.16, side * 0.05], 0.2, 0.2, boot)
    k.box([0.26, 0.1, 0.1 + side * 0.05], [0.18, 0.11, 0.3], 0.09, boot)
  })
  k.soft(0.13, () => {
    k.limb([0, 1.92, 0], [0, 1.15, 0], 0.36, 0.42, coat)
    k.limb([0, 1.15, 0], [-0.06, 0.62, -0.06], 0.42, 0.6, coat)
    k.box([-0.14, 0.56, -0.14], [0.52, 0.12, 0.4], 0.1, coat, [0, 0, 6])
  })
  k.ring([0, 1.24, 0], 0.43, 0.06, leather)
  k.limb([0.34, 1.88, -0.12], [-0.34, 1.2, -0.38], 0.05, 0.05, leather)
  k.box([-0.36, 1.02, -0.36], [0.26, 0.22, 0.12], 0.08, leather, [0, 24, 4])
  k.ball([-0.4, 1.04, -0.5], 0.06, buckle)
  // One arm lifts the lantern, the other hangs
  k.tube([[0.4, 1.84, 0], [0.68, 1.62, 0.1], [0.98, 1.72, 0.22]], 0.18, 0.13, coat)
  k.ball([1.06, 1.76, 0.24], 0.12, skin)
  k.tube([[-0.38, 1.84, 0], [-0.62, 1.5, -0.02], [-0.6, 1.16, 0.08]], 0.18, 0.13, coatDark)
  k.ball([-0.6, 1.06, 0.1], 0.12, skin)
  k.ball([0, 2.0, 0], [0.34, 0.16, 0.32], scarfRed)
  k.limb([0, 2.0, 0.02], [0, 2.3, 0.04], 0.14, 0.14, skin)
  k.soft(0.1, () => {
    k.ball([0, 2.52, -0.02], [0.47, 0.46, 0.46], hair)
    for (const [x, y, z] of [[-0.42, 2.34, -0.16], [-0.2, 2.24, -0.36], [0.12, 2.2, -0.38], [0.38, 2.3, -0.2]] as const) k.limb([x * 0.8, y + 0.16, z * 0.9], [x - 0.12, y - 0.12, z], 0.14, 0.03, hair)
    k.limb([-0.1, 2.9, 0], [-0.4, 3.04, -0.1], 0.12, 0.02, hair)
    k.limb([0.1, 2.94, 0.05], [-0.1, 3.12, 0], 0.1, 0.02, hair)
  })
  k.both(() => k.ball([0.46, 2.42, 0.06], [0.07, 0.12, 0.1], skin))
  return k
}

export function stamp(layer: Layer, rig: Rig, yaw: number, tall: number, [centerX, floor]: readonly [number, number]) {
  const view = viewOf(STILL, yaw)
  const box = bounds(rig, view)
  const zoom = tall / (box.top - box.bottom)
  const image = render(rig, { view, zoom, width: layer.width, height: layer.height, centerX, baseline: floor + box.bottom * zoom })
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (x, y) => {
    const [r, g, b, a] = image.get(x, y)
    return a ? [r, g, b] : undefined
  })
}

const airOf = ({ light, shade }: Hour, amount: number) => (layer: Layer) => {
  layer.each((color, x) => mix(color, shade, amount * (1.1 - (x / layer.width) * 0.5)))
  layer.rim(light, shade, 0.42)
}

const SCARF = spread(5, '#6a1f3c', '#a3324a', '#d65a50', '#f58c62', '#ffc58c')
// A band of cloth, waved in the game column by column
const scarf = (ink: RGB) => piece('scarf', 38, 11, [36, 5], (layer) => {
  layer.poly([[37, 2], [37, 8], [22, 9], [8, 10], [2, 8], [6, 6], [1, 4], [10, 2], [24, 1]], (x, y) => pick(SCARF, 0.6 + Math.sin(x * 0.5) * 0.16 - (y - 4) * 0.07 - (x % 9 === 4 ? 0.24 : 0)))
  layer.outline(ink)
})

// Too young to know that waves should move
const companion = (hour: Hour, name: string, t: number) => piece(name, 48, 46, [24, 42], (layer) => {
  const rig = new Rig()
  CREATURES.find(({ id }) => id === 'brinepup')!.build(rig, { ...STILL, view: 'back', t })
  stamp(layer, rig, 212, 36, [24, 42])
  airOf(hour, 0.3)(layer)
})

export const drifterPieces = (hour: Hour) => [
  companion(hour, 'pup-a', 0), companion(hour, 'pup-b', 0.25), companion(hour, 'pup-c', 0.75),
  piece('drifter', 64, 78, [28, 73], (layer) => {
    stamp(layer, drifter(), 206, 68, [28, 73])
    airOf(hour, 0.34)(layer)
  }, { neck: [[-3, -44]], hand: [[-24, -37]] }),
  scarf(hour.ink),
]

// The ferry keeper from the cast, down to the gunwale
export function perrinBust(layer: Layer, x: number, floor: number, tall: number, hour: Hour) {
  const rig = new Rig()
  PEOPLE.find(({ id }) => id === 'perrin')!.build(rig, STILL)
  const self = new Layer(layer.width, layer.height)
  stamp(self, rig, 20, tall, [x, floor])
  airOf(hour, 0.12)(self)
  layer.stamp(self)
}

export const lantern = ({ lamp: { iron, glass, core } }: Hour) => piece('lantern', 15, 22, [7, 1], (layer) => {
  layer.line([[7, 0], [7, 4]], iron)
  layer.poly([[4, 6], [7, 3], [10, 6]], iron)
  layer.rect(3, 6, 9, 2, mix(iron, glass, 0.25))
  layer.fill(3, 8, 11, 16, (x, y) => {
    if (x === 3 || x === 11) return iron
    return Math.hypot(x - 7, (y - 12.5) * 0.8) < 3 ? core : glass
  })
  layer.rect(2, 17, 11, 2, mix(iron, glass, 0.15))
  layer.rect(5, 19, 5, 1, iron)
})

