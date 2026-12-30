import { hex } from '../../kit/color.ts'
import type { V3 } from '../../kit/math.ts'
import { paint, tint, type Material } from '../../kit/rig.ts'

export const ICE = '#cfeeff'
export const BRASS_LIGHT = '#ffdf9a'

// Light of each phase: sulphur over the sea, dark inside the cloud, pale in the eye
export interface Mood { slate: string; ink: string; band: string; belly: string; cloud: string; shade: string; light: string }
export const MOODS: Record<1 | 2 | 3, Mood> = {
  1: { slate: '#4a5c80', ink: '#303d60', band: '#8194b4', belly: '#a9b9cf', cloud: '#77829f', shade: '#241f4e', light: '#ffe9b4' },
  2: { slate: '#40527a', ink: '#283358', band: '#7389b0', belly: '#9db2d0', cloud: '#5b688f', shade: '#1b1a48', light: '#d6efff' },
  3: { slate: '#4d6590', ink: '#2f4070', band: '#8ca6cc', belly: '#c2d5ea', cloud: '#93a8c8', shade: '#23265c', light: '#f2fbff' },
}

// Always the same for the same spot
export const speck = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }

export const LAMP = '#ffe25e'
export const lampLit = paint(LAMP, { glow: true, light: '#ffffff' })
export const lampHot = paint('#fff7c9', { glow: true, light: '#ffffff' })
export const lampOff = paint('#6c87a6', { gloss: 0.3, light: ICE })
export const lampRim = paint('#28345a', { contrast: 0.6 })

const green = paint('#4f9484', { grain: 0.12, light: '#e2ffe8' })
export const copper = paint('#c8743c', { gloss: 0.35, grain: 0.1, light: '#ffe0a8' }, ([x, y, z]) => (Math.sin(x * 9 + 1) + Math.sin(y * 7 + z * 11 + 2) > 1.25 ? green : null))
export const copperDark = paint('#8f4a30', { light: '#ffcf94' })
export const scar = paint('#2a2f50', { contrast: 0.7 })

export const wisp = paint('#b3c3da', { light: '#ffffff', shade: '#3f4a7c' })
export const maw = paint('#1a1231', { contrast: 0.5 })
export const gum = paint('#6d5a86', { light: '#d9d6ff' })
export const throat = paint('#ffd94a', { glow: true })
export const frost = paint('#bdf0ff', { glow: true })
export const tooth = paint('#eef4fb', { light: '#ffffff', shade: '#48538a' })

// The whole of it seen through, while its own lightning goes through it
export const bone = paint('#fffbe0', { glow: true, light: '#ffffff' })
export const flesh = paint('#2b1f6b', { glow: true, light: '#5a49b8' })
export const RIM = hex('#9fd8ff')

const hideInks = (mood: Mood) => {
  const look = { gloss: 0.16, shade: mood.shade, light: mood.light, contrast: 1.12 }
  return { look, ink: paint(mood.ink, look), band: paint(mood.band, look), belly: paint(mood.belly, { ...look, contrast: 1.05 }), crease: paint(tint(mood.belly, mood.slate, 0.55), look) }
}
export type Hide = (from: number, long: number) => Material
// Whole waves on eight units, so a piece of it can repeat
const round8 = (waves: number) => (waves / 8) * Math.PI * 2
const [WIDE, FINE, BLOTCH, DRIFT] = [3, 7, 4, 1].map(round8) as [number, number, number, number]
// Slate above, silver below, blotched where they meet. Local z is its back, y runs along it
export function hideOf(mood: Mood): Hide {
  const { look, ink, band, belly, crease } = hideInks(mood)
  return (from, long) => paint(mood.slate, look, ([x, y, z]) => {
    const round = Math.atan2(Math.abs(x), -z)
    const at = from + y * long
    const edge = 1.72 + Math.sin(at * WIDE) * 0.1 + Math.sin(at * FINE + 1) * 0.06
    if (round > edge + 0.2) return Math.abs(((at * 2.5) % 1) - 0.5) > 0.44 ? crease : belly
    if (round > edge) return band
    const spots = Math.sin(at * BLOTCH + Math.sin(round * 3) * 1.4) * Math.sin(round * 5.2 + at * DRIFT + (x > 0 ? 1 : 0))
    return spots > 0.5 ? ink : null
  })
}
export const finOf = (mood: Mood) => {
  const ray = paint(tint(mood.slate, mood.belly, 0.35), { light: mood.light, shade: mood.shade })
  return paint(tint(mood.ink, mood.slate, 0.35), { light: mood.light, shade: mood.shade }, ([x]) => (Math.abs(((x * 7.5) % 1) - 0.5) > 0.4 ? ray : null))
}
export const cloudOf = (mood: Mood) => paint(mood.cloud, { light: mood.light, shade: mood.shade, contrast: 0.78, grain: 0.1 })
export const noseOf = (mood: Mood) => paint(mood.slate, { gloss: 0.16, shade: mood.shade, light: mood.light, contrast: 1.12 })

// Ribs around, a spine along the back
export const seenThrough = paint('#2b1f6b', { glow: true, light: '#5a49b8' }, ([x, y, z]: V3) => {
  const round = Math.atan2(Math.abs(x), -z)
  if (Math.abs(round - 0.85) < 0.2 || (Math.abs(((y * 2) % 1) - 0.5) < 0.17 && round > 0.5 && round < 2.3)) return bone
  return null
})
