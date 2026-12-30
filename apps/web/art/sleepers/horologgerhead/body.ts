import { sub, type V2, type V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { count, lerp, mix } from '../kit.ts'
import { head } from './head.ts'
import { between, facing, paddle, type Paddle } from './limbs.ts'
import { belfry, carapace } from './shell.ts'
import { belly, brass, brassDark, dark, fold, GLASS, glowing, neck, scaled } from './skins.ts'
import { beat, swing, type Stance } from './stance.ts'

export const AWAKE: Stance = {
  t: 0, breath: 0, open: 0.7, hand: 0, slap: 0, ring: 0, wind: 0, heave: 0, slam: 0, lunge: 0, spin: 0, rear: 0, gape: 0, hurt: 0, jam: 0, rest: 0, toll: 0, pace: 1, works: 0, glass: GLASS.lamp, lit: 0, held: true, drawn: false,
}

// Seen from the front, whatever the view does
const STRAIGHT: V3 = [0, 20, 0]
const trunk = scaled(0.5, 0.1)
const FOLDS = 7

// Before itself, high over the dial, and down on somebody
const GUARDS: Paddle = { shoulder: [2.35, 0.9, 0.7], elbow: [2.3, 0.52, 1.9], tip: [-0.5, 0.32, 2.8], lead: [0.1, 1, 0.5], wide: 1.05 }
const HIGH: Paddle = { shoulder: [2.4, 1.2, 0.6], elbow: [3.35, 2.8, 1.1], tip: [4.95, 6.25, 0.9], lead: [-1, 0.3, 0.2], wide: 1.15 }
const RINGS: Paddle = { shoulder: [2.4, 1.3, 0.4], elbow: [3.95, 3.6, 0.7], tip: [2.0, 6.55, 0.4], lead: [-1, -0.4, 0.2], wide: 1.1 }
const WINDS: Paddle = { shoulder: [2.4, 1.0, 0.6], elbow: [3.5, 0.9, 1.4], tip: [5.0, 3.6, 0.7], lead: [-1, 0.6, 0.4], long: 0.9 }
const DOWN: Paddle = { shoulder: [2.1, 0.95, 0.8], elbow: [0.9, 0.75, 2.3], tip: [-2.5, 0.2, 3.3], lead: [0.2, 1, 0.8], wide: 1.1 }
// The one towards the team
const RESTS: Paddle = { shoulder: [-1.1, 1.25, 0.6], elbow: [-1.9, 0.75, 1.3], tip: [-4.7, 0.2, 2.3], lead: [-0.2, 0.7, 1] }
const DRAWN: Paddle = { shoulder: [-1.1, 1.4, 0.5], elbow: [-2.3, 1.7, 0.4], tip: [-4.5, 4.2, 0.0], lead: [-1, -0.2, 0.6], wide: 1.1 }
const DROPPED: Paddle = { shoulder: [-1.1, 1.3, 0.7], elbow: [-2.2, 0.9, 1.5], tip: [-4.95, 0.35, 2.4], lead: [-0.3, 0.9, 1], wide: 1.1 }

const arch = (wide: number, tall: number): V2[] => [[-wide, -tall], [wide, -tall], ...count(9).map((i): V2 => [Math.cos((i / 8) * Math.PI) * wide, tall - wide + Math.sin((i / 8) * Math.PI) * wide])]
// A window where other clocks have their pendulum
function heart(k: Rig, s: Stance) {
  k.at({ pos: [0.62, 0.86, 1.34], rot: [-8, 4, 0], scale: 0.84 }, () => {
    k.plate(arch(0.64, 0.8), 0.2, brassDark, { round: 0.05 })
    k.plate(arch(0.52, 0.68), 0.1, brass, { pos: [0, 0, 0.1], round: 0.03 })
    k.plate(arch(0.42, 0.58), 0.1, dark, { pos: [0, 0, 0.14], round: 0.01 })
    k.at({ pos: [0, 0.56, 0.18], rot: [0, 0, s.jam ? 0 : beat(s, 24)] }, () => {
      k.limb([0, 0, 0], [0, -0.8, 0], 0.04, 0.04, brass)
      k.ball([0, -0.82, 0], [0.24, 0.24, 0.08], glowing('#ffc648'))
    })
  })
}

function trunkOf(k: Rig, s: Stance) {
  const heave = s.breath * 0.05
  k.soft(0.4, () => {
    k.ball([0.6, 0.82 + heave, -0.3], [2.6, 0.8 + heave, 1.5], trunk)
    k.ball([-1.05, 1.25 + heave, 0.2], [0.95, 0.92, 1.0], trunk)
  })
  k.ball([0.35, 0.68, 0.42], [1.7, 0.7, 1.06], belly)
  // The ones at the back only hold it up
  for (const [x, turn] of [[3.3, -18], [-2.5, 200]] as const) k.at({ pos: [x, 0.24, -0.7], rot: [0, turn, 0] }, () => k.ball([0, 0, 0], [0.95, 0.24, 0.55], trunk))
}

const HEAD: V3 = [-3.15, 2.3, 1.6]
export function horologgerhead(k: Rig, s: Stance) {
  const spot = lerp(HEAD, [-0.95, 0.95, 1.9], s.rest)
  const at: V3 = [
    spot[0] - s.lunge * 0.5 + s.rear * 0.4 + s.hurt * 0.35 + swing(s, 0.03, 0.2),
    spot[1] + s.rear * 0.55 + s.gape * 0.12 - s.lunge * 0.35 - s.jam * 0.95 + s.breath * 0.07 - s.hurt * 0.1,
    spot[2] + s.lunge * 0.5 - s.rear * 0.2 + s.jam * 0.2,
  ]
  const nod: V3 = [4 - s.rear * 14 - s.gape * 9 + s.lunge * 8 + s.jam * 22 + s.rest * 6, -40 + s.hurt * 24 + s.jam * 10 + s.rest * 14, s.jam * -9 + swing(s, 1)]
  const lean = -2 + s.rear * 3 - s.lunge * 4 + s.hurt * 3 + s.jam * 4
  k.at({ rot: STRAIGHT }, () => {
    k.at({ pos: [1.2, 3.12 + s.breath * 0.04 + s.rear * 0.12 - s.rest * 0.62 - s.lunge * 0.08, 0.2], rot: [-17 - s.rear * 3 + s.rest * -8, 9, lean] }, () => {
      carapace(k, s)
      k.at({ pos: [1.3, 2.32, -1.1], rot: [14, -9, -13], scale: 0.84 }, () => belfry(k, s))
    })
    trunkOf(k, s)
    heart(k, s)
    // Folds, pushed together or stretched
    const nape: V3 = [-0.7, 1.7, 0.3]
    const throat: V3 = [at[0] + 0.35, at[1] - 0.12, at[2] - 0.3]
    k.soft(0.12, () => count(FOLDS).forEach((i) => {
      const along = i / (FOLDS - 1)
      const [x, y, z] = lerp(nape, throat, along)
      k.ball([x, y - Math.sin(along * Math.PI) * 0.16, z], [0.36, mix(1.02, 0.74, along), mix(0.98, 0.72, along)], i % 2 ? fold : neck, facing(sub(throat, nape), [0, 1, 0]))
    }))
    k.at({ pos: at, rot: nod, scale: 1.06 }, () => head(k, s))
    const other = between(between(RESTS, DRAWN, s.heave), DROPPED, s.slam)
    paddle(k, { ...other, tip: [other.tip[0] - s.lunge * 0.2, other.tip[1] + s.breath * 0.04, other.tip[2] + s.lunge * 0.8] })
    const hand = [[HIGH, s.hand], [DOWN, s.slap], [RINGS, s.ring], [WINDS, s.wind ? 1 : 0]] as const
    paddle(k, hand.reduce((from, [to, amount]) => between(from, to, amount), GUARDS))
  })
}
