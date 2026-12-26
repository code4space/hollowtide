import type { V3 } from '../../kit/math.ts'
import { smooth, type Rig } from '../../kit/rig.ts'
import { count } from '../kit.ts'
import { copper, copperDark, finOf, hideOf, lampLit, lampRim, MOODS } from './skins.ts'
import { framed, jointsOf, stuck, trunk, type Bend } from './trunk.ts'
import { fish } from './vanes.ts'

const mood = MOODS[2]
const plain = { hide: hideOf(mood), fin: finOf(mood), cloud: lampRim, t: 0, sail: 0.5 }

// The far end of it, down from the other side of the sky
const LOOSE: Bend[] = [
  { at: [1.4, 21.6, 0], r: 1 }, { at: [0.8, 19.6, 0], r: 1 }, { at: [0.4, 17.6, 0], r: 1 }, { at: [0.6, 15.7, 0], r: 1 }, { at: [1.3, 14, 0], r: 0.98 }, { at: [1.9, 12.2, 0], r: 0.96 }, { at: [1.7, 10.4, 0], r: 0.92 }, { at: [0.6, 8.8, 0], r: 0.84 }, { at: [-0.6, 7.4, 0], r: 0.7 }, { at: [-0.9, 5.9, 0], r: 0.52 }, { at: [0, 4.7, 0], r: 0.34 }, { at: [1.3, 4.5, 0], r: 0.18 }, { at: [2.1, 5.2, 0], r: 0.08 },
]
const LASHED: Bend[] = [
  { at: [1.4, 21.6, 0], r: 1 }, { at: [0.8, 19.6, 0], r: 1 }, { at: [0.4, 17.6, 0], r: 1 }, { at: [0.6, 15.7, 0], r: 1 }, { at: [1.3, 14, 0], r: 0.98 }, { at: [1.8, 12.2, 0], r: 0.96 }, { at: [1.7, 10.4, 0], r: 0.92 }, { at: [0.9, 8.5, 0], r: 0.84 }, { at: [0, 6.7, 0], r: 0.7 }, { at: [-0.5, 4.8, 0], r: 0.52 }, { at: [-0.4, 3, 0], r: 0.34 }, { at: [0, 1.5, 0], r: 0.18 }, { at: [0.2, 0.5, 0], r: 0.08 },
]
export function tail(k: Rig, lashed: boolean) {
  const joints = jointsOf((lashed ? LASHED : LOOSE).map((bend) => ({ back: [1, 0, 0.3] as V3, ...bend })))
  trunk(k, joints, { ...plain, lamp: () => (lashed ? 2 : 1), finned: [0, 0.92] })
  const [tip, before] = [joints.at(-1)!, joints.at(-4)!]
  // An arrow has gone right through the end of it
  framed(k, before.at, tip.ahead, tip.back, () => {
    k.plate(smooth([[-0.1, -0.2], [-0.5, 0.5], [-0.66, 1.3], [-0.2, 0.96], [0, 1.5], [0.2, 0.96], [0.66, 1.3], [0.5, 0.5], [0.1, -0.2]], 2), 0.08, finOf(mood), { rot: [0, 90, 0], round: 0.03 })
  })
  stuck(k, joints[34]!, [0.4, 0.2, 0.3], 0.7, () => fish(k, 0.7, 20))
}

// A piece of it that fits on top of itself, eight units long
export const PASSING = { long: 8, thick: 2.05 }
export function passing(k: Rig) {
  const { long, thick } = PASSING
  const skin = hideOf(mood)
  for (const i of count(18)) framed(k, [0, i - 5, 0], [0, 1, 0], [0.86, 0, 0.5], () => k.limb([0, 0, 0], [0, 1, 0], thick, thick, skin(i % long, 1)))
  for (const i of count(18)) {
    const step = i % long
    const high = 0.95 + 0.35 * Math.sin((step / long) * 12.566) + (step % 3 === 1 ? -0.3 : 0)
    const after = 0.95 + 0.35 * Math.sin(((step + 1) / long) * 12.566) + ((step + 1) % long % 3 === 1 ? -0.3 : 0)
    framed(k, [0, i - 5, 0], [0.86, 0, 0.5], [0.5, 0, -0.86], () => k.plate([[0.04, thick * 0.8], [0.04, thick + after], [-0.5, thick + (high + after) * 0.4], [-1.04, thick + high], [-1.04, thick * 0.8]], 0.09, plain.fin))
  }
  for (const i of count(9)) for (const [x, z] of [[-0.05, 1], [-0.75, 0.66]] as const) {
    k.ball([x * thick, i * 2 - 4.5, z * thick * 0.94], 0.42, lampRim)
    k.ball([x * thick, i * 2 - 4.5, z * thick], 0.32, lampLit)
  }
  // One of each eight units
  for (const base of [-8, 0, 8]) {
    k.limb([0.5, base + 3.1, thick * 0.8], [0.2, base + 3.9, thick + 1.3], 0.13, 0.1, copper)
    k.plate([[-0.5, 0], [0.2, 0.36], [0.05, 0], [0.2, -0.36]], 0.1, copperDark, { pos: [0.16, base + 4, thick + 1.35], rot: [0, 0, 24] })
  }
}
