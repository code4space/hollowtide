import type { V3 } from '../../kit/math.ts'
import { paint, type Material } from '../../kit/rig.ts'

const COLD = '#a9dcff'
const NIGHT = '#241a4e'

// Same number for the same spot
const chance = (x: number, y: number, z: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return value - Math.floor(value)
}
// How far inside its cell a spot lies, 0 on a border
function cells([x, y, z]: V3, size: number): { edge: number; seed: number } {
  const [px, py, pz] = [x / size, y / size, z / size]
  const [ix, iy, iz] = [Math.floor(px), Math.floor(py), Math.floor(pz)]
  let [first, second, seed] = [9, 9, 0]
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    const [cx, cy, cz] = [ix + dx, iy + dy, iz + dz]
    const far = Math.hypot(cx + 0.5 + (chance(cx, cy, cz) - 0.5) * 0.7 - px, cy + 0.5 + (chance(cy, cz, cx) - 0.5) * 0.7 - py, cz + 0.5 + (chance(cz, cx, cy) - 0.5) * 0.7 - pz)
    if (far < first) [second, first, seed] = [first, far, chance(cx + 7, cy, cz)]
    else if (far < second) second = far
  }
  return { edge: second - first, seed }
}

// Plates like old bronze, with pale skin between them
const skinLook = { light: '#d9f6e4', shade: NIGHT, contrast: 1.05 }
const pale = paint('#b4b88f', { light: '#fff6dd', shade: NIGHT, contrast: 0.8 })
const deep = paint('#456a68', skinLook)
export const hide = paint('#5f8578', skinLook)
export const scaled = (size: number, seam = 0.13, stretch: V3 = [1, 1, 1]) => paint('#5f8578', skinLook, ([x, y, z]) => {
  const { edge, seed } = cells([x * stretch[0], y * stretch[1], z * stretch[2]], size)
  return edge < seam ? pale : seed > 0.55 ? deep : null
})
export const neck = paint('#a9ad86', { light: '#fff3cc', shade: NIGHT })
export const fold = paint('#8b9a7c', { light: '#fff3cc', shade: NIGHT })
export const belly = paint('#cfc697', { light: '#fff6dd', shade: NIGHT }, ([x, y]) => (Math.abs(((y * 3.2) % 1) - 0.5) > 0.42 || Math.abs(x) < 0.03 ? hide : null))
export const horn = paint('#b59a6c', { gloss: 0.18, light: '#fff4d2', shade: '#2c2350' }, ([x, y]) => (Math.sin(y * 8 + x * x * 5 + 0.6) > 0.86 ? hornDark : null))
export const hornDark = paint('#6b5a55', { gloss: 0.3, light: '#ffe9bf', shade: '#2c2350' })
export const mouth = paint('#5a1f34', { contrast: 0.7 })
export const tongue = paint('#b5515a', { light: '#ffc9b0', contrast: 0.8 })

// Tortoiseshell, with the light still in it
const amber = paint('#b5622c', { gloss: 0.3, light: '#ffd58a', shade: '#3a1436' })
const honey = paint('#d98d3a', { gloss: 0.3, light: '#fff0b0', shade: '#3a1436' })
export const shell = paint('#5b2a35', { gloss: 0.25, light: '#ffc58a', shade: '#1d1040' }, ([x, y]) => {
  const ray = Math.sin(Math.atan2(y, x + 0.7) * 11 + Math.sin(x * 7) * 0.8)
  return ray > 0.86 ? honey : ray > 0.6 ? amber : null
})
export const shellDark = paint('#3a1c33', { light: '#c98a7a', shade: '#160c34' })
export const rim = paint('#74383a', { gloss: 0.25, light: '#ffcf94', shade: '#1d1040' })
export const rimPale = paint('#a35f45', { gloss: 0.25, light: '#ffe0a8', shade: '#1d1040' })

const verdigris = paint('#4f8f7d', { grain: 0.15, light: '#d8ffe8' })
export const brass = paint('#dba23f', { gloss: 0.5, light: '#fff3b8', shade: '#4a1d3f' })
export const brassOld = paint('#b67d35', { gloss: 0.35, light: '#ffe7a0', shade: '#3a1a40' }, ([x, y, z]) => (Math.sin(x * 5 + 1) + Math.sin(y * 9 + 2) + Math.sin(z * 7) > 1.7 ? verdigris : null))
export const brassDark = paint('#7f5230', { gloss: 0.3, light: '#ffd58a', shade: '#2c1440' })
export const steel = paint('#5b6795', { gloss: 0.4, light: '#dff1ff' })
export const ruby = paint('#d8364f', { gloss: 0.6, light: '#ffc2b0' })

export const stone = paint('#8d8aa8', { grain: 0.18, light: COLD, shade: NIGHT }, ([x, y]) => (Math.abs(((y * 2.5) % 1) - 0.5) > 0.42 || Math.abs((((x + Math.floor(y * 2.5) * 0.37) * 1.7) % 1) - 0.5) > 0.45 ? stoneDark : null))
export const stoneDark = paint('#5a5680', { grain: 0.12, light: COLD, shade: NIGHT })
export const roof = paint('#3f8273', { grain: 0.12, light: '#c9ffe6', shade: '#1c2458' }, ([, y]) => (Math.abs(((y * 6) % 1) - 0.5) > 0.4 ? roofDark : null))
export const roofDark = paint('#2a5a5e', { light: '#c9ffe6', shade: '#1c2458' })
export const weed = paint('#3f7a52', { light: '#dcffb0', shade: '#142a4c' })
export const barnacle = paint('#a9a3ae', { light: '#f4f0ea', shade: '#3a3468' }, ([, y]) => (y > 0.84 ? barnacleLip : null))
const barnacleLip = paint('#6f6880', { light: '#f4f0ea', shade: '#3a3468' })
export const dark = paint('#140b26', { contrast: 0.4 })

// Milk glass with a lamp behind it
export interface Glass { core: string; mid: string; edge: string }
export const GLASS: Record<'lamp' | 'day' | 'night' | 'moon', Glass> = {
  lamp: { core: '#fff1c4', mid: '#f7dc9c', edge: '#e0b46c' },
  day: { core: '#fff8e0', mid: '#fbe6b4', edge: '#ecc27a' },
  // Its own light is out, so numbers can light up
  night: { core: '#2c6fc0', mid: '#215aa8', edge: '#184690' },
  moon: { core: '#e9fbff', mid: '#bfe6f0', edge: '#86bcd8' },
}
const ink = paint('#6b4532', { glow: true, contrast: 0.2 })
const glasses = new WeakSet<Material>()
export const isGlass = (material: Material) => glasses.has(material)
// Cracked once, forty years ago
const CRACK: [number, number][] = [[-0.2, -0.98], [-0.32, -0.62], [-0.24, -0.4], [-0.44, -0.12]]
const nearCrack = (x: number, y: number) => CRACK.slice(1).some(([bx, by], i) => {
  const [ax, ay] = CRACK[i]!
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < 0.012
})
export function glassOf({ core, mid, edge }: Glass, radius: number, numbered = false): Material {
  const flat = { glow: true, contrast: 0.12 }
  const [middle, outer] = [paint(core, flat), paint(edge, flat)]
  const glass = paint(mid, flat, ([px, py]) => {
    const [x, y] = [px / radius, py / radius]
    const far = Math.hypot(x, y)
    if (nearCrack(x, y)) return ink
    if (Math.abs(far - 0.94) < 0.012 || (numbered && Math.abs(far - 0.6) < 0.008)) return ink
    if (numbered && far > 0.66 && far < 0.88) {
      const hour = ((Math.atan2(x, y) / Math.PI) * 6 + 12) % 1
      const off = Math.min(hour, 1 - hour) * far
      if (off < 0.09) return ink
    }
    const wash = far + (chance(Math.floor(px * 15), Math.floor(py * 15), 3) - 0.5) * 0.14
    return wash < 0.5 ? middle : wash > 0.84 ? outer : null
  })
  glasses.add(glass)
  return glass
}
export const glowing = (color: string) => paint(color, { glow: true, contrast: 0.5 })
