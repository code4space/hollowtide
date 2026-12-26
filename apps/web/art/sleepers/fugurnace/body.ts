import { add, apply, dot, rotate, scale, unit, type V2, type V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { count, curve, mix, TAU } from '../kit.ts'
import { at, BARE_PIPE, blendWay, facing, glassBall, hot, outOf, PIPE, type Bulb, type Heat, type Skin } from './glass.ts'
import { brokenHat, kilnHat } from './hat.ts'

// Every number is 0 while it only holds its breath
export interface Stance {
  // Turns 0 to 1 over one loop
  t: number
  breath: number
  // 0 shut and small, 1 as large as it gets
  full: number
  heat: Heat
  strain: number
  // How far the lids are apart, 1 wide awake
  open: number
  // Lids up in the middle, as somebody who is very sorry
  worry: number
  // Lips: forward like somebody with a blowpipe, and apart
  pout: number
  gape: number
  rear: number
  lunge: number
  hurt: number
  // All air is out
  limp: number
  // Under the crust, 1 asleep
  rest: number
  // Fire out of its pipes
  flare: number
  crust: number
  hat: boolean
  // What is left of it
  stump: boolean
  bare: boolean
  // How much of the fire shows while it is shut
  ember: number
  // Pupils are drawn in the browser, except on portraits
  pupils: boolean
}
export const SHUT: Stance = { t: 0, breath: 0, full: 0, heat: 0, strain: 0, open: 0.62, worry: 0, pout: 0, gape: 0, rear: 0, lunge: 0, hurt: 0, limp: 0, rest: 0, flare: 0, crust: 1, hat: true, stump: false, bare: false, ember: 0, pupils: false }
const wave = (s: Stance, amount: number, delay = 0) => Math.sin((s.t - delay) * TAU) * amount

const lipSkin = paint('#33202c', { light: '#e09a78', gloss: 0.2 })
const lipHot = paint('#6e2f34', { light: '#ffc890', gloss: 0.25 })
const lipOpal = paint('#c98aa8', { light: '#ffffff', shade: '#7a4a90', gloss: 0.35 })
const lipOf = (heat: Heat) => (heat === 3 ? lipOpal : heat === 2 ? lipHot : lipSkin)
const tooth = paint('#dcc8b6', { light: '#fff6e0', shade: '#5a2a48', gloss: 0.35 })
const [throat, maw, core] = [hot('#ff8a2c'), hot('#ffd25a'), hot('#fffbe6')]
const lidSkin = paint('#4c3444', { gloss: 0.15, light: '#ffc79a', grain: 0.08 })
const lidHot = paint('#b8503c', { gloss: 0.2, light: '#ffe0b0' })
const lidOpal = paint('#ecc4dc', { gloss: 0.3, light: '#ffffff', shade: '#a06ab8' })
const lidOf = (heat: Heat) => (heat === 3 ? lidOpal : heat ? lidHot : lidSkin)

export const EYE_INK = { rim: '#0c4450', outer: '#189089', iris: '#4fdcc0', heart: '#d6ffee' }
const slitInk = paint('#160a1c', { contrast: 0.2 })
const [eyeRim, eyeOuter, eyeIris, eyeHeart] = Object.values(EYE_INK).map((color) => paint(color, { glow: true, contrast: 0.5 })) as [Material, Material, Material, Material]
const eyeSkins = new WeakSet<Material>()
// Middle of each eye, in the space of the sculpture
export const eyesIn = (k: Rig) => k.prims.filter(({ material }) => eyeSkins.has(material)).map(({ matrix: m, shape }): V3 => {
  const front = shape.kind === 'ball' ? shape.r[2] : 0
  return [m[3]! + m[2]! * front, m[7]! + m[6]! * front, m[11]! + m[10]! * front]
})

function eyeball(k: Rig, place: V3, way: V3, r: number, s: Stance) {
  const inner = place[0] > 0 ? -1 : 1
  const lid = lidOf(s.heat)
  // Worry lifts the inner end, anger lets it down
  const slant = (s.worry - 0.45) * inner
  const surface = paint(EYE_INK.iris, { glow: true, contrast: 0.5 }, ([x, y, z]) => {
    if (z < 0) return lid
    const upper = mix(-0.5, 0.86, s.open) - x * x * 0.3 + slant * x * 0.8
    const lower = mix(-0.42, -0.94, s.open) + x * x * 0.26
    if (y > upper || y < lower) return lid
    const [far, turn] = [Math.hypot(x, y), Math.atan2(y, x)]
    const ray = Math.sin(turn * 11) * 0.05 + Math.sin(turn * 23 + 1) * 0.035
    if (s.pupils && Math.hypot(x / 0.36, y / 0.3) < 1) return slitInk
    return far > 0.9 ? eyeRim : far + ray > 0.66 ? eyeOuter : far + ray < 0.34 ? eyeHeart : eyeIris
  })
  eyeSkins.add(surface)
  const turn: V3 = [(-Math.asin(way[1]) * 360) / TAU * 0.6, (Math.atan2(way[0], way[2]) * 360) / TAU, 0]
  k.at({ pos: place, rot: turn }, () => {
    k.ball([0, 0, 0], [r, r * 0.96, r * 0.8], surface)
    k.ring([0, 0, r * 0.08], r * 0.98, r * 0.16, lid, [90, 0, 0])
    const brow = r * mix(0.42, 0.86, s.open)
    k.soft(0.08, () => k.tube([-1.1, -0.4, 0.4, 1.1].map((x): V3 => [x * r, brow + slant * x * r * 0.62 - x * x * r * 0.12, r * (0.56 - x * x * 0.2)]), r * 0.24, r * 0.24, lid))
  })
}

const euler = (d: V3): V3 => [(Math.atan2(d[2], d[1]) * 360) / TAU, 0, (Math.asin(-d[0]) * 360) / TAU]

// Hollow spines. Folded back while it is shut, straight out when it is full
interface Pipe { d: V3; long: number; thick: number; back: number }
const PIPES: Pipe[] = ([
  [22, 64, 1.05], [-24, 60, 0.95], [54, 52, 0.85], [-56, 50, 1.05], [-2, 82, 1.25], [84, 42, 1], [-86, 40, 0.92], [66, 14, 0.66], [-70, 12, 0.7],
  [94, 14, 1.05], [-96, 12, 1], [84, -14, 0.8], [-86, -18, 0.8], [118, 34, 1.2], [-120, 36, 1.1], [150, 58, 1.3], [-150, 60, 1.2], [104, 66, 1.05], [-106, 66, 1.1],
  [58, -38, 0.6], [-62, -40, 0.6], [128, 4, 1], [-130, 4, 1], [180, 48, 1.35], [-34, 78, 0.8], [40, 80, 0.86],
] as const).map(([azimuth, elevation, long], i) => ({ d: facing(azimuth, elevation), long, thick: 0.105 + (i % 3) * 0.022, back: (i % 4) * 0.12 }))
const HAT_AT = facing(62, 60)

const pipeOf = ({ heat, bare }: Stance) => (bare && !heat ? BARE_PIPE : PIPE[heat])
function pipes(k: Rig, body: Bulb, s: Stance) {
  const [glass, end] = pipeOf(s)
  PIPES.forEach(({ d, long, thick, back }, i) => {
    if ((s.hat || s.stump) && dot(d, HAT_AT) > 0.9) return
    const straight = outOf(body, d)
    const folded = unit([straight[0] * 0.9, straight[1] * 0.5 + 0.42 + back, straight[2] - 1.5])
    const up = Math.min(1, 0.22 + s.full * 0.95 + s.rear * 0.25 + s.hurt * 0.3 + s.flare * 0.4)
    const hang = unit([straight[0], straight[1] * 0.3 - 0.5, straight[2] * 0.4])
    const way = blendWay(blendWay(folded, straight, up), hang, s.limp * 0.62)
    const size = long * (1 - s.rest * 0.4)
    const root = at(body, d, 0.93)
    const tip = add(root, scale(way, size + 0.16 + wave(s, 0.02, i * 0.13)))
    k.limb(root, tip, thick * 1.35, thick, glass)
    k.ring(tip, thick * 0.95, thick * 0.45, s.heat || s.flare ? end : glass, euler(way))
    k.ball(tip, thick * 0.7, s.flare > 0.4 || s.heat > 1 ? core : end)
    if (s.flare) k.limb(add(tip, scale(way, 0.1)), add(tip, scale(way, 0.18 + s.flare * (0.34 + ((i * 7) % 5) * 0.06))), thick * 1.25, 0.02, i % 2 ? maw : throat)
  })
}

// Short ones all over its front, flat until it is stretched
const THORNS = count(64).map((i): V3 => {
  const y = 1 - (2 * (i + 0.5)) / 64
  const r = Math.sqrt(1 - y * y)
  return [Math.sin(i * 2.39996) * r, y, Math.cos(i * 2.39996) * r]
}).filter((d) => d[2] > -0.2 && d[1] < 0.72 && d[1] > -0.8)
function thorns(k: Rig, body: Bulb, faces: V3[], s: Stance) {
  const out = Math.max(0, s.full - 0.2) * 0.34 + s.rear * 0.06
  const [glass, end] = pipeOf(s)
  for (const d of THORNS) {
    if (faces.some((face, i) => dot(d, face) > (i ? 0.9 : 0.84))) continue
    const way = outOf(body, d)
    const root = at(body, d, 0.99)
    k.cone(root, add(root, scale(unit(add(way, [0, 0.25, 0])), 0.1 + out)), 0.075 + out * 0.12, s.heat > 1 ? end : glass)
  }
}

const FAN: V2[] = [[0, -0.16], [0.5, -0.46], [0.98, -0.62], [1.1, -0.42], [1.34, -0.34], [1.3, -0.1], [1.48, 0.06], [1.34, 0.26], [1.38, 0.5], [1.12, 0.56], [1.0, 0.78], [0.62, 0.62], [0.3, 0.4], [0, 0.18]]
const FIN_INK: Record<Heat | 4, [near: string, web: string, bone: string, hem: string]> = {
  0: ['#d2552e', '#6a2838', '#a8443a', '#c8684a'], 1: ['#ff9a3a', '#d2492e', '#ff8238', '#ffb45a'], 2: ['#ffe27a', '#ff9a34', '#ffce58', '#ffe9a0'],
  3: ['#ffffff', '#ffd2ea', '#c8e8ff', '#fff6d8'], 4: ['#ffd9a8', '#d98a74', '#f2b48e', '#ffe0b8'],
}
const finOf = (heat: Heat, limp: number) => {
  const inks = FIN_INK[limp ? 4 : heat]
  const [near, web, bone, hem] = inks.map((color) => hot(color, 0.6)) as [Material, Material, Material, Material]
  return paint(inks[1], { glow: true, contrast: 0.6 }, ([x, y]) => {
    const [far, turn] = [Math.hypot(x, y), Math.atan2(y, x + 0.1)]
    if (far < 0.36) return near
    if (Math.abs(((turn * 5.2 + 40) % 1) - 0.5) < 0.13) return bone
    return far > 1.12 + Math.abs(Math.sin(turn * 5.2 * Math.PI)) * 0.12 ? hem : web
  })
}
function fins(k: Rig, body: Bulb, s: Stance) {
  const fin = finOf(s.heat, s.limp)
  const size = mix(1.02, 0.86, s.full)
  k.both((side) => {
    const place = at(body, facing(78, mix(-14, 2, s.full) + s.limp * 14), 0.95)
    const flap = wave(s, 9 + s.full * 7, side > 0 ? 0 : 0.2)
    const lift = mix(-30, 16, s.full) + flap + s.rest * 18 + s.rear * 26 - s.limp * 8 + s.lunge * 12
    k.at({ pos: place, rot: [0, mix(-46, -14, s.full), lift], scale: size }, () => k.plate(FAN, 0.1, fin, { round: 0.05 }))
  })
  // A little tail, far too small for all this
  const root = at(body, facing(150, 0), 0.96)
  const wag = wave(s, 0.16, 0.3)
  const path = curve([root, add(root, [0.7, 0.16, -0.2]), add(root, [1.2, 0.5 + wag, 0])], 3)
  k.soft(0.1, () => k.tube(path, 0.5, 0.26, pipeOf(s)[0]))
  k.at({ pos: path.at(-1)!, rot: [0, 12, 34 + wag * 120 - s.limp * 70], scale: 0.86 }, () => k.plate(FAN, 0.1, fin, { round: 0.05 }))
}

const mouthWay = (s: Stance) => facing(0, mix(-15, -10, s.full))
// Two plates of a beak behind lips like cushions
function mouth(k: Rig, body: Bulb, s: Stance) {
  const d = mouthWay(s)
  const pinched = Math.max(s.full * (1 - s.gape), s.pout)
  const forward = s.pout * 0.7 + s.lunge * 0.2 + pinched * 0.1
  const lip = lipOf(s.heat)
  const w = mix(0.72, 0.36, pinched) + s.gape * 0.4 - s.limp * 0.06
  const h = mix(0.24, 0.14, pinched) + s.gape * 0.62
  const fat = mix(0.12, 0.2, pinched)
  // Corners down, clenched
  const hem = -0.14 * (1 - pinched) + wave(s, 0.012) - s.worry * 0.04
  k.at({ pos: add(at(body, d, 0.99), scale(outOf(body, d), forward)), rot: [8 - s.gape * 4, 0, 0] }, () => {
    if (s.pout > 0.1) k.limb([0, 0, -forward - 0.2], [0, 0, -0.42], 0.62, 0.42, lip)
    k.ball([0, 0, s.gape * 0.06 - 0.08], [w * 0.98, h + 0.06, 0.16 + s.gape * 0.1], s.gape > 0.2 ? maw : throat)
    if (s.gape > 0.2) k.ball([0, -0.04, s.gape * 0.12], [w * 0.62, h * 0.64, 0.12 + s.gape * 0.1], core)
    // A beak of four plates, with the fire behind it
    if (pinched < 0.5) k.both(() => {
      const [up, down] = [0.11 + s.gape * 0.1, 0.09 + s.gape * 0.08]
      k.box([w * 0.31, h - up + 0.05, 0.03 - w * 0.05], [w * 0.29, up, 0.1], 0.05, tooth, [0, 14, -4])
      k.box([w * 0.27, -h + down - 0.05, 0.0 - w * 0.05], [w * 0.25, down, 0.09], 0.05, tooth, [0, 14, 4])
    })
    const lipLine = (way: 1 | -1) => count(13).map((i): V3 => {
      const turn = (i / 12) * Math.PI
      const [across, off] = [-Math.cos(turn), Math.sin(turn)]
      return [across * w, hem * (1 - off) + way * (h + 0.07) * off ** 0.8, off * 0.26 - 0.12]
    })
    k.soft(0.08, () => {
      k.tube(lipLine(1), fat, fat, lip)
      k.tube(lipLine(-1), fat * 0.9, fat * 0.9, lip)
    })
  })
}

// Strings of glass that were never cut
function threads(k: Rig, body: Bulb, s: Stance) {
  const melt = PIPE[s.heat][1]
  const low = body.center[1] - body.radius[1] * 0.86
  if (low < 0.1) return
  for (const [x, z, thick] of [[-1.2, 1.3, 0.16], [0.5, 1.7, 0.12], [1.5, 0.9, 0.18], [-0.3, 1.9, 0.08]] as const) {
    k.limb([x * 0.8, low, z * 0.7], [x, low * 0.4, z], thick * 1.6, thick * 0.5, melt)
    k.limb([x, low * 0.4, z], [x * 1.05, -0.2, z], thick * 0.5, thick * 1.5, melt)
  }
}

export function bulbOf(s: Stance): Bulb {
  const full = s.full + s.breath * 0.035 * (1 - s.full * 0.4)
  const radius: V3 = [
    mix(2.62, 3.34, full) + s.limp * 0.24 + s.gape * 0.04,
    mix(1.72, 2.98, full) - s.limp * 0.42 - s.rest * 0.34 + s.rear * 0.12 - s.lunge * 0.1,
    mix(1.9, 2.72, full),
  ]
  return { center: [0, radius[1] * mix(0.84, 0.98, s.full) - s.rest * 0.12, 0], radius }
}

// Gives back where its breath and its smoke come from
export function fugurnace(k: Rig, s: Stance): Record<'mouth' | 'stack', V3> {
  const body = bulbOf(s)
  const round = mix(0.88, 1.44, s.full) * (1 - s.limp * 0.24)
  const cheeks = [1, -1].map((side): Bulb => ({ center: at(body, facing(side * mix(46, 47, s.full), mix(-24, -15, s.full)), mix(0.76, 0.74, s.full)), radius: [round * 1.05, round * 0.96, round] }))
  const skin: Skin = { body, cheeks, mouth: mouthWay(s), melt: { heat: s.heat, full: s.full, crust: s.crust, t: s.t, strain: s.strain, limp: s.limp, bare: s.bare, ember: s.ember } }
  const lean = s.lunge * 9 - s.rear * 9 - s.hurt * 6 - s.gape * 3 + s.pout * 3
  const list = -2 + wave(s, 0.7 + s.full * 0.8) + s.hurt * 6 + s.limp * 8
  const eyes = [-1, 1].map((side) => facing(side * mix(34, 40, s.full), mix(26, 27, s.full)))
  k.at({ rot: [lean, 0, list] }, () => {
    k.soft(0.2, () => {
      const chin: Bulb = { center: at(body, facing(0, -44), 0.66), radius: [mix(1.6, 1.7, s.full), mix(0.8, 1.2, s.full), 1.1] }
      const brow: Bulb = { center: at(body, facing(0, 48), 0.74), radius: [mix(1.5, 1.6, s.full), mix(0.66, 0.9, s.full), 0.9] }
      for (const part of [body, ...cheeks, chin, brow]) k.ball(part.center, part.radius, glassBall(part, skin))
    })
    const r = mix(0.64, 0.74, s.full) * (1 - s.rest * 0.1)
    for (const d of eyes) eyeball(k, at(body, d, 0.95), outOf(body, d), r, s)
    mouth(k, body, s)
    pipes(k, body, s)
    thorns(k, body, [skin.mouth, ...eyes], s)
    fins(k, body, s)
    if (s.stump) brokenHat(k, at(body, HAT_AT, 0.94), blendWay(outOf(body, HAT_AT), [0.1, 1, 0.1], 0.4), s)
    if (s.hat) kilnHat(k, at(body, HAT_AT, 0.9), blendWay(outOf(body, HAT_AT), [0.1, 1, 0.1], 0.52 - s.limp * 0.3), s)
  })
  if (s.rest < 0.3) threads(k, body, s)
  const turned = rotate([lean, 0, list])
  return { mouth: apply(turned, at(body, skin.mouth, 1.04 + s.pout * 0.2)), stack: apply(turned, add(at(body, HAT_AT), [0, s.hat ? 1.7 : 0.6, 0])) }
}
