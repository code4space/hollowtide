import type { V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { count, curve, mix } from '../kit.ts'
import { cockerel } from './vanes.ts'
import { bone, copper, flesh, gum, ICE, lampHot, lampLit, lampOff, lampRim, maw, scar, frost, throat, tooth, wisp } from './skins.ts'

export interface Face {
  // Jaw, 0 shut to 1
  gape: number
  // Lids, 0 shut to 1
  open: number
  // Brow, -1 worried to 1 stern
  stern: number
  // Light in its throat
  charge: number
  // Sleet on its way out
  chill: number
  // Turns of the weathercock, in degrees
  spin: number
  lit: number
  t: number
  // Pupils are drawn in the browser, except on portraits and when it is dazed
  pupils: 'none' | 'ahead' | 'dizzy'
  xray: boolean
  // Cheeks and throat full of weather
  puff: number
}

export const EYE_INK = { rim: '#1d3767', outer: '#3f9fdc', iris: '#a9e9ff', heart: '#ffffff' }
const [rim, outer, iris, heart] = Object.values(EYE_INK).map((color) => paint(color, { glow: true, contrast: 0.5 })) as [Material, Material, Material, Material]
const pupil = paint('#101634', { contrast: 0.2 })
const lidEdge = paint('#1b2347', { light: ICE })
const eyeSkins = new WeakSet<Material>()

function eyeball(k: Rig, at: V3, r: number, { open, stern, pupils, t }: Face, lid: Material) {
  const surface = paint(EYE_INK.iris, { glow: true, contrast: 0.5 }, ([x, y, z]) => {
    if (z < -0.2) return lid
    const upper = mix(-0.7, 0.66, open) - x * x * 0.3 + x * stern * 0.6
    const lower = mix(-0.6, -0.92, open) + x * x * 0.2
    if (y > upper) return y < upper + 0.16 ? lidEdge : lid
    if (y < lower) return lid
    const far = Math.hypot(x, y)
    if (pupils === 'ahead' && Math.hypot(x * 1.15 + 0.12, y + 0.02) < 0.34) return pupil
    if (pupils === 'dizzy') {
      const round = Math.atan2(y, x) / 6.283 + t
      return Math.abs((((far * 2.1 - round) % 1) + 1) % 1 - 0.5) < 0.2 ? pupil : iris
    }
    return far > 0.86 ? rim : far > 0.62 ? outer : far < 0.3 ? heart : iris
  })
  eyeSkins.add(surface)
  k.ball(at, [r * 0.84, r, r], lidEdge, [0, 58, 0])
  k.ball([at[0] + r * 0.1, at[1], at[2] + r * 0.06], r * 0.94, surface, [0, 58, 0])
}
// Middle of each eye, in the space of the sculpture
export const eyesIn = (k: Rig) => k.prims.filter(({ material }) => eyeSkins.has(material)).map(({ matrix: m, shape }): V3 => {
  const front = shape.kind === 'ball' ? shape.r[2] : 0
  return [m[3]! + m[2]! * front, m[7]! + m[6]! * front, m[11]! + m[10]! * front]
})

const FANGS = [[0.3, 3.14, 0.34], [0.52, 2.86, 0.24], [0.66, 2.5, 0.36], [0.76, 2.12, 0.2], [0.84, 1.76, 0.26], [0.88, 1.4, 0.16]] as const

// Nose ahead along z, neck behind at the origin
export function head(k: Rig, hide: Material, belly: Material, face: Face) {
  const { gape, stern, charge, chill, spin, t, xray, puff } = face
  const inside = charge > 0.3 ? throat : chill > 0.3 ? frost : maw
  const skin = xray ? flesh : hide
  const under = xray ? flesh : belly
  const drop = 4 + gape * 38
  k.soft(0.3, () => {
    k.ball([0, 0.16, 0.5], [1.14, 1.02, 1.3], skin)
    k.ball([0, 0.34, 1.35], [1.0, 0.72, 1.15], skin)
    k.ball([0, 0.16, 2.35], [0.8, 0.46, 1.1], skin)
    k.ball([0, 0.1, 3.05], [0.58, 0.36, 0.5], skin)
    k.both(() => {
      k.ball([0.68 + puff * 0.12, -0.2, 0.75], [0.56 + puff * 0.22, 0.62 + puff * 0.2, 0.85], skin)
      // Brows like the edge of a roof
      k.limb([0.6, 0.84 - stern * 0.1, 2.34], [1.08, 0.98 + stern * 0.06, 1.1], 0.16, 0.26, skin)
      k.ball([1.0, 0.78, 1.0], [0.3, 0.3, 0.5], skin)
    })
  })
  // Lips, a little too long for it
  k.both(() => k.tube([[0, -0.1, 3.44], [0.42, -0.12, 3.26], [0.72, -0.16, 2.6], [0.9, -0.22, 1.8], [0.94, -0.3, 1.1]], 0.13, 0.16, xray ? bone : under))
  k.ball([0, -0.26, 1.9], [0.72, 0.2, 1.3], xray ? bone : gum)
  // Skin at the corners, so nobody looks through it
  if (gape > 0.12) k.soft(0.1, () => {
    k.ball([0, -0.42 - gape * 0.16, 1.1], [0.66, 0.3 + gape * 0.3, 0.6], inside)
    k.ball([0, -0.4 - gape * 0.1, 0.6], [0.66, 0.34 + gape * 0.16, 0.6], inside)
  })
  k.both((side) => {
    for (const [x, z, long] of FANGS) k.cone([x, -0.16, z], [x * 0.96, -0.2 - long * (0.75 + gape * 0.35), z + 0.03 * side], 0.075, xray ? bone : tooth)
  })
  // The jaw that never quite fits the other
  k.at({ pos: [0, -0.42, 0.75], rot: [drop, 0, 0] }, () => {
    k.soft(0.24, () => {
      k.ball([0, -0.16, 0.7], [0.86, 0.36, 1.15], under)
      k.ball([0, -0.14, 1.8], [0.7, 0.28, 1.1], under)
      k.ball([0, -0.04, 2.68], [0.5, 0.26, 0.42], under)
      if (puff > 0.1) k.ball([0, -0.3 - puff * 0.3, 0.2], [0.8, 0.3 + puff * 0.55, 0.9], under)
      k.both(() => k.ball([0.6, 0.02, 0.1], [0.4, 0.5, 0.62], skin))
    })
    k.both(() => k.tube([[0, 0.12, 2.98], [0.38, 0.1, 2.8], [0.66, 0.08, 2.1], [0.82, 0.08, 1.2], [0.86, 0.12, 0.5]], 0.13, 0.13, xray ? bone : skin))
    if (gape > 0.05) k.ball([0, 0.06, 1.5], [0.72, 0.16, 1.32], xray ? bone : charge > 0.6 ? throat : maw)
    k.both(() => {
      for (const [x, z, long] of [[0.24, 2.86, 0.36], [0.5, 2.5, 0.22], [0.64, 2.05, 0.3], [0.74, 1.6, 0.18], [0.8, 1.15, 0.22]] as const) k.cone([x, 0.12, z], [x * 0.94, 0.18 + long, z + 0.04], 0.07, xray ? bone : tooth)
    })
  })
  k.both((side) => {
    eyeball(k, [0.82, 0.48, 1.78], 0.45, face, skin)
    // Nostrils stand up like two short chimneys, and smoke
    k.limb([0.3, 0.3, 3.1], [0.4, 0.62, 3.36], 0.13, 0.11, skin)
    k.ball([0.41, 0.66, 3.39], 0.09, maw)
    const sway = Math.sin((t + (side > 0 ? 0 : 0.35)) * 6.283) * 0.16
    // Two wisps of cloud, worn like a moustache
    if (!xray) k.soft(0.1, () => k.tube(curve([[0.4, 0.2, 3.36], [0.78, 0.34, 3.5], [1.2, 0.16 + sway * 0.3, 3.4], [1.5, -0.3 + sway * 0.7, 3.12], [1.62, -0.86 + sway, 2.74], [1.86, -1.1 + sway, 2.3], [2.2, -0.96 + sway * 0.8, 1.96]], 2), 0.1, 0.03, wisp))
    // Gills
    for (const i of count(3)) k.limb([1.02 - i * 0.03, 0.2 - i * 0.06, -0.12 - i * 0.24], [0.94, -0.52, -0.02 - i * 0.24], 0.055, 0.045, scar)
    // Pores along the jaw light up with the call
    for (const [i, [x, y, z]] of ([[0.9, 0.12, 2.36], [1.08, 0.06, 1.5], [1.18, 0.02, 0.72]] as V3[]).entries()) {
      k.ball([x * 0.96, y, z], 0.15, lampRim)
      k.ball([x, y, z], 0.115, xray || face.lit > 1 ? lampHot : face.lit > 0.5 - i * 0.05 ? lampLit : lampOff)
    }
  })
  // A weathercock went in at an angle, years ago
  k.at({ pos: [0.1, 1.06, 0.55], rot: [-16, 0, -15] }, () => {
    k.ball([0, 0.02, 0], [0.3, 0.12, 0.3], scar)
    k.limb([0, -0.1, 0], [0, 0.86, 0], 0.085, 0.06, copper)
    k.at({ pos: [0, 0.86, 0] }, () => cockerel(k, 1, spin))
  })
}

// Before it lifts its head there is only a cloud. One of its eyes may be open
export function veiled(k: Rig, cloud: Material, face: Face) {
  k.soft(0.08, () => {
    for (const [i, [x, y, z, r]] of ([[0, 0.1, 0.4, 1.15], [0.5, 0.5, 1.1, 0.72], [-0.4, 0.62, 1.2, 0.7], [0.62, -0.1, 1.5, 0.74], [0, 0.3, 2.0, 0.86], [-0.5, -0.1, 2.1, 0.7], [0.4, -0.25, 2.6, 0.62], [0, 0, 3.1, 0.6], [0.5, -0.5, 1.0, 0.7], [0.1, -0.6, 2.0, 0.6], [0.3, 0.2, 3.4, 0.4], [0.9, 0.2, 0.4, 0.66]] as const).entries())
      k.ball([x, y + Math.sin((face.t + i * 0.17) * 6.283) * 0.04, z], r, cloud)
  })
  if (face.open > 0.2) eyeball(k, [1.02, 0.48, 1.78], 0.45, face, cloud)
}
