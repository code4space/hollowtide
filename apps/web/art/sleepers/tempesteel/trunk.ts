import { add, cross, dot, scale, sub, unit, type V2, type V3 } from '../../kit/math.ts'
import { smooth, type Material, type Rig } from '../../kit/rig.ts'
import { count, curve, lerp, mix } from '../kit.ts'
import { copper, lampHot, lampLit, lampOff, lampRim, speck, type Hide } from './skins.ts'

const DEGREES = 180 / Math.PI
// Builds in a frame of its own: x to the side, y ahead, z out of its back
export function framed(k: Rig, pos: V3, ahead: V3, back: V3, build: () => void) {
  const y = unit(ahead)
  const z = unit(sub(back, scale(y, dot(back, y))))
  const x = cross(y, z)
  const tilt = Math.asin(Math.max(-1, Math.min(1, -z[1])))
  // Straight up or down, two of the turns are one
  const [yaw, roll] = Math.abs(z[1]) > 0.9999 ? [0, Math.atan2(-x[2] * z[1], x[0])] : [Math.atan2(z[0], z[2]), Math.atan2(x[1], y[1])]
  k.at({ pos, rot: [tilt * DEGREES, yaw * DEGREES, roll * DEGREES] }, build)
}

// Where it goes, and which way its back faces there
export interface Bend { at: V3; back?: V3; r?: number; mist?: number }
export interface Joint { at: V3; ahead: V3; back: V3; r: number; mist: number; along: number }

const UP: V3 = [0, 1, 0]
const STEPS = 5
export function jointsOf(bends: Bend[], steps = STEPS): Joint[] {
  const path = curve(bends.map(({ at }) => at), steps)
  const along = (i: number, pick: (bend: Bend) => number) => { const at = Math.min(bends.length - 1.0001, i / steps); const low = Math.floor(at); return mix(pick(bends[low]!), pick(bends[low + 1]!), at - low) }
  let run = 0
  return path.map((at, i) => {
    const [before, after] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!]
    const ahead = unit(sub(after, before))
    if (i) run += Math.hypot(...sub(at, path[i - 1]!))
    const low = Math.min(bends.length - 2, Math.floor(i / steps))
    const wanted = lerp(bends[low]!.back ?? UP, bends[low + 1]!.back ?? UP, i / steps - low)
    const side = sub(wanted, scale(ahead, dot(wanted, ahead)))
    return { at, ahead, back: Math.hypot(...side) < 0.05 ? UP : unit(side), r: along(i, ({ r = 1 }) => r), mist: along(i, ({ mist = 0 }) => mist), along: run }
  })
}

interface TrunkLook {
  hide: Hide
  fin: Material
  cloud: Material
  // Height of the fin, and how it waves
  sail: number
  t: number
  // How bright each lamp is, 0 to 2
  lamp: (index: number) => number
  // Fin starts and ends here, as a share
  finned?: [number, number]
}

// Turns to cloud lump by lump
function puffs(k: Rig, { at, back, ahead, r, mist, along }: Joint, i: number, cloud: Material, t: number) {
  if (mist < 0.25) return
  const side = cross(ahead, back)
  const many = mist > 0.7 ? 6 : mist > 0.45 ? 4 : 2
  for (const n of count(many)) {
    const turn = speck(i, n) * 6.28
    const out = r * (0.35 + mist * 0.55 + Math.sin((t + speck(n, i)) * 6.28) * 0.03)
    const spot = add(at, add(scale(back, Math.cos(turn) * out), add(scale(side, Math.sin(turn) * out), scale(ahead, (speck(n + 5, i) - 0.5) * 0.5))))
    k.ball(spot, r * (0.24 + mist * (0.14 + speck(along, n) * 0.4)), cloud)
  }
}

const LAMP_EVERY = 5
export function trunk(k: Rig, joints: Joint[], { hide, fin, cloud, sail, t, lamp, finned = [0, 1] }: TrunkLook) {
  const last = joints.length - 1
  k.soft(0.12, () => joints.slice(0, -1).forEach((joint, i) => {
    const next = joints[i + 1]!
    if (joint.mist >= 0.86) return
    const long = Math.hypot(...sub(next.at, joint.at))
    framed(k, joint.at, sub(next.at, joint.at), joint.back, () => k.limb([0, 0, 0], [0, long, 0], joint.r * (1 - Math.max(0, joint.mist - 0.5)), next.r * (1 - Math.max(0, next.mist - 0.5)), hide(joint.along, long)))
  }))
  k.soft(0.1, () => joints.forEach((joint, i) => puffs(k, joint, i, cloud, t)))
  // One fin from its neck to where it is no longer anything
  joints.slice(0, -1).forEach((joint, i) => {
    const share = i / last
    if (joint.mist > 0.62 || share < finned[0] || share > finned[1]) return
    const next = joints[i + 1]!
    const long = Math.hypot(...sub(next.at, joint.at))
    const high = (n: number) => sail * (0.62 + 0.38 * Math.abs(Math.sin(n * 1.3 + 0.4)) + Math.sin(n * 0.8 - t * 6.28) * 0.12) * Math.min(1, (n - finned[0] * last) / 4 + 0.3) * (1 - joint.mist * 0.8)
    const torn = i % 4 === 2 ? 0.45 : i % 7 === 3 ? 0.6 : 1
    const edge: V2[] = [[-0.06, joint.r * 0.7], [-0.06, joint.r + high(i)], [long * 0.35, joint.r + high(i + 0.35) * 0.86], [long * 0.6, joint.r + high(i + 0.6) * torn], [long + 0.06, joint.r + high(i + 1)], [long + 0.06, joint.r * 0.7]]
    // The plate lies along it and stands out of its back
    framed(k, joint.at, joint.back, cross(sub(next.at, joint.at), joint.back), () => k.plate(edge, 0.05, fin, { round: 0.02 }))
  })
  joints.forEach((joint, i) => {
    if (i % LAMP_EVERY !== 2 || joint.mist > 0.6) return
    const bright = lamp(Math.floor(i / LAMP_EVERY))
    const side = cross(joint.ahead, joint.back)
    for (const way of [-1, 1]) {
      const out = unit(add(scale(side, way), scale(joint.back, 0.18)))
      const size = joint.r * 0.155
      k.ball(add(joint.at, scale(out, joint.r * 0.9)), size * 1.6, lampRim)
      k.ball(add(joint.at, scale(out, joint.r * 1.0)), size * (bright > 1 ? 1.3 : 1.1), bright > 1 ? lampHot : bright > 0.5 ? lampLit : lampOff)
    }
  })
}

// A rod out of its hide, with whatever the wind left on it
export function stuck(k: Rig, { at, back, r }: Joint, lean: V3, long: number, build: () => void) {
  const out = unit(add(back, lean))
  const foot = add(at, scale(back, r * 0.8))
  framed(k, foot, out, Math.abs(out[2]) > 0.9 ? UP : [0, 0, 1], () => {
    k.limb([0, 0, 0], [0, long, 0], 0.075, 0.055, copper)
    k.at({ pos: [0, long, 0] }, build)
  })
}

// Two small wings it steers with, just behind its gills
export function flipper(k: Rig, { at, ahead, back, r }: Joint, spread: number, fin: Material) {
  const side = cross(ahead, back)
  for (const way of [1, -1]) {
    const out = unit(add(scale(side, way), add(scale(back, spread - 0.75), scale(ahead, 0.7))))
    framed(k, add(at, scale(side, way * r * 0.8)), out, add(back, scale(side, way * 0.4)), () =>
      k.plate(smooth([[-0.36, 0], [-0.52, 0.7], [-0.4, 1.5], [-0.1, 1.72], [0.02, 1.4], [0.18, 1.5], [0.26, 1.1], [0.42, 1.12], [0.4, 0.5], [0.34, 0]], 2), 0.08, fin, { round: 0.03 }))
  }
}
