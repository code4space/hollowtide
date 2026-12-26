import type { V3 } from '../../kit/math.ts'
import { paint, type Material } from '../../kit/rig.ts'

const DUSK = '#2c2166'
const pale = { light: '#fff6f2', shade: DUSK, contrast: 1.08 }
const freckle = paint('#a08cc2', pale)
const spots = ([x, y, z]: V3) => Math.sin(x * 7.1 + 2) * Math.sin(y * 9.3 + 0.7) * Math.sin(z * 6.2 + 1)
export const skin = paint('#b9aad4', pale, (u) => (spots(u) > 0.5 ? freckle : null))
// Limbs and cheeks have no freckles
export const plain = paint('#b9aad4', pale)
export const blush = paint('#cf8db4', pale)
export const seam = paint('#5d3268', { shade: DUSK, contrast: 0.6 })
export const nostril = paint('#6d437a', { shade: DUSK, contrast: 0.5 })

export const stalk = paint('#a83d78', { light: '#ffd3dc', shade: DUSK, contrast: 1.05 })
export const plume = paint('#bf4d8a', { light: '#ffd9e0', shade: DUSK, contrast: 1.1 })
export const plumeDeep = paint('#86296a', { light: '#ffd3dc', shade: DUSK })

const finRib = paint('#a877b4', { light: '#ffeef4', shade: DUSK })
export const fin = paint('#c99fcb', { light: '#fff0f4', shade: DUSK, contrast: 0.95 }, ([x, y]) => (Math.abs(Math.sin(x * 4.2 + Math.sin(y * 1.3) * 0.8)) < 0.16 ? finRib : null))

export const string = paint('#8a7a9c', { contrast: 0.6 })
export const brass = paint('#a8803f', { gloss: 0.45, light: '#ffe9a8', shade: DUSK })
// Out, with only the night in it
export const glass = paint('#34456e', { gloss: 0.3, light: '#b9d6ff', contrast: 1.1 })
export const burning = paint('#ffc861', { glow: true, light: '#ffffff', contrast: 1.3 })

const padVein = paint('#2f6050', { shade: '#16254f' })
export const pad = paint('#3f7a5c', { light: '#dcffc0', shade: '#16254f' }, ([x, y]) => (Math.abs(Math.sin(Math.atan2(y, x) * 5.5)) < 0.13 ? padVein : null))
export const padUnder = paint('#7a4a78', { shade: DUSK })
export const petal = paint('#ecc6dc', { light: '#ffffff', shade: '#5a3a90' })
export const petalDeep = paint('#d284b3', { light: '#fff0f4', shade: '#4a2f86' })
export const pollen = paint('#ffd766', { light: '#ffffff', contrast: 0.7 })
export const stem = paint('#2f6656', { light: '#cfffc0', shade: '#16254f' })

// Eyes. The pupil of an open one is drawn in the browser
export const EYE = { ring: '#7a4580', iris: '#ffdf8e', heart: '#fff0b4' }
const lid = paint('#a593c6', pale)
const crease = paint('#4e2f68', { shade: DUSK, contrast: 0.5 })
const pupil = paint('#150c26', { contrast: 0.2 })
const spark = paint('#ffffff', { glow: true, contrast: 0.2 })
const [ring, iris, heart] = [EYE.ring, EYE.iris, EYE.heart].map((color) => paint(color, { glow: true, contrast: 0.4 })) as [Material, Material, Material]
export const eyeSkins = new WeakSet<Material>()
// Open 0 to 1. A shut one is a line that smiles as well
export function eyeOf(open: number, pupils: boolean): Material {
  const surface = paint(EYE.iris, { glow: true, contrast: 0.4 }, ([x, y, z]) => {
    if (z < 0) return plain
    if (open < 0.12) return Math.abs(y + 0.24 - x * x * 0.55) < 0.17 && Math.abs(x) < 0.96 ? crease : lid
    const upper = open * 1.55 - 0.6 - x * x * 0.3
    const lower = -0.9 + x * x * 0.3
    if (y > upper) return y < upper + 0.2 ? crease : lid
    if (y < lower) return lid
    const far = Math.hypot(x, y)
    if (pupils && far < 0.7) return Math.hypot(x + 0.24, y - 0.28) < 0.18 ? spark : pupil
    return far > 0.92 ? ring : far > 0.8 ? iris : heart
  })
  eyeSkins.add(surface)
  return surface
}

const gum = paint('#b4588a', { shade: DUSK, contrast: 0.7 })
const gumDeep = paint('#722c64', { shade: DUSK, contrast: 0.6 })
const night = paint('#1a1040', { contrast: 0.3 })
export const throat = paint('#1a1040', { contrast: 0.3 })
const deepNight = paint('#0c0722', { contrast: 0.2 })
const tongue = paint('#d87aa2', { light: '#ffe6ea', shade: DUSK, contrast: 0.8 })
const moon = paint('#fff2c2', { glow: true, contrast: 0.2 })
const star = paint('#7f8ad8', { glow: true, contrast: 0.2 })
// Far from the lips, where they would be teeth
const STARS: [number, number][] = [[-0.34, -0.06], [-0.2, -0.3], [0.36, -0.26], [0.46, 0]]
const inMoon = (x: number, y: number) => Math.hypot(x - 0.06, y + 0.1) < 0.17 && Math.hypot(x - 0.14, y + 0.04) > 0.15
// No teeth. There is a night in there, and it goes a long way back
export const mawOf = (gape: number): Material => paint('#1a1040', { contrast: 0.3 }, ([x, y, z]) => {
  if (z < -0.1) return plain
  const far = Math.hypot(x, y)
  if (far > 0.9) return gum
  if (far > 0.8) return gumDeep
  if (Math.hypot(x / 0.62, (y + 0.86) / 0.44) < 1) return tongue
  if (gape > 0.5 && inMoon(x, y)) return moon
  if (gape > 0.5 && STARS.some(([sx, sy]) => Math.abs(x - sx) < 0.026 / gape && Math.abs(y - sy) < 0.036 / gape)) return star
  return far > 0.56 ? night : deepNight
})
