import type { V2, V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { arm, count, curl, curve, mix, TAU, tilted, toward } from '../kit.ts'
import { armSkin, brass, COLD, dark, deckA, deckB, inkSkin, iron, kelp, LANTERN, plank, plankDark, rail, rope, seamed, skinLook, skinOf, splinter, suckerOf, tar } from './skins.ts'

// Every number is 0 while it only breathes
export interface Stance {
  // Turns 0 to 1 over one idle loop
  t: number
  breath: number
  // How far the lids are apart, 1 wide awake
  open: number
  rear: number
  lunge: number
  swell: number
  burst: number
  hurt: number
  daze: number
  roar: number
  // Both arms in the ground, pulling the sea in
  dig: number
  // The ship laid down, all arms folded
  rest: number
  // The deck is off
  bare: boolean
  // Lines of cold light under its skin
  lit: number
  // Pupils are drawn in the browser, except on portraits
  pupils: boolean
}
export const AWAKE: Stance = { t: 0, breath: 0, open: 1, rear: 0, lunge: 0, swell: 0, burst: 0, hurt: 0, daze: 0, roar: 0, dig: 0, rest: 0, bare: false, lit: 0, pupils: false }
const wave = (s: Stance, amount: number, delay = 0) => Math.sin((s.t - delay) * TAU) * amount * (1 - s.rest * 0.6)

const maw = paint('#1a1033')

const plankWorn = paint('#896352', { grain: 0.16, light: LANTERN }, seamed(tar, 0.05))
const copper = paint('#3f756f', { grain: 0.18, light: '#d8ffe0' }, ([, y]) => (Math.abs(((y * 3) % 1) - 0.5) > 0.46 ? copperDark : null))
const copperDark = paint('#27504f')
const stripe = paint('#a5433d', { grain: 0.16, light: LANTERN }, seamed(plankDark, 0.18))
const darkRib = paint('#3a2636', { contrast: 0.8 })
const hearth = paint('#ffc75a', { glow: true })
const hearthOut = paint('#4a3a52')
const sail = paint('#b8ad9f', { grain: 0.1, light: '#fff0d8', shade: '#2d2458' }, ([x, y]) => (Math.abs(Math.sin(y * 6.5 + x * 0.6)) < 0.09 ? sailSeam : null))
const sailSeam = paint('#857a86', { shade: '#2d2458' })
const barnacle = paint('#cfc8bd', { light: '#ffffff' }, ([, y]) => (y > 0.75 ? tar : null))

// The ship stands on its stern. Half its width, and how far the keel lies behind the deck
const TIP = 6.5
const beamAt = (y: number) => (y > 2.3 ? 2.35 * (1 - ((y - 2.3) / (TIP - 2.3)) ** 2.3) : 2.35 - 0.42 * ((2.3 - y) / 2) ** 2)
const depthAt = (y: number) => 1.75 * (Math.max(0, beamAt(y)) / 2.35) ** 0.6
const bend = (y: number) => 0.62 * (Math.max(0, y - 3.9) / 2.6) ** 2
const hullAt = (y: number, angle: number, out = 1): V3 => [Math.cos(angle) * beamAt(y) * out, y, bend(y) - Math.sin(angle) * depthAt(y) * out]

const STATIONS = [0.25, 0.95, 1.75, 2.55, 3.35, 4.1, 4.8, 5.4, 5.95, 6.4]
// From the rail round to the keel
const STRAKES: [angle: number, material: Material][] = [[6, stripe], [21, plankWorn], [37, plank], [53, plankDark], [69, copper], [86, copper]]
function hull(k: Rig) {
  k.both(() => {
    for (const [degrees, material] of STRAKES) {
      const line = STATIONS.map((y) => hullAt(y, (degrees / 360) * TAU))
      line.slice(1).forEach((to, i) => k.limb(line[i]!, to, 0.27 * Math.min(1, 0.45 + beamAt(STATIONS[i]!) / 3), 0.27 * Math.min(1, 0.45 + beamAt(STATIONS[i + 1]!) / 3), material))
    }
    const edge = STATIONS.map((y): V3 => hullAt(y, 0, 1.03)).map(([x, y, z]): V3 => [x + 0.06, y, z + 0.16])
    k.tube(edge, 0.15, 0.13, rail)
    // Where hands used to stand
    for (const y of [1.3, 2.1, 2.9, 3.7]) {
      const [x, , z] = hullAt(y, 0.36, 1.1)
      k.ring([x, y, z], 0.17, 0.05, brass, [0, 0, 74])
    }
  })
  // Stem of the bow, and what is left of the bowsprit
  k.tube([hullAt(5.6, TAU / 4, 1.05), [0, 6.35, bend(6.35) - 0.35], [0, 6.75, bend(6.6) + 0.12]], 0.2, 0.17, rail)
  k.limb([0, 6.45, 0.4], [-0.1, 7.6, 1.15], 0.13, 0.08, rail)
}

const PLANKS = 9
const WIDTH = 4.5 / PLANKS
// Where each plank has snapped, below and above the breach
const LOW = [3.05, 2.5, 2.12, 1.86, 1.98, 1.8, 2.2, 2.62, 3.2]
const HIGH = [3.3, 4.1, 4.5, 4.74, 4.6, 4.82, 4.44, 4.0, 3.35]
const topAt = (x: number) => { let y = TIP; while (y > 2.3 && beamAt(y) < Math.abs(x)) y -= 0.02; return y }
function deck(k: Rig) {
  count(PLANKS).forEach((i) => {
    const [left, right] = [(i - PLANKS / 2) * WIDTH + 0.025, (i + 1 - PLANKS / 2) * WIDTH - 0.025]
    const middle = (left + right) / 2
    const material = i % 2 ? deckA : deckB
    const low = LOW[i]!
    k.plate([[left, 0.3], [right, 0.3], [right, low - 0.1], [mix(left, right, 0.72), low - 0.26], [mix(left, right, 0.45), low + 0.2], [left, low - 0.16]], 0.11, material, { pos: [0, 0, 0.02], round: 0.025 })
    k.plate([[mix(left, right, 0.3), low - 0.2], [mix(left, right, 0.62), low - 0.2], [mix(left, right, 0.45), low + 0.24]], 0.08, splinter, { pos: [0, 0, 0.055], round: 0.015 })
    const high = HIGH[i]!
    const [a, b] = [Math.min(topAt(left), topAt(right)), Math.max(topAt(left), topAt(right))]
    const top = Math.min(a, 5.9)
    if (top < high + 0.15) return
    const slope = (Math.atan2(bend(Math.min(b, 5.9)) - bend(high), Math.min(b, 5.9) - high) * 360) / TAU
    k.at({ pos: [0, high, bend(high) + 0.02], rot: [slope, 0, 0] }, () => {
      const end = (top - high) * 1.02
      k.plate([[left, 0.2], [mix(left, right, 0.35), 0.02], [mix(left, right, 0.6), -0.26], [right, 0.12], [right, end], [left, end]], 0.11, material, { round: 0.025 })
      k.plate([[mix(left, right, 0.4), 0.14], [mix(left, right, 0.78), 0.14], [mix(left, right, 0.6), -0.3]], 0.08, splinter, { pos: [0, 0, 0.035], round: 0.015 })
    })
    if (i === 1 || i === 7) k.ball([middle, 1.1, 0.11], 0.05, iron)
  })
  // The hatch its arms come out of
  k.box([0, 1.02, 0.09], [0.98, 0.66, 0.1], 0.04, rail)
  k.box([0, 1.02, 0.16], [0.8, 0.5, 0.07], 0.03, dark)
}

// What is behind it, once one can look in
function inside(k: Rig) {
  const outline: V2[] = [...STATIONS.map((y): V2 => [beamAt(y) * 0.98, y]), ...[...STATIONS].reverse().map((y): V2 => [-beamAt(y) * 0.98, y])]
  k.plate(outline, 0.05, dark, { pos: [0, 0, -0.62] })
}
function ribs(k: Rig) {
  k.both(() => {
    for (const y of [1.5, 2.3, 3.1, 3.9, 4.6, 5.2]) {
      k.tube([hullAt(y, 0.02, 0.92), hullAt(y + 0.05, 0.32, 0.9), hullAt(y + 0.08, 0.7, 0.7)].map(([x, h, z]): V3 => [x, h, Math.max(z, -0.56)]), 0.11, 0.1, y > 4 ? darkRib : plankDark)
    }
  })
  // Stumps of the deck along the rail
  k.both((side) => {
    for (const [i, y] of [0.9, 1.6, 2.35, 3.2, 3.95, 4.7].entries()) {
      const x = beamAt(y)
      const reach = 0.3 + ((i * 7 + (side > 0 ? 2 : 0)) % 4) * 0.1
      k.plate([[x, 0.17], [x - reach, 0.1], [x - reach * 0.7, 0], [x - reach - 0.14, -0.08], [x, -0.17]], 0.09, i % 2 ? deckA : splinter, { pos: [0, y, bend(y) + 0.02], round: 0.02 })
    }
  })
}

export const EYE_INK = { rim: '#7a2a16', outer: '#e0701c', iris: '#ffab28', heart: '#ffe27a' }
const slitInk = paint('#160a1c', { contrast: 0.2 })
const [eyeRim, eyeOuter, eyeIris, eyeHeart] = Object.values(EYE_INK).map((color) => paint(color, { glow: true, contrast: 0.55 })) as [Material, Material, Material, Material]
const lidEdge = paint('#22184c', { light: COLD })
const lid = paint('#5f49ab', skinLook, ([x, y]) => (Math.sin(y * 16 + x * x * 5) > 0.8 ? inkSkin : null))
export interface EyeAt { at: V3; r: number; turn: V3 }

// Open 0 to 1. Anger lowers the lid on the inner side
function eyeball(k: Rig, { at, r, turn }: EyeAt, { open, anger, pupils }: { open: number; anger: number; pupils: boolean }) {
  const inner = at[0] > 0 ? -1 : 1
  const surface = paint(EYE_INK.iris, { glow: true, contrast: 0.55 }, ([x, y, z]) => {
    if (z < 0) return inkSkin
    const upper = mix(-0.62, 0.74, open) - x * x * 0.42 - anger * x * inner * 0.36
    const lower = mix(-0.5, -0.8, open) + x * x * 0.34
    if (y > upper) return y < upper + 0.09 ? lidEdge : lid
    if (y < lower) return y > lower - 0.08 ? lidEdge : lid
    const far = Math.hypot(x, y)
    const ray = Math.sin(Math.atan2(y, x) * 13) * 0.05 + Math.sin(Math.atan2(y, x) * 29 + 1) * 0.035
    if (pupils && Math.abs(y + 0.04 - Math.abs(x) * 0.1) < 0.15 * (1 - (x / 0.62) ** 2) + 0.02 && Math.abs(x) < 0.6) return slitInk
    return far > 0.88 ? eyeRim : far + ray > 0.62 ? eyeOuter : far + ray < 0.3 ? eyeHeart : eyeIris
  })
  eyeSkins.add(surface)
  k.at({ pos: at, rot: turn }, () => k.ball([0, 0, 0], [r, r * 0.92, r * 0.72], surface))
}
const eyeSkins = new WeakSet<Material>()
// Middle of each eye, in the space of the sculpture
export const eyesIn = (k: Rig) => k.prims.filter(({ material }) => eyeSkins.has(material)).map(({ matrix: m, shape }): V3 => {
  const front = shape.kind === 'ball' ? shape.r[2] : 0
  return [m[3]! + m[2]! * front, m[7]! + m[6]! * front, m[11]! + m[10]! * front]
})

export const FIRST_EYE: EyeAt = { at: [-0.12, 3.22, -0.12], r: 1.08, turn: [4, -8, 0] }
export const EYES: EyeAt[] = [{ at: [-0.74, 3.12, 0.72], r: 0.62, turn: [4, -26, 4] }, { at: [0.74, 3.12, 0.72], r: 0.62, turn: [4, 26, -4] }]

// Behind the breach there is mostly eye
function peering(k: Rig, s: Stance, skin: Material) {
  k.soft(0.2, () => {
    k.ball([0, 3.15, -0.62], [1.72, 1.55, 0.6], skin)
    k.ball([0, 4.2, -0.42], [1.2, 0.5, 0.45], skin)
  })
  eyeball(k, FIRST_EYE, { open: s.open * (1 - s.hurt * 0.55), anger: 0.5 + s.lunge * 0.3 + s.roar * 0.3 - s.daze, pupils: s.pupils })
}

const beak = paint('#2b2138', { gloss: 0.5, light: COLD })
const gum = paint('#9a3f63', { light: '#ffd0c0' })
// The whole of it, in the open
function head(k: Rig, s: Stance, skin: Material) {
  const heave = s.breath * 0.05 + s.swell * 0.24
  const gape = s.roar * 0.8 + s.burst + s.lunge * 0.5
  k.soft(0.34, () => {
    k.ball([0, 4.35 + heave * 0.4, -0.02], [1.36 + heave, 1.42 + heave, 0.95], skin)
    k.ball([0, 5.25 + heave * 0.7, 0.05], [0.94 + heave, 0.86 + heave * 0.6, 0.7], skin)
    k.ball([0, 3.1, 0.3], [1.3, 0.86, 0.78], skin)
    k.both(() => {
      k.ball([0.76, 3.2, 0.56], [0.66, 0.64, 0.5], skin)
      // Brows as thick as an arm
      k.limb([0.16, 3.56 - s.roar * 0.06, 1.1], [1.28, 3.92 + s.roar * 0.08 - s.daze * 0.3, 0.72], 0.2, 0.3, skin)
    })
    k.ball([0, 2.2, 0.62], [0.98, 0.6 + gape * 0.1, 0.6], skin)
  })
  for (const eye of EYES) eyeball(k, eye, { open: s.open * (1 - s.hurt * 0.7), anger: 0.9 - s.daze, pupils: s.pupils })
  // Two halves of a hook, and a throat
  k.at({ pos: [0, 2.1, 1.02] }, () => {
    k.ball([0, -0.04, 0], [0.5 + gape * 0.12, 0.36 + gape * 0.26, 0.2], gum)
    k.ball([0, -0.04, 0.1], [0.38 + gape * 0.12, 0.26 + gape * 0.26, 0.14], maw)
    k.soft(0.05, () => k.tube([[0, 0.3 + gape * 0.2, 0.1], [0, 0.2 + gape * 0.2, 0.32], [0, 0.02 + gape * 0.18, 0.42], [0, -0.16 + gape * 0.16, 0.38]], 0.27, 0.05, beak))
    k.soft(0.05, () => k.tube([[0, -0.3 - gape * 0.26, 0.12], [0, -0.24 - gape * 0.26, 0.26], [0, -0.1 - gape * 0.24, 0.32]], 0.19, 0.05, beak))
  })
}

const RAGS: V2[] = [[-1.75, 0.06], [1.75, 0.06], [1.86, -0.5], [1.62, -0.92], [1.36, -0.6], [1.1, -1.12], [0.84, -0.66], [0.52, -0.94], [0.26, -0.52], [0, -0.74], [-0.3, -0.5], [-0.6, -0.86], [-0.84, -0.6], [-1.14, -1.3], [-1.4, -0.74], [-1.66, -1.46], [-1.86, -0.6]]
// A torn sail for a brow
function canvas(k: Rig, s: Stance) {
  const tilt = -7 + wave(s, 1.4) - s.lunge * 5
  k.at({ pos: [0.02, 4.86, 0.62], rot: [0, 0, tilt] }, () => {
    k.limb([-2.3, 0, 0], [2.1, 0.02, 0], 0.11, 0.08, rail)
    k.limb([-1.2, 0.06, 0.04], [-1.2, 0.8, -0.3], 0.035, 0.035, rope)
    k.limb([1.1, 0.06, 0.04], [0.9, 0.9, -0.3], 0.035, 0.035, rope)
    k.plate(RAGS.map(([x, y], i): V2 => [x + (y < -0.3 ? wave(s, 0.05, i * 0.09) : 0), y < 0 ? y * (1 - s.roar * 0.3) + wave(s, 0.04, i * 0.13) : y]), 0.05, sail, { pos: [0, -0.06, 0.05], rot: [-14 - s.roar * 24 - wave(s, 3), 0, 0], round: 0.02 })
    lantern(k, [-2.12, -0.08, 0.02], s, 0.1)
  })
}
function lantern(k: Rig, at: V3, s: Stance, delay: number) {
  const shines = !s.bare && s.rest < 0.5
  k.at({ pos: at, rot: [0, 0, 7 + wave(s, 9, delay) + s.lunge * 16 - s.rear * 18] }, () => {
    k.limb([0, 0, 0], [0, -0.42, 0], 0.03, 0.03, rope)
    k.cone([0, -0.52, 0], [0, -0.3, 0], 0.24, iron)
    k.box([0, -0.76, 0], [0.16, 0.2, 0.16], 0.05, shines ? hearth : hearthOut)
    for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) k.limb([x, -0.54, z], [x, -0.98, z], 0.03, 0.03, iron)
    k.box([0, -1.0, 0], [0.22, 0.05, 0.22], 0.03, iron)
  })
}

// Snapped, and kept as a crest
function mast(k: Rig) {
  k.tube([[0.3, 5.35, 0.2], [0.62, 5.9, 0.95], [0.86, 6.4, 1.5]], 0.17, 0.13, rail)
  k.cone([0.84, 6.36, 1.46], [1.02, 6.72, 1.7], 0.13, splinter)
  k.ring([0.62, 5.92, 0.96], 0.17, 0.05, iron, [50, 0, -24])
}

function growth(k: Rig) {
  for (const [y, angle, size] of [[1.2, 0.5, 0.15], [1.45, 0.75, 0.11], [1.0, 0.9, 0.12], [3.0, 0.6, 0.12], [3.25, 0.85, 0.15], [4.4, 0.5, 0.1]] as const) k.both((side) => {
    const [x, h, z] = hullAt(y + side * 0.2, angle, 1.12)
    k.cone([x, h, z], [x * 1.09, h + 0.03, z - 0.02], size, barnacle)
  })
  for (const [y, long, delay] of [[2.2, 0.9, 0], [3.6, 0.7, 0.3], [4.5, 0.6, 0.6]] as const) k.both((side) => {
    const [x, h, z] = hullAt(y + side * 0.25, 0, 1.08)
    k.plate([[-0.08, 0.06], [0.08, 0.06], [0.1, -long * 0.6], [0.02 + delay * 0.1, -long], [-0.08, -long * 0.7]], 0.05, kelp, { pos: [x, h, z + 0.18], rot: [0, 0, side * 4] })
  })
}

interface Reach { path: V3[]; belly: V3; from: number; to: number; roll?: { turns: number; radius: number; up: V3 }; steps?: number }
function limbs(s: Stance): Reach[] {
  const sway = (amount: number, delay: number) => wave(s, amount, delay)
  const pull = s.dig
  const up = s.roar * 0.7
  return [
    // Two that carry it in front
    {
      from: 0.52, to: 0.12, belly: [0.2, -0.3, 1], roll: { turns: 1.05, radius: 0.34, up: [0, 1, 0] },
      path: [[-0.5, 0.95, 0.1], [-1.1, 0.66, 0.9], toward([-2.0, 0.36, 1.5], [pull, [-1.8, 0.1, 1.7]]), [-3.0 + sway(0.05, 0.1), 0.24, 1.55], [-3.75 + sway(0.08, 0.2), 0.3 + up, 1.3]],
    },
    {
      from: 0.52, to: 0.12, belly: [-0.2, -0.3, 1], roll: { turns: 1.1, radius: 0.36, up: [0, 1, 0] },
      path: [[0.5, 0.95, 0.1], [1.05, 0.6, 1.0], [1.9, 0.34, 1.7], [2.9 + sway(0.05, 0.4), 0.24, 1.7], [3.7 + sway(0.08, 0.5), 0.32 + up, 1.35]],
    },
    // Two wide ones behind them
    {
      from: 0.46, to: 0.1, belly: [0.4, 0.2, 1], roll: { turns: 0.9, radius: 0.3, up: [0, 1, 0] },
      path: [[-1.2, 0.7, -0.5], [-2.4, 0.5, -0.2], [-3.4, 0.66 + up, 0.1], [-4.15, 1.2 + sway(0.09, 0.3) + up, 0.1], [-4.3, 1.9 + sway(0.12, 0.35) + up * 1.4, 0]],
    },
    {
      from: 0.46, to: 0.1, belly: [-0.4, 0.2, 1], roll: { turns: 0.9, radius: 0.32, up: [0, 1, 0] },
      path: [[1.2, 0.7, -0.5], [2.5, 0.44, -0.2], [3.5, 0.52 + up, 0], [4.25, 1.0 + sway(0.09, 0.6) + up, -0.1], [4.5, 1.7 + sway(0.12, 0.65) + up * 1.4, -0.1]],
    },
    // A short one curled up in the middle
    { from: 0.4, to: 0.12, belly: [0, 0, 1], roll: { turns: 1.25, radius: 0.27, up: [0, 1, 0] }, path: [[0, 0.9, 0.2], [0.1, 0.52, 1.0], [0.35, 0.3, 1.7], [0.85 + sway(0.04, 0.8), 0.24, 2.05]] },
    // Two that hold the ship on, like a coat
    {
      from: 0.36, to: 0.13, belly: [1, 0, 0.3], roll: { turns: 0.55, radius: 0.3, up: [1, 0, -0.2] }, steps: 4,
      path: [[-2.2, 1.0, -1.7], [-2.75, 1.9, -1.0], [-2.72, 2.75 + sway(0.03, 0.2), -0.1], [-2.3, 3.2 + sway(0.03, 0.25), 0.36]],
    },
    {
      from: 0.36, to: 0.13, belly: [-1, 0, 0.3], roll: { turns: 0.55, radius: 0.28, up: [-1, 0, -0.2] }, steps: 4,
      path: [[2.2, 0.8, -1.7], [2.8, 1.5, -1.0], [2.8, 2.15 + sway(0.03, 0.7), -0.1], [2.4, 2.56 + sway(0.03, 0.75), 0.36]],
    },
  ]
}
// More of them, once nothing is in the way
function crowd(s: Stance): Reach[] {
  const sway = (amount: number, delay: number) => wave(s, amount, delay)
  const up = s.roar * 0.5 + s.burst * 0.3
  return ([1, -1] as const).flatMap((side): Reach[] => [
    {
      from: 0.34, to: 0.09, belly: [-side * 0.4, 0, 1], roll: { turns: 1, radius: 0.24, up: [side, 0.3, 0] },
      path: [[side * 0.8, 2.0, 0.5], [side * 1.6, 1.62, 1.2], [side * 2.5, 1.7 + sway(0.05, 0.1) + up, 1.4], [side * 3.1, 2.4 + sway(0.09, 0.2 + side * 0.1) + up, 1.2]],
    },
    {
      from: 0.3, to: 0.09, belly: [side * 0.3, 0, 1], roll: { turns: 1.1, radius: 0.22, up: [-side, 0.4, 0] },
      path: [[side * 0.45, 1.75, 0.7], [side * 0.86, 1.1, 1.4], [side * 1.5, 0.84 + up * 0.5, 1.9], [side * 1.76, 1.26 + sway(0.07, 0.5 - side * 0.12) + up * 0.6, 2.0]],
    },
  ])
}
function draw(k: Rig, reaches: Reach[], lit: number) {
  for (const { path, belly, from, to, roll, steps = 5 } of reaches) {
    const line = curve(path, steps)
    arm(k, roll ? curl(line, roll.up, { ...roll, steps: 9 }) : line, { skin: armSkin, sucker: suckerOf(lit), from, to, belly })
  }
}

// Folded over the ship like hands over a blanket
function folded(s: Stance): Reach[] {
  const rise = s.breath * 0.06
  return ([1, -1] as const).flatMap((side): Reach[] => [
    {
      from: 0.5, to: 0.13, belly: [0, -1, 0.2], roll: { turns: 0.9, radius: 0.3, up: [0, 1, 0] },
      path: [[side * 2.7, 0.5, 0.1], [side * 2.3, 1.1 + rise, 1.3], [side * 1.1, 1.36 + rise, 2.0], [-side * 0.3, 1.0 + rise + side * 0.12, 2.2]],
    },
    { from: 0.46, to: 0.1, belly: [-side * 0.3, 0, 1], roll: { turns: 1.2, radius: 0.32, up: [0, 1, 0] }, path: [[side * 1.8, 0.5, 0.4], [side * 2.9, 0.3, 1.0], [side * 3.8, 0.24, 1.1], [side * 4.3, 0.26, 0.9]] },
  ])
}

export function harrowhull(k: Rig, s: Stance) {
  const skin = skinOf(s.lit)
  const lean = 9 + s.lunge * 11 - s.rear * 13 + s.dig * 5 - s.hurt * 7 - s.daze * 4 - s.roar * 7 - s.rest * 58 + wave(s, 0.8, 0.1)
  const list = -5 + wave(s, 1.1) - s.lunge * 5 + s.hurt * 5 + s.daze * 13 + s.rest * 9
  k.at({ pos: [0, s.rear * 0.1 - s.rest * 0.6, s.lunge * 0.3], rot: [lean, 0, list] }, () => {
    k.at({ scale: [1 + s.swell * 0.02, 1 + s.breath * 0.006, 1] }, () => {
      hull(k)
      inside(k)
      growth(k)
      mast(k)
      if (s.bare) ribs(k)
      else {
        deck(k)
        canvas(k, s)
      }
      if (s.bare) head(k, s, skin)
      else peering(k, s, skin)
    })
  })
  if (s.rest > 0.5) return draw(k, folded(s), s.lit)
  tilted(k, [0, 0, 0], [0, 0, list * 0.2], () => {
    draw(k, limbs(s), s.lit)
    if (s.bare) draw(k, crowd(s), s.lit)
  })
}
