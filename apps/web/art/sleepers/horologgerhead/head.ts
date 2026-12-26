import type { V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { mix } from '../kit.ts'
import { barnacle, glowing, hide, horn, hornDark, mouth, scaled, tongue } from './skins.ts'
import type { Stance } from './stance.ts'

export const EYE_INK = { rim: '#3d2a54', outer: '#7a6bb8', iris: '#b7b0ec', heart: '#e6e4ff' }
const [eyeRim, eyeOuter, eyeIris, eyeHeart] = Object.values(EYE_INK).map((color) => paint(color, { glow: true, contrast: 0.45 })) as [Material, Material, Material, Material]
const pupil = paint('#17102c', { contrast: 0.2 })
const glint = paint('#ffffff', { glow: true, contrast: 0.1 })
const lash = paint('#4a2436', { light: '#a9dcff' })
const lid = paint('#8fa287', { light: '#f4ffe0', shade: '#241a4e' }, ([, y]) => (Math.sin(y * 17) > 0.72 ? hide : null))
const eyeSkins = new WeakSet<Material>()

// The outer end of every line hangs, that is most of its sadness
function eyeball(k: Rig, at: V3, r: number, turn: V3, { open, sad, drawn }: { open: number; sad: number; drawn: boolean }) {
  const surface = paint(EYE_INK.iris, { glow: true, contrast: 0.45 }, ([x, y, z]) => {
    if (z < 0) return hide
    const upper = mix(-0.5, 0.66, open) - x * x * 0.3 - x * sad * 0.32
    const lower = mix(-0.44, -0.72, open) + x * x * 0.26 - x * sad * 0.1
    if (y > upper) return y < upper + 0.12 ? lash : lid
    if (y < lower) return y > lower - 0.1 ? lash : lid
    const far = Math.hypot(x, y * 1.05)
    if (drawn && Math.hypot(x * 1.1, y) < 0.4) return Math.hypot(x + 0.16, y - 0.18) < 0.15 ? glint : pupil
    return far > 0.86 ? eyeRim : far > 0.62 ? eyeOuter : far < 0.32 ? eyeHeart : eyeIris
  })
  eyeSkins.add(surface)
  k.at({ pos: at, rot: turn }, () => k.ball([0, 0, 0], [r, r * 0.94, r * 0.7], surface))
}
export const eyesIn = (k: Rig) => k.prims.filter(({ material }) => eyeSkins.has(material)).map(({ matrix: m, shape }): V3 => {
  const front = shape.kind === 'ball' ? shape.r[2] : 0
  return [m[3]! + m[2]! * front, m[7]! + m[6]! * front, m[11]! + m[10]! * front]
})

const crown = scaled(0.84, 0.07)
const cheek = scaled(0.7, 0.08)

// In the space of the skull: z is ahead, a radius is about 1
export function head(k: Rig, s: Stance) {
  const gape = s.gape
  const open = s.open * (1 - s.hurt * 0.75)
  k.soft(0.22, () => {
    k.ball([0, 0.16, -0.12], [1.06, 0.9, 1.12], crown)
    k.both(() => {
      k.ball([0.62, -0.18, 0.12], [0.56, 0.6, 0.74], cheek)
      // Brows that gave up holding themselves up
      k.limb([0.3, 0.62, 0.74], [1.06, 0.34 - s.jam * 0.08, 0.34], 0.22, 0.24, crown)
    })
  })
  k.both(() => {
    k.at({ pos: [0, 0, 0] }, () => eyeball(k, [0.7, 0.16, 0.66], 0.4, [-2, 48, 0], { open, sad: 0.9 + s.jam * 0.4, drawn: s.drawn }))
    // Bags under them
    k.limb([0.5, -0.24, 0.98], [1.0, -0.22, 0.5], 0.09, 0.08, hide)
  })
  // The upper beak, worn at the edge. Its corners hang as well
  k.at({ rot: [-gape * 9, 0, 0] }, () => {
    k.soft(0.16, () => {
      k.ball([0, 0.06, 0.98], [0.6, 0.52, 0.72], horn)
      k.limb([0, 0.02, 1.4], [0, -0.42, 1.66], 0.36, 0.13, horn)
      k.both(() => k.tube([[0.12, -0.2, 1.4], [0.46, -0.28, 1.0], [0.78, -0.44, 0.44]], 0.26, 0.15, horn))
    })
    k.both(() => {
      k.ball([0.15, 0.24, 1.6], 0.06, hornDark)
      k.tube([[0.03, -0.5, 1.7], [0.3, -0.4, 1.38], [0.62, -0.48, 0.92], [0.92, -0.72, 0.42]], 0.065, 0.05, hornDark)
    })
  })
  k.at({ pos: [0, -0.42, 0.1], rot: [gape * 32, 0, 0] }, () => {
    k.ball([0, -0.1, 0.6], [0.54, 0.16, 0.78], mouth)
    if (gape > 0.2) k.ball([0, 0, 0.6], [0.3, 0.1, 0.5], tongue)
    k.soft(0.14, () => {
      k.ball([0, -0.28, 0.54], [0.6, 0.24, 0.84], horn)
      k.limb([0, -0.26, 1.0], [0, -0.17, 1.28], 0.24, 0.13, horn)
    })
  })
  // Forty years, held as gently as an egg
  if (s.held) {
    k.ball([0.36, -0.52, 1.36], 0.2, glowing('#ffcf52'))
    k.ball([0.42, -0.5, 1.45], 0.14, glowing('#fff3b0'))
  }
  for (const [x, y, z, r] of [[-0.42, 0.94, 0.3, 0.15], [-0.24, 1.02, 0.12, 0.11], [-0.56, 0.84, 0.06, 0.1], [0.34, 0.38, 1.14, 0.09]] as const) k.cone([x, y, z], [x * 1.18, y + r * 1.3, z + r * 0.5], r, barnacle)
}
