import { add, clamp, dot, scale, sub, unit, type V3 } from '../../kit/math.ts'
import { paint, type Material } from '../../kit/rig.ts'
import { bayer } from '../../scenes/kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { viewFrom } from '../giant.ts'
import { count, TAU } from '../kit.ts'
import { swallowed } from './belly.ts'

// How hot it is inside: 0 shut, 1 red, 2 yellow, 3 the colour that has no name
export type Heat = 0 | 1 | 2 | 3
export interface Melt {
  heat: Heat
  // 0 small and folded, 1 as large as it gets
  full: number
  // Share of its back that is still under cold crust
  crust: number
  // Turns 0 to 1 over one loop, the fire moves with it
  t: number
  // Thin white lines run over it, 0 to 1
  strain: number
  // Limp and pale, after it has let go
  limp: number
  // The deep red it has once all crust is gone
  bare: boolean
  // How much of the fire shows while it is shut
  ember: number
}

const VIEW = viewFrom()
// Axes of the screen, in the space of the sculpture
const [RIGHT, UP, TOWARDS] = [0, 4, 8].map((i): V3 => [VIEW[i]!, VIEW[i + 1]!, VIEW[i + 2]!]) as [V3, V3, V3]

export const hot = (color: string, contrast = 0.5) => paint(color, { glow: true, contrast, light: '#fff6d8', shade: '#5a1030' })
const ramp = (...colors: string[]) => colors.map((color) => hot(color))
// From the rim of the glass to the fire in the middle
const FIRE: Record<Heat, Material[]> = {
  0: ramp('#2b1532', '#351832', '#451b33', '#5f2032', '#8a2c30', '#c2462c', '#f47a34', '#ffb052'),
  1: ramp('#4a1428', '#7a1c2a', '#ae2a2b', '#dd452a', '#ff6d2c', '#ff9d3a', '#ffd268', '#ffe9a0'),
  2: ramp('#a02a28', '#d94a2a', '#fb7a2c', '#ffa634', '#ffcd4c', '#ffe98c', '#fff6c0', '#fffce8'),
  3: ramp('#ee8094', '#ffb0bc', '#e2bcff', '#b8dcff', '#bcffe2', '#eeffd0', '#fffdf0', '#ffffff'),
}
const BARE = ramp('#46122e', '#5e162f', '#801f30', '#a82c30', '#d8482c', '#ff7a30', '#ffb24e', '#ffdc8a')
const LIMP = ramp('#8a4058', '#b85a62', '#d97a6c', '#eb9a7c', '#f6b98e', '#fdd6a8', '#fff0cc', '#fffbe8')
const SHEEN: Record<Heat, Material> = { 0: hot('#b98494', 0.1), 1: hot('#ffdcb8', 0.1), 2: hot('#fffaf0', 0.1), 3: hot('#ffffff', 0.1) }
const CRACK = hot('#ffffff', 0.1)

const plates = (...colors: string[]) => colors.map((color) => paint(color, { gloss: 0.1, grain: 0.1, light: '#ffc79a', shade: '#1a1038', contrast: 1.1 }))
const PLATES = plates('#43304a', '#4d3750', '#392843', '#564058')
const EDGE = paint('#7a5a68', { light: '#ffd9b0', shade: '#2a1840' })
const SOOT = ['#1d1322', '#2a1a2a', '#3e2430'].map((color) => hot(color, 0.3))
// Colours of a bubble that is about to go, one after another
const OPAL = ramp('#ffc4dc', '#e6b8ff', '#b4c8ff', '#a8f4ea', '#d8ffc0', '#fff2b8')
const SEAM: Record<Heat, Material> = { 0: hot('#e8552a'), 1: hot('#ff8a34'), 2: hot('#ffd45a'), 3: hot('#ffffff') }

const angleTo = (a: V3, b: V3) => Math.acos(clamp(dot(a, b), -1, 1))
export const facing = (azimuth: number, elevation: number): V3 => {
  const [a, e] = [(azimuth / 360) * TAU, (elevation / 360) * TAU]
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]
}

// Cells of the crust, spread evenly over a ball
const MANY = 120
const CELLS = count(MANY).map((i): { at: V3; luck: number } => {
  const y = 1 - (2 * (i + 0.5)) / MANY
  const turn = i * 2.39996 + noise(i, 3, 5) * 0.7
  const r = Math.sqrt(1 - y * y)
  return { at: unit([Math.cos(turn) * r, y + (noise(i, 7, 2) - 0.5) * 0.12, Math.sin(turn) * r]), luck: noise(i * 7.3, 1.5, 9) }
})
function cellAt(d: V3) {
  let [first, second, luck, home] = [9, 9, 0, 0]
  CELLS.forEach(({ at: spot, luck: own }, i) => {
    const far = angleTo(spot, d)
    if (far < first) [second, first, luck, home] = [first, far, own, i]
    else if (far < second) second = far
  })
  return { edge: second - first, luck, home }
}

// Dark on top, open in front and below, where the fire shows
const covered = (d: V3) => clamp((d[1] - 0.12) * 1.5 + Math.max(0, -d[2]) * 0.9 + Math.abs(d[0]) * 0.32 - Math.max(0, d[2]) * 0.42 + 0.12)

function crustAt(d: V3, { crust, full, heat, limp }: Melt): Material | null {
  if (!crust) return null
  const { edge, luck, home } = cellAt(d)
  const cover = covered(d)
  if (cover < 0.16 + luck * 0.34 || luck * 0.6 + 0.24 > crust + cover * 0.3) return null
  // The plates stay as large as they were, the skin between them does not
  const gap = 0.022 + full * 0.12 + limp * 0.03 + (1 - crust) * 0.05
  if (edge < gap) return edge < gap - 0.05 ? null : SEAM[heat]
  return edge < gap + 0.035 ? EDGE : PLATES[home % PLATES.length]!
}

// Loops with the frames
const wander = (x: number, y: number, t: number, seed: number) =>
  noise(x + Math.cos(t * TAU) * 0.7 + 20, y + Math.sin(t * TAU) * 0.7 + 20, seed)

// Tongues of fire, seen through the glass
function fireAt(x: number, y: number, { t, full }: Melt): number {
  const lick = wander(x * 2.6, y * 1.5 - 0.4, t, 4) - 0.5
  const flicker = wander(x * 6 + 3, y * 3, t, 11) - 0.5
  const [cx, cy] = [x - 0.02, y + 0.26 - full * 0.08]
  const far = Math.hypot(cx * (1.02 + y * 0.32), cy * (y > -0.26 ? 0.86 : 1.2))
  return 1.06 - far * (1.12 - full * 0.16) + lick * 0.34 + flicker * 0.14
}

// Light on the upper left and lower right, as on any glass
function shineAt(x: number, y: number): 0 | 1 | 2 {
  const [far, turn] = [Math.hypot(x, y), Math.atan2(y, x)]
  if (far > 0.72 && far < 0.82 && turn > 2.0 && turn < 2.72) return Math.abs(turn - 2.52) < 0.035 ? 0 : 2
  if (far > 0.7 && far < 0.79 && turn > 2.8 && turn < 2.95) return 2
  return far > 0.86 && far < 0.905 && turn > -1.0 && turn < -0.35 ? 1 : 0
}

// Hairlines from top to bottom, more of them the closer it is
function strainAt(d: V3, strain: number): boolean {
  if (!strain) return false
  const turn = Math.atan2(d[0], d[2])
  return count(Math.round(3 + strain * 7)).some((i) => {
    const home = ((i * 2.4 + 0.5) % TAU) - Math.PI
    const bends = Math.sin(d[1] * 9 + i * 2) * 0.1 + Math.sin(d[1] * 23 + i) * 0.05 + Math.sin(d[1] * 51 + i * 3) * 0.02
    const reach = 0.2 + strain * 0.5 * (0.6 + noise(i, 2, 8) * 0.8)
    const middle = noise(i, 5, 3) * 1.2 - 0.5
    const thin = 0.012 * (1 - Math.abs(d[1] - middle) / reach) + 0.004
    return Math.abs(d[1] - middle) < reach && Math.abs(turn - home - bends) * Math.hypot(d[0], d[2]) < thin
  })
}

export interface Bulb { center: V3; radius: V3 }
export interface Skin { body: Bulb; cheeks: Bulb[]; mouth: V3; melt: Melt }
const within = (p: V3, { center, radius }: Bulb): V3 => { const from = sub(p, center); return [from[0] / radius[0], from[1] / radius[1], from[2] / radius[2]] }
const onScreen = (p: V3, { center, radius }: Bulb) => { const from = sub(p, center); return [dot(from, RIGHT) / radius[0], dot(from, UP) / radius[1]] as const }

const sootAt = (d: V3, mouth: V3, full: number): Material | null => {
  const near = angleTo(d, mouth)
  // Licked upwards by the flames
  const turn = Math.atan2(d[1] - mouth[1], d[0] - mouth[0])
  const tongue = noise(turn * 2.2 + 20, near * 1.5 + 3, 6) * 0.2 + Math.max(0, Math.sin(turn)) ** 2 * 0.2
  const edge = 0.25 - full * 0.1 + tongue * (1 - full * 0.25)
  const thin = near / edge + (bayer(Math.round(d[0] * 80), Math.round(d[1] * 80)) - 0.5) * 0.24
  return thin > 1 ? null : SOOT[thin < 0.66 ? 0 : thin < 0.86 ? 1 : 2]!
}

// Colour of one spot of the skin, whatever part it belongs to
function skinAt(p: V3, { body, cheeks, mouth, melt }: Skin): Material {
  const { heat, limp, bare, strain, full, ember } = melt
  const d = unit(within(p, body))
  const [x, y] = onScreen(p, body)
  const soot = sootAt(d, mouth, full)
  if (soot) return soot
  if (strainAt(d, strain)) return CRACK
  const crust = crustAt(d, melt)
  if (crust) return crust
  const shine = shineAt(x, y)
  if (shine && !(limp && shine === 2)) return SHEEN[heat]
  const look = dot(unit([d[0] / body.radius[0], d[1] / body.radius[1], d[2] / body.radius[2]]), TOWARDS)
  // Glass is deepest where one looks along it, and lit from within at the very edge
  const rim = look < 0.2 ? 0.5 : look < 0.42 ? -0.12 : 0
  const cheek = Math.max(...cheeks.map((one) => { const [cx, cy] = onScreen(p, one); return 1 - Math.hypot(cx, cy + 0.12) * 0.86 + (wander(cx * 3, cy * 2, melt.t, 7) - 0.5) * 0.2 }))
  const cold = heat ? 0 : limp ? 0.02 : 0.36 - ember
  // Cords, as in all glass that was blown by mouth
  const cord = Math.sin(d[1] * 17 + Math.sin(Math.atan2(d[0], d[2]) * 2.4 + 1) * 1.6 + Math.sin(d[0] * 5) * 0.5) > 0.95 ? 0.11 : 0
  const level = cord + Math.max(fireAt(x, y, melt) - cold - (heat ? 0 : 0.12), cheek * (heat ? 0.94 : 0.9) - cold * 0.5) + rim * (heat ? 1 : 0.6) - swallowed(x, y, melt.t) * (heat > 1 ? 1 : 0) * (full > 0.6 ? 0.2 : 0)
  if (heat === 3 && level > 0.3 && level < 1.12) {
    const film = (1 - look) * 1.9 + y * 0.4 + (wander(x * 1.5, y * 1.5, melt.t, 13) - 0.5) * 1.3 + melt.t * 0.5 + 3
    return OPAL[Math.floor(film * OPAL.length) % OPAL.length]!
  }
  const steps = limp ? LIMP : heat === 0 && bare ? BARE : FIRE[heat]
  const grid = (bayer(Math.round(x * 90), Math.round(y * 90)) - 0.5) * 0.05
  return steps[clamp(Math.floor((level + grid) * steps.length), 0, steps.length - 1)]!
}

// A part of the body that takes its colours from the whole
export const glassBall = (part: Bulb, skin: Skin): Material =>
  paint('#7a1c2a', { glow: true, contrast: 0.3 }, ([x, y, z]) => skinAt(add(part.center, [x * part.radius[0], y * part.radius[1], z * part.radius[2]]), skin))

export const BARE_PIPE: [glass: Material, end: Material] = [paint('#8a3b4e', { gloss: 0.4, light: '#ffc890' }), hot('#ff9a3a')]
export const PIPE: Record<Heat, [glass: Material, end: Material]> = {
  0: [paint('#6b4a5e', { gloss: 0.3, light: '#ffd9b0' }), hot('#a8402e')],
  1: [paint('#a5525a', { gloss: 0.35, light: '#ffe0b0' }), hot('#ff8a34')],
  2: [paint('#e08a4e', { gloss: 0.4, light: '#fff3c4' }), hot('#ffe27a')],
  3: [paint('#e8c8e4', { gloss: 0.5, light: '#ffffff', shade: '#a06ab8' }), hot('#ffffff')],
}
export const at = ({ center, radius }: Bulb, d: V3, out = 1): V3 => add(center, [d[0] * radius[0] * out, d[1] * radius[1] * out, d[2] * radius[2] * out])
export const outOf = ({ radius }: Bulb, d: V3): V3 => unit([d[0] / radius[0], d[1] / radius[1], d[2] / radius[2]])
export const blendWay = (a: V3, b: V3, t: number): V3 => unit(add(scale(a, 1 - t), scale(b, t)))
