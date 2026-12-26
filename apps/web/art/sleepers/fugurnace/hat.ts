import type { V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { TAU } from '../kit.ts'
import { hot } from './glass.ts'
import type { Stance } from './body.ts'

const gap = paint('#5a2838', { light: '#ffc79a' })
const pale = paint('#c87850', { light: '#ffe0a8' })
// Courses of brick, each half a brick further round
const bricks = (color: string, rows: number, across: number) => paint(color, { light: '#ffd9a0', shade: '#2d1448', grain: 0.08 }, ([x, y, z]): Material | null => {
  const row = Math.floor(y * rows)
  const turn = (Math.atan2(x, z) / TAU) * across + (row % 2) * 0.5
  if (((y * rows) % 1 + 1) % 1 < 0.2 || ((turn % 1) + 1) % 1 < 0.13) return gap
  return Math.sin(row * 7.1 + Math.floor(turn) * 3.7) > 0.72 ? pale : null
})
const [low, high, neck] = [bricks('#a0503e', 5, 14), bricks('#9a4a3c', 5, 12), bricks('#8c4239', 5, 9)]
const iron = paint('#3c2c44', { gloss: 0.3, light: '#cfe4ff' })
const [lit, bright] = [hot('#ffb040'), hot('#fff0b0')]

// Somebody built a kiln on it once, and it did not like to mention it
export function kilnHat(k: Rig, place: V3, up: V3, s: Stance) {
  const rot: V3 = [(Math.atan2(up[2], up[1]) * 360) / TAU, 0, (Math.asin(-up[0]) * 360) / TAU]
  k.at({ pos: place, rot, scale: 0.94 }, () => {
    k.limb([0, 0.05, 0], [0, 0.52, 0], 0.74, 0.62, low)
    k.limb([0, 0.5, 0], [0, 1.05, 0], 0.62, 0.32, high)
    k.limb([0, 1.02, 0], [0, 1.6, 0], 0.3, 0.26, neck)
    k.ring([0, 1.66, 0], 0.26, 0.09, low)
    k.ring([0, 0.5, 0], 0.64, 0.05, iron)
    k.ring([0, 1.08, 0], 0.33, 0.05, iron)
    k.ball([0, 1.62, 0], [0.2, 0.1, 0.2], s.heat > 1 ? bright : lit)
    // Door and a window, lit from below
    k.at({ rot: [0, -24, 0] }, () => {
      k.box([0, 0.22, 0.66], [0.2, 0.3, 0.1], 0.06, s.heat > 1 ? bright : lit)
      k.ball([0, 0.86, 0.44], 0.1, s.heat > 1 ? bright : lit)
    })
  })
}

const courses = (color: string) => paint(color, { light: '#ffd9a0', shade: '#2d1448', grain: 0.08 }, ([, y]) => (Math.abs(y - 0.25) < 0.1 || Math.abs(y + 0.4) < 0.1 ? gap : null))
const [stub, stubPale] = [courses('#a0503e'), courses('#b8653f')]
const [flame, heart] = [hot('#ff9a3a'), hot('#fff0a8')]
// The lowest courses, and a draught that nobody closes any more
export function brokenHat(k: Rig, place: V3, up: V3, s: Stance) {
  const rot: V3 = [(Math.atan2(up[2], up[1]) * 360) / TAU, 0, (Math.asin(-up[0]) * 360) / TAU]
  k.at({ pos: place, rot, scale: 0.94 }, () => {
    for (const [i, turn] of [0, 38, 74, 112, 148, 186, 222, 258, 296, 332].entries()) {
      const tall = 0.16 + ((i * 7) % 5) * 0.09
      k.at({ rot: [0, turn, 0] }, () => k.box([0, tall / 2, 0.62], [0.23, tall / 2 + 0.14, 0.1], 0.03, i % 3 ? stub : stubPale))
    }
    k.ring([0, 0.02, 0], 0.72, 0.06, iron)
    k.ball([0, 0.06, 0], [0.56, 0.1, 0.56], s.heat > 1 ? heart : flame)
    const tall = (0.42 + s.flare * 0.7 + s.full * 0.5) * (1 - s.limp * 0.8)
    const sway = Math.sin(s.t * TAU) * 0.1
    k.soft(0.12, () => {
      k.limb([0, 0.3, 0], [sway * 0.5, 0.3 + tall * 0.6, 0], 0.34, 0.2, flame)
      k.limb([sway * 0.5, 0.3 + tall * 0.6, 0], [sway * 1.6, 0.42 + tall * 1.3, 0], 0.2, 0.02, flame)
    })
    k.limb([0, 0.3, 0.16], [sway * 0.6, 0.3 + tall * 0.7, 0.12], 0.2, 0.02, heart)
  })
}
