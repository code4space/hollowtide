import { cross, dot, scale, sub, unit, type V2, type V3 } from '../../kit/math.ts'
import { smooth, type Rig } from '../../kit/rig.ts'
import { curve, mix, TAU } from '../kit.ts'
import { barnacle, hornDark, scaled } from './skins.ts'

const DEGREES = 360 / TAU
const flipperSkin = scaled(0.5, 0.1)
const armSkin = scaled(0.72, 0.12, [1, 1.5, 1])

// Turns x along the first way and y along the second
export function facing(along: V3, up: V3): V3 {
  const x = unit(along)
  const y = unit(sub(up, scale(x, dot(up, x))))
  const z = cross(x, y)
  return [Math.asin(Math.max(-1, Math.min(1, -z[1]))) * DEGREES, Math.atan2(z[0], z[2]) * DEGREES, Math.atan2(x[1], y[1]) * DEGREES]
}

// An oar as long as a boat. The front edge is the one it leads with
const BLADE: V2[] = [[-0.3, 0.3], [0.5, 0.56], [1.5, 0.62], [2.5, 0.46], [3.3, 0.12], [3.62, -0.24], [3.3, -0.44], [2.6, -0.52], [2.0, -0.78], [1.4, -0.8], [0.8, -0.9], [0.2, -0.66], [-0.3, -0.42]]
export interface Paddle {
  shoulder: V3
  elbow: V3
  // Where the blade ends, and where its front edge looks
  tip: V3
  lead: V3
  // Length of the blade, 1 is 3.6
  long?: number
  wide?: number
}
export const between = (a: Paddle, b: Paddle, t: number): Paddle => {
  const way = (from: V3, to: V3): V3 => [mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)]
  return { shoulder: way(a.shoulder, b.shoulder), elbow: way(a.elbow, b.elbow), tip: way(a.tip, b.tip), lead: way(a.lead, b.lead), long: mix(a.long ?? 1, b.long ?? 1, t), wide: mix(a.wide ?? 1, b.wide ?? 1, t) }
}
export function paddle(k: Rig, { shoulder, elbow, tip, lead, long = 1, wide = 1 }: Paddle) {
  const along = sub(tip, elbow)
  const size = (Math.hypot(...along) / 3.6) * long
  k.soft(0.3, () => {
    k.tube(curve([shoulder, [mix(shoulder[0], elbow[0], 0.5), mix(shoulder[1], elbow[1], 0.5) + 0.12, mix(shoulder[2], elbow[2], 0.5)], elbow], 2), 0.72, 0.5, armSkin)
    k.at({ pos: elbow, rot: facing(along, lead), scale: [size, size * wide, 1] }, () => k.plate(smooth(BLADE, 3), 0.14, flipperSkin, { round: 0.17 }))
  })
  k.at({ pos: elbow, rot: facing(along, lead), scale: [size, size * wide, 1] }, () => {
    k.cone([1.5, 0.66, 0.02], [1.74, 1.0, 0.04], 0.13, hornDark)
    k.cone([0.72, 0.62, 0.02], [0.86, 0.86, 0.04], 0.1, hornDark)
    for (const [x, y, r] of [[2.9, -0.1, 0.13], [2.66, 0.08, 0.09], [1.0, -0.4, 0.11]] as const) k.cone([x, y, 0.2], [x, y, 0.2 + r * 1.5], r, barnacle)
  })
}
