import type { V3 } from '../../kit/math.ts'
import { paint, type Material } from '../../kit/rig.ts'

export const COLD = '#8fc4ff'
export const LANTERN = '#ffcf8a'

export const skinLook = { gloss: 0.12, light: COLD, contrast: 1.15 }
export const inkSkin = paint('#33276b', skinLook)
export const glow = paint('#59f0e4', { glow: true })
const blotch = ([x, y, z]: V3) => Math.sin(x * 5.2 + 1) * Math.sin(y * 7.4 + 0.4) * Math.sin(z * 5 + 2)
// Its spots get cold bright rims once the sea is back
export const skinOf = (lit: number) => paint('#54409c', skinLook, (u) => {
  const spot = blotch(u)
  if (lit && Math.abs(spot - 0.32) < 0.03 + lit * 0.05) return glow
  return spot > 0.32 ? inkSkin : null
})
// Limbs measure along their length, so their spots are smaller
export const armSkin = paint('#54409c', skinLook, ([x, y, z]) => (Math.sin(Math.atan2(x, z) * 2 + 1) * Math.sin(y * 3.1 + 0.4) > 0.62 ? inkSkin : null))
const cup = paint('#6d4488', { light: COLD, contrast: 0.7 })
const suckerWith = (heart: Material) => paint('#b58ac6', { light: '#dfe6ff', contrast: 0.8 }, ([x, y, z]) => (Math.hypot(x, y) < 0.45 && z > 0 ? heart : null))
const [sucker, suckerLit] = [suckerWith(cup), suckerWith(glow)]
export const suckerOf = (lit: number) => (lit ? suckerLit : sucker)

export const seamed = (seam: Material, holes = 0): Material['mark'] => ([x, y, z]) => (Math.sin(y * 9 + x * 3) * Math.sin(y * 23 + z * 5) > 0.86 - holes ? seam : null)
export const tar = paint('#2c1c2e', { light: LANTERN })
export const plank = paint('#74503f', { grain: 0.16, light: LANTERN }, seamed(tar))
export const plankDark = paint('#5b3d3a', { grain: 0.14, light: LANTERN }, seamed(tar))
export const deckA = paint('#7f5d4b', { grain: 0.14, light: LANTERN }, seamed(tar))
export const deckB = paint('#6d4d42', { grain: 0.14, light: LANTERN }, seamed(tar))
export const rail = paint('#a37452', { grain: 0.12, light: LANTERN })
export const splinter = paint('#d6ab78', { grain: 0.1, light: LANTERN })
export const dark = paint('#120b22', { contrast: 0.5 })
const rust = paint('#a2623f', { grain: 0.2 })
export const iron = paint('#67719a', { gloss: 0.35, light: '#cfe4ff' }, ([x, y, z]) => (Math.sin(x * 3 + 2) + Math.sin(y * 13 + 1) + Math.sin(z * 4 + y * 5) > 1.5 ? rust : null))
export const brass = paint('#d99a3a', { gloss: 0.5 })
export const rope = paint('#a98c62', { grain: 0.25 })
export const kelp = paint('#4c7a45', { light: '#e6ffb0' })
