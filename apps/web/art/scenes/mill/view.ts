import { carve, dyed, paintWheel } from '../../../src/features/mill/scene/carving.ts'
import { TALL_LAND } from '../../../src/features/mill/scene/land.ts'
import type { Point } from '../kit/layer.ts'
import { Layer } from '../kit/layer.ts'
import { harbor } from '../harbour.ts'
import type { Sprite } from '../home/kit.ts'
import { MOODS } from '../home/moods.ts'
import { FLOOR } from './floor.ts'
import { HOUSE } from './house.ts'
import { SMALL, YARD } from './yard.ts'

// Upper left corner in the mill's world, and how far the harbour's sky moves up
const [LEFT, TOP] = [174, 100]
const SKY_UP = 60
const FLOOR_LIFT = 12
const TURN = 11
const { wheel, left, back } = TALL_LAND

const STANDING: readonly [name: string, at: Point][] = [
  ['mill-1', [326, 288]], ['beam-tall-dressed', [424, 289]], ['song-bell', [433, 209]], ['flowerpot', [402, 300]], ['mill-lamp', [358, 300]], ['trestle-tall-back', [wheel.x + 17, wheel.y - 8]],
]
const BEFORE: readonly [name: string, at: Point][] = [['trestle-tall-front', [wheel.x, wheel.y]], ['wares', [346, 326]]]

function wheelStill() {
  const carving = carve(wheel.radius, 2)
  const still = new Layer(carving.width, carving.height)
  const pixels = new Uint32Array(still.data.buffer)
  paintWheel(carving, TURN, dyed(([r, g, b]) => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0), pixels)
  return { still, at: [wheel.x - wheel.radius - 2, wheel.y - carving.high] as const }
}

// The mill by day, for whoever hears of it at the harbour
export function view(): Layer {
  const picture = new Layer(480, 270)
  const all = new Map<string, Sprite>([...HOUSE, ...YARD, ...SMALL, ...FLOOR].map((one) => [one.name, one]))
  const lay = (name: string, [x, y]: Point) => {
    const one = all.get(name)
    if (!one) throw new Error(`Nothing here is called ${name}`)
    const layer = new Layer(Math.ceil(one.width), Math.ceil(one.height))
    one.draw(layer, MOODS.day)
    picture.stamp(layer, Math.round(x - one.foot[0]) - LEFT, Math.round(y - one.foot[1]) - TOP)
  }
  picture.stamp(harbor(), 0, -SKY_UP)
  lay('floor-tall', [left, back - FLOOR_LIFT])
  for (const [name, at] of STANDING) lay(name, at)
  const { still, at } = wheelStill()
  picture.stamp(still, at[0] - LEFT, at[1] - TOP)
  for (const [name, at] of BEFORE) lay(name, at)
  return picture
}
