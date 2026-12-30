import type { V2, V3 } from '../kit/math.ts'
import { along, around, beats, ownBow, stride } from '../kit/poses.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const rad = (degrees: number) => (degrees * TAU) / 360
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
// Same scatter every time, so nothing jumps between frames
const scatter = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const speckled = ([x, y, z]: V3, fine: number, share: number) => scatter(Math.floor(x * fine) + Math.floor(z * fine) * 7, Math.floor(y * fine) + 3) < share

// Oven light, from banked to blazing
const HEATS = ['#a8431f', '#e8661f', '#ff9430', '#ffc552', '#fff0b4'].map((color) => paint(color, { glow: true }))
const heatAt = (heat: number) => HEATS[Math.min(4, Math.max(0, Math.round(heat * 4)))]!

const CRUST = '#b8692f'
const crustLook = { grain: 0.09, shade: '#5a1f2c', light: '#ffe9b0' }
const toasted = paint('#7d3f24', crustLook)
const crustPale = paint('#c97a38', crustLook)
const crumb = paint('#f6dca4')
const flour = paint('#fff6e6', { shade: '#b08a78' })
const doughGold = paint('#e9b678', { shade: '#7a3a3a', light: '#fff0c8' })
const sesame = paint('#ffe9bd')
const seeded = (color: string, from: number) => paint(color, { gloss: 0.3, shade: '#2c1024', light: '#ffd890' }, (u) => (scatter(Math.floor(u[0] * 4 + from), Math.floor(u[1] * 3) + Math.floor(u[2] * 4) * 5) > 0.93 ? sesame : null))
const [glaze, glazeDark, glazeGold] = [seeded('#7d3a1e', 1), seeded('#5c2818', 4), seeded('#b5682f', 7)]
const nostril = paint('#6a3228')
const steam = paint('#fffaf0', { shade: '#c9b8c8' })
const nail = paint('#c4895a', { gloss: 0.2 })
const wheat = paint('#f0c04c', { gloss: 0.2, shade: '#8a4a2a' })
const wheatDark = paint('#d3942f', { shade: '#7a3a2a' })
const straw = paint('#d9ad5a')

//// One pull of the knife: along, high, slant, half length, half width
type Cut = readonly [along: number, high: number, slant: number, long: number, wide: number]
const inCut = ([along, high, slant, long, wide]: Cut, z: number, y: number) => {
  const [c, s] = [Math.cos(rad(slant)), Math.sin(rad(slant))]
  const [u, v] = [((z - along) * c + (y - high) * s) / long, (y - high) * c - (z - along) * s]
  return Math.abs(u) > 1 ? 9 : Math.abs(v) / wide / (1 - u * u)
}
type Stroke = readonly [from: V2, to: V2]
interface LoafMark { at: V2; size: number; strokes: readonly Stroke[] }
// Every house it has fed left its loaf mark
const STAR: Stroke[] = [[[0, -1], [0, 1]], [[-0.87, -0.5], [0.87, 0.5]], [[-0.87, 0.5], [0.87, -0.5]]]
const FISH: Stroke[] = [[[-1.1, 0], [-0.2, 0.62]], [[-0.2, 0.62], [0.6, 0]], [[0.6, 0], [-0.2, -0.62]], [[-0.2, -0.62], [-1.1, 0]], [[0.6, 0], [1.2, 0.6]], [[0.6, 0], [1.2, -0.6]]]
const LINES_AND_DOT: Stroke[] = [[[-0.8, -0.9], [-0.8, 0.9]], [[0, -0.9], [0, 0.9]], [[0.8, 0], [0.8, 0.02]]]
const inMark = ({ at, size, strokes }: LoafMark, z: number, y: number) => Math.min(...strokes.map(([[au, av], [bu, bv]]) => {
  const [u, v, du, dv] = [(z - at[0]) / size - au, (y - at[1]) / size - av, bu - au, bv - av]
  const share = Math.min(1, Math.max(0, (u * du + v * dv) / (du * du + dv * dv)))
  return (Math.hypot(u - du * share, v - dv * share) * size) / 0.038
}))
interface Plate { at: V3; radius: V3; cuts?: readonly Cut[]; behind?: readonly Cut[]; marks?: readonly LoafMark[]; behindMarks?: readonly LoafMark[]; seeds?: number }
const crust = (heat: number, { radius: [wide, high, deep], cuts = [], behind = [], marks = [], behindMarks = [], seeds = 0 }: Plate, dust = 0.8): Material => {
  const [core, edge] = [heatAt(heat + 0.1), heatAt(heat - 0.2)]
  return paint(CRUST, crustLook, ([x, y, z]) => {
    const rump = z < -0.68
    const near = Math.min(9, ...(rump ? behind : cuts).map((cut) => inCut(cut, rump ? Math.abs(x * wide) : z * deep, y * high)))
    const carved = Math.min(9, ...(rump ? behindMarks : marks).map((mark) => inMark(mark, rump ? -x * wide : z * deep, y * high)))
    if (carved < 1.5) return carved < 0.85 ? core : toasted
    if (near < 0.32) return core
    if (near < 0.8) return edge
    if (near < 1.15) return crumb
    if (near < 1.7) return toasted
    if (seeds && speckled([x, y, z], 12, seeds)) return sesame
    if (y > dust && speckled([x, y, z], 13, (y - dust) * 6 - 0.1)) return flour
    return z > -0.68 && y < -0.3 + Math.sin(x * 6 + z * 9) * 0.08 ? toasted : null
  })
}

const AXIS = 1.45
// Distance from the spine to the skin of a plate
function reachOf({ at: [, y, z], radius: [a, b, c] }: Plate, turn: number, along: number) {
  const left = 1 - ((along - z) / c) ** 2
  if (left <= 0) return 0
  const [s, t, off] = [Math.sin(turn) / a, Math.cos(turn) / b, (AXIS - y) / b]
  const [q, h] = [s * s + t * t, t * off]
  return (-h + Math.sqrt(Math.max(0, h * h - q * (off * off - left)))) / q
}
// Where one plate slides over the next, with the oven behind it
function seam(k: Rig, over: Plate, under: Plate, heat: number, ajar: number) {
  const points = count(17).map((i) => {
    const turn = rad(-128 + i * 16)
    let [low, high] = [under.at[2], over.at[2]]
    for (let n = 0; n < 14; n++) {
      const middle = (low + high) / 2
      if (reachOf(over, turn, middle) < reachOf(under, turn, middle)) low = middle
      else high = middle
    }
    return { turn, z: high, r: reachOf(over, turn, high) }
  })
  const spot = (out: number, back: number) => points.map(({ turn, z, r }): V3 => [Math.sin(turn) * (r + out), AXIS + Math.cos(turn) * (r + out), z + back])
  k.tube(spot(-0.01, -0.07 - ajar), 0.06 + ajar, 0.06 + ajar, heatAt(heat))
  k.tube(spot(0.025, 0.05), 0.095, 0.095, crustPale)
}

// A path walked at any point, 0 to 1
const walkAlong = (path: V3[]) => (t: number): V3 => {
  const f = Math.min(0.9999, t) * (path.length - 1)
  const [a, b] = [path[Math.floor(f)]!, path[Math.floor(f) + 1]!]
  return a.map((v, i) => v + (b[i]! - v) * (f % 1)) as V3
}
// Three strands laid round each other, thinner and thinner
function braid(k: Rig, path: V3[], thick: number, turns: number, strands: readonly Material[]) {
  const [at, steps] = [walkAlong(path), 13]
  strands.forEach((strand, s) => k.tube(count(steps).map((i): V3 => {
    const t = i / (steps - 1)
    const [angle, reach] = [t * turns * TAU + (s * TAU) / strands.length, thick * 0.5 * (1 - t) ** 0.8]
    const [x, y, z] = at(t)
    return [x + Math.sin(angle) * reach, y, z + Math.cos(angle) * reach]
  }), thick * 0.66, thick * 0.16, strand))
}

// Grows out of the origin and bows under its own weight
function earOfWheat(k: Rig, grains: number, bow: number) {
  k.limb([0, 0, 0], [0, 0.42, 0], 0.06, 0.045, straw)
  const next = (i: number) => {
    if (i === grains) return k.ball([0, 0.04, 0], [0.08, 0.15, 0.09], wheat)
    const r = 0.125 - i * 0.007
    k.both((side) => {
      k.ball([0.1, side * 0.035, 0], [r * 0.8, r * 1.3, r], (i + (side === 1 ? 1 : 0)) % 2 ? wheat : wheatDark, [0, 0, -32])
      k.limb([0.15, 0.1, 0], [0.27, 0.34, 0], 0.022, 0.012, straw)
    })
    k.at({ pos: [0, 0.14, 0], rot: [bow, 0, bow * 0.3] }, () => next(i + 1))
  }
  k.at({ pos: [0, 0.42, 0] }, () => next(0))
}

const PLATES: Plate[] = [
  { at: [0, 1.24, -0.66], radius: [0.78, 0.82, 0.54], cuts: [[-0.02, 0.14, 62, 0.42, 0.085]], marks: [{ at: [-0.32, 0.06], size: 0.2, strokes: STAR }], behindMarks: [{ at: [0.28, 0.2], size: 0.24, strokes: FISH }, { at: [-0.4, 0.12], size: 0.2, strokes: STAR }, { at: [0.12, -0.24], size: 0.15, strokes: LINES_AND_DOT }] },
  { at: [0, 1.4, -0.24], radius: [0.88, 0.9, 0.46], cuts: [[-0.12, 0.12, 62, 0.5, 0.09]] },
  { at: [0, 1.52, 0.22], radius: [1.0, 1.02, 0.46], cuts: [[-0.16, 0.12, 62, 0.52, 0.09]], marks: [{ at: [0.12, 0.08], size: 0.21, strokes: FISH }] },
  { at: [0, 1.42, 0.66], radius: [0.7, 0.74, 0.32] },
]
// Skin only: a leaf on every plate, one rib and its veins
const LEAF: Cut[] = [[0, 0.06, 78, 0.56, 0.06], ...[-0.24, 0.02, 0.28].flatMap((high): Cut[] => [[0.15, high + 0.06, 34, 0.17, 0.055], [-0.13, high + 0.1, 128, 0.17, 0.055]])]
const RYE_PLATES = PLATES.map((plate, i): Plate => ({ at: plate.at, radius: plate.radius, seeds: 0.035, ...(i < 3 && { cuts: LEAF, behind: LEAF.map(([along, ...rest]): Cut => [along + 0.34, ...rest]) }) }))
// Broken off for somebody who looked tired
const missing = paint('#f3cf8c', { grain: 0.2, shade: '#a8643c' })
function crustOf(k: Rig, heat: number, ajar: number, shared: boolean) {
  const plates = k.skin ? RYE_PLATES : PLATES
  plates.forEach((plate, i) => {
    k.ball(plate.at, plate.radius, crust(heat, plate))
    if (i) seam(k, plate, plates[i - 1]!, heat, ajar)
  })
  if (shared) k.at({ pos: [0.52, 2.2, 0.3], rot: [0, 0, -34] }, () => {
    k.ball([0, 0, 0], [0.34, 0.16, 0.32], missing)
    for (const [x, z] of [[0.1, 0.1], [-0.12, 0.02], [0.04, -0.14]] as const) k.ball([x, 0.13, z], [0.05, 0.04, 0.05], crumb)
  })
}

const VENTS: V3[] = [[0.5, 2.3, -0.14], [-0.34, 2.44, 0.04], [0.16, 2.2, -0.46]]
function steamFrom(k: Rig, p: Pose, strength: number) {
  if (strength <= 0) return
  VENTS.forEach(([x, y, z], i) => {
    const rise = (p.t + i / 3) % 1
    const thick = Math.sin(rise * Math.PI) * (0.045 + strength * 0.03)
    if (thick < 0.03) return
    const long = 0.36 + strength * 0.26
    k.tube(count(6).map((n): V3 => [x + Math.sin(n * 1.5 + i * 2 - rise * 4) * 0.075, y + rise * 0.2 + (n / 5) * long, z]), thick, thick * 0.35, steam)
  })
}

function columnLeg(k: Rig, heat: number, [x, z]: V2, lift: number, low: number, ahead: number) {
  const reach = low > 0.3 ? ahead : 0
  const out = low > 0.3 ? 0.12 : 0
  if (low < 0.3) k.limb([x, 0.9 - low, z], [x + 0.04, 0.26 + lift, z + 0.04 + lift * 0.4], 0.33, 0.27, doughGold)
  else k.limb([x, 0.5, z], [x + 0.06 + out, 0.24, z + reach - 0.1], 0.33, 0.25, doughGold)
  k.ball([x + 0.1 + out * 0.5, 0.86 - low * 0.8, z + reach * 0.2], [0.31, 0.27, 0.36], crust(heat, { at: [0, 0, 0], radius: [1, 1, 1] }, 1))
  k.at({ pos: [x + 0.04 + out, 0.17 + lift, z + 0.08 + reach + lift * 0.5], rot: [lift * -50, 0, 0] }, () => {
    k.ball([0, 0, 0], [0.33, 0.19, 0.36], flour)
    for (const toe of [-0.17, 0.02, 0.21]) k.ball([toe - 0.01, -0.06, 0.32 - Math.abs(toe) * 0.3], [0.09, 0.08, 0.06], nail)
  })
}

const HORN: V3[] = [[0, -0.02, 0.8], [0, 0.3, 1.08], [0, 0.68, 1.24], [0, 1.06, 1.24], [0, 1.4, 1.08]]
const BROW: Plate = { at: [0, 0.14, 0.26], radius: [0.42, 0.38, 0.5] }
function rhinoHead(k: Rig, p: Pose, heat: number, offers: boolean) {
  k.soft(0.12, () => {
    k.ball([0, 0, 0.22], [0.44, 0.42, 0.42], doughGold)
    k.limb([0, -0.08, 0.34], [0, -0.2, 0.86], 0.38, 0.31, doughGold)
    k.ball([0, -0.26, 0.96], [0.33, 0.24, 0.22], doughGold)
  })
  k.ball(BROW.at, BROW.radius, crust(heat, BROW, 0.86), [18, 0, 0])
  braid(k, HORN, 0.27, 1.5, [glaze, glazeDark, glazeGold])
  k.ball([0, 0.36, 0.5], [0.13, 0.19, 0.13], glaze)
  foldedCloth(k)
  if (k.skin) around(7, (turn, i) => cornflower(k, [Math.sin(rad(turn)) * 0.17, 0.86 + (i % 2) * 0.08, 1.25 + Math.cos(rad(turn)) * 0.17], [-10, turn, 0], i % 2 ? 0.12 : 0.14))
  k.both((side) => {
    const flick = wave(p, 4, side * 0.1) + p.joy * wave(p, 14, side * 0.2)
    k.plate([[-0.08, 0], [-0.15, 0.2], [0, 0.44], [0.15, 0.2], [0.08, 0]], 0.09, doughGold, { pos: [0.27, 0.3, 0.02], rot: [-10 - p.wind * 24, 24, -24 + flick - p.sad * 58 - p.sleep * 34 - p.hurt * 34 - p.wind * 20] })
    k.eye([0.39, -0.02, 0.5], [0.85, 0.1, 0.7], [0.12, 0.13], { style: p.joy ? 'bold' : 'calm', iris: '#7a3a22', look: [0, p.sad * -0.6 + p.eat * -0.3] })
    k.ball([0.14, -0.2, 1.16], [0.055, 0.045, 0.03], nostril)
  })
  const open = p.joy * 0.1 + p.cast * 0.08 + (p.strike === 1 ? 0.08 : 0) + (p.eat === 1 ? 0.03 : 0)
  if (open) {
    k.ball([0, -0.42, 0.9], [0.22, 0.06 + open * 0.8, 0.2], mouthInside)
    k.ball([0, -0.47 - open, 0.84], [0.24, 0.1, 0.24], doughGold)
  }
  const smile = p.sad * -0.07
  k.line([[-0.2, -0.36, 1.08], [0, -0.4, 1.16], [0.28, -0.32, 0.96], [0.37, -0.22 + smile, 0.72]], '#5a2430')
  if (offers) slice(k, [0, 1.12, 1.46])
}
// The calf's, folded into eight and kept
const foldedCloth = (k: Rig) => k.at({ pos: [0.4, 0.4, -0.06], rot: [-14, 20, -30] }, () => {
  k.box([0, 0, 0], [0.07, 0.19, 0.15], 0.04, linen)
  k.box([0.02, 0.06, 0], [0.066, 0.03, 0.155], 0.02, linenBlue)
  k.box([0.02, -0.06, 0], [0.066, 0.03, 0.155], 0.02, linenBlue)
})
const petalBlue = paint('#4f74e0', { shade: '#2a2a80', light: '#c8d8ff' })
const petalHeart = paint('#d9c8ff')
const cornflower = (k: Rig, at: V3, rot: V3, size: number) => k.at({ pos: at, rot, scale: size }, () => {
  around(7, (turn) => k.ball([Math.sin(rad(turn)) * 0.58, Math.cos(rad(turn)) * 0.58, 0.04], [0.32, 0.42, 0.2], petalBlue, [0, 0, -turn]))
  k.ball([0, 0, 0.16], 0.36, petalHeart)
})
const mouthInside = paint('#8a3140')

// A round of its own bread, still hot
const slice = (k: Rig, at: V3) => k.at({ pos: at, rot: [64, 0, 0] }, () => {
  k.ball([0, 0, 0], [0.36, 0.13, 0.34], toasted)
  k.ball([0, 0.05, 0], [0.31, 0.12, 0.29], missing)
  k.ball([0.02, 0.13, 0.02], [0.13, 0.07, 0.12], butter)
})
const butter = paint('#ffe27a', { gloss: 0.5 })

const bowl = paint('#5f8f9a', { gloss: 0.5 }, ([, y]) => (y > 0.1 && y < 0.34 ? bowlBand : null))
const bowlBand = paint('#fff4dc', { gloss: 0.3 })
const broth = paint('#f08a3c', { gloss: 0.6 })
const soup = (k: Rig, p: Pose, at: V3) => k.at({ pos: at }, () => {
  k.ball([0, 0.16, 0], [0.34, 0.2, 0.34], bowl)
  k.ball([0, 0.3, 0], [0.29, 0.06, 0.29], broth)
  if (p.eat < 1) k.ball([0.05, 0.5, 0], 0.07, steam)
})

const breadnought: Creature = ownBow({
  id: 'breadnought', size: 1, head: { at: [-0.3, 1.25, 1.2], r: 0.95 },
  build(k, p) {
    const [swells, offers] = beats(p)
    const [lunges, tosses] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const curled = p.sleep
    // It rises, a little, in its sleep
    const risen = curled * (0.05 + p.breath * 0.06) + p.cast * 0.05 + swells * 0.08 + p.joy * 0.02
    const heat = 0.5 + wave(p, 0.1) + p.wind * 0.5 + p.cast * 0.5 + p.joy * 0.25 + p.special * 0.25 + p.strike * 0.2 - p.sad * 0.5 - p.hurt * 0.25 - curled * 0.2 + Math.max(0, curled * p.breath) * 0.3
    const ajar = 0.012 + wave(p, 0.01) + p.wind * 0.02 + p.cast * 0.035 + swells * 0.03 + Math.max(0, curled * p.breath) * 0.025
    const low = curled * 0.62 + p.rest * 0.52 + p.wind * 0.08
    k.at({ pos: [0, curled * 0.03, lunges * -0.12 + tosses * -0.26 + p.hurt * 0.06 - curled * 0.48 - p.eat * 0.42 - offers * 0.3 - p.sad * 0.1 - p.joy * 0.1], rot: [0, -10 + p.sad * -14, 0] }, () => {
      k.at({ pos: [0, -low, 0], rot: [p.joy * -7, 0, 0] }, () => {
        k.at({ pos: [0, risen, 0], scale: [1 + risen, 1 + risen, 1 + risen * 0.5] }, () => crustOf(k, heat, ajar, offers > 0))
        k.at({ pos: [0, 1.7 - p.sad * 0.12, -0.86 - p.sad * 0.24], rot: [curled * -64 - 6 + p.hurt * 14 + p.wind * 8 - p.strike * 8 - p.sad * 148 + p.joy * 10, curled * 60, -6 + wave(p, 6) + p.walk * wave(p, 9, 0.2) + p.joy * wave(p, 22)] }, () => earOfWheat(k, 6, curled ? -20 : -10))
        k.at({ pos: [curled * 0.56, 1.44 + curled * 0.2 + p.strike * 0.1, 0.84 - curled * 0.1], rot: [0, curled * 66, 0] }, () => k.wear([0, 0, 0], 0.68, [58, 0, 0]))
        steamFrom(k, p, 0.5 + p.cast * 0.9 + p.wind * 0.6 + swells * 0.9 + p.joy * 0.4 - p.sad * 0.5)
      })
      for (const [i, [x, z]] of [[0.5, 0.36], [0.46, -0.74]].entries()) k.both((side) => {
        const scrape = i ? 0 : side === 1 ? p.wind * -0.16 + lunges * 0.24 + tosses * 0.1 : 0
        const lift = i ? 0 : p.joy * 0.42 + tosses * (side === 1 ? 0.12 : 0)
        columnLeg(k, heat, [x!, z! + scrape], lift, low, i ? 0.1 : 0.42)
      })
      const bow = 10 + wave(p, 1.5) + p.wind * 24 + lunges * 20 - tosses * 24 - p.cast * 14 + p.eat * 26 + p.sad * 24 + p.joy * 3 - swells * 12 + offers * 20 + curled * 8 + p.rest * 4 - p.hurt * 6
      const down = low * 0.92 + p.eat * 0.3 + p.sad * 0.2 + offers * 0.16 + p.wind * 0.08 + curled * 0.1 - p.joy * 0.02
      k.at({ pos: [curled * 0.62, 1.36 - down, 0.8 + p.eat * 0.04 - curled * 0.12], rot: [bow, (p.view === 'front' ? 12 : -8) + curled * 66 + p.sad * 10, p.hurt * -8 + curled * 6], scale: 1.14 }, () => rhinoHead(k, p, heat, offers > 0))
      if (p.hurt === 1) for (const [x, y, z, size] of [[0.7, 2.5, 0.4, 0.1], [-0.3, 2.75, 0.2, 0.08], [1.15, 2.1, -0.1, 0.07], [0.3, 2.85, -0.3, 0.06]] as const) k.box([x, y, z], [size, size * 0.6, size * 0.8], 0.03, x > 0.5 ? crumb : toasted, [x * 50, 20, y * 40])
      if (p.eat) soup(k, p, [0.02, 0, 1.74])
    })
  },
})

const DOUGH = '#f2d9aa'
const softLook = { shade: '#a5706e', light: '#fffbe8', contrast: 0.9 }
const rawDough = paint(DOUGH, softLook)
const dustedLeg = paint(DOUGH, softLook, ([x, y, z]) => (Math.abs(y - 0.42 + Math.sin(x * 5) * 0.05) < 0.2 && z < 0.1 ? flour : null))
const pinchTip = paint('#d18f4c', softLook)
const blush = paint('#f0a08a')
const LINEN = '#fbf8ee'
const linenLook = { shade: '#7682b8', contrast: 0.95 }
const linen = paint(LINEN, linenLook)
const linenBlue = paint('#4f7cc4', linenLook)
const linenDome = paint(LINEN, linenLook, ([x, , z]) => (Math.abs(Math.abs(x) - 0.52) < 0.055 || Math.abs(Math.abs(z) - 0.5) < 0.05 ? linenBlue : null))
const linenSide = (hem: (x: number) => number) => paint(LINEN, linenLook, ([x, y]) => {
  const up = y - hem(x)
  return up > 0.07 && up < 0.17 ? linenBlue : null
})

// Four corners that hang lower than the sides. Lifted is 1 when the wind has it
function cloth(k: Rig, p: Pose, center: V3, [rx, ry, rz]: V3, long: number, lifted: number) {
  k.ball(center, [rx, ry, rz], linenDome)
  const folds = 16
  count(folds).forEach((i) => {
    const turn = (i / folds) * TAU
    const corner = Math.abs(Math.sin(turn * 2)) ** 3
    const fall = long * (0.62 + corner * 0.4)
    const wide = 0.3 * rx
    const drop = corner * 0.16
    const hem = (x: number) => -fall - drop * (1 - Math.abs(x) / wide)
    const sway = wave(p, 2.5, i / folds) + p.walk * wave(p, 6, i / folds)
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    k.at({ pos: [center[0] + s * rx * 0.92, center[1] + ry * 0.2, center[2] + c * rz * 0.92], rot: [0, (turn * 360) / TAU, 0] }, () =>
      k.at({ rot: [-(8 + corner * 8 + lifted * 46 + sway), 0, 0] }, () =>
        k.plate([[-wide, 0.12], [wide, 0.12], [wide * 1.16, -fall], [0, -fall - drop], [-wide * 1.16, -fall]], 0.05, linenSide(hem), { round: 0.03 })))
  })
}

// Has not decided on a shape, so ears and horn take turns at being big
const crumbino: Creature = ownBow({
  id: 'crumbino', size: 0.86, gait: 'step', head: { at: [-0.05, 1.12, 0.66], r: 0.88 },
  build(k, p) {
    const [hides, dares] = beats(p)
    const [stretches, splats] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const under = Math.max(p.sleep, hides, p.wind * 0.55)
    const doubt = wave(p, 0.1)
    const low = p.sleep * 0.3 + p.rest * 0.26 + p.sad * 0.12 + hides * 0.34
    const swell = p.cast * 0.14 + p.sleep * p.breath * 0.07 + p.joy * 0.03
    const melt = p.sad * 0.16 + p.sleep * 0.12
    k.at({ pos: [0, p.joy * 0.16 - low, splats * -0.1 - p.eat * 0.4 - p.sleep * 0.1 - hides * 0.14], scale: [1 + swell + melt, 1 + swell - melt * 0.3, 1 + swell + melt] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.74, -0.3], [0.6, 0.52, 0.64], rawDough)
        k.ball([p.hurt * 0.12, 0.8, -0.1], [0.48, 0.42, 0.44], rawDough)
      })
      k.both((side) => {
        const [tuck, out] = [low * 0.6, low * 0.35]
        k.limb([0.32, 0.52, 0.14], [0.35 + out, 0.18 + low - p.joy * 0.05, 0.2 + tuck + side * splats * 0.1], 0.25, 0.23, dustedLeg)
        k.limb([0.32, 0.52, -0.6], [0.38 + out, 0.18 + low - p.joy * 0.05, -0.62 + tuck * 0.4], 0.26, 0.23, dustedLeg)
      })
      const reach = stretches * 0.42 + splats * 0.26 + p.eat * 0.1
      const drop = p.eat * 0.34 + p.sad * 0.16 + stretches * 0.04 + hides * 0.42 + p.sleep * 0.34 + p.wind * 0.12 + p.rest * 0.04
      if (reach > 0.12) k.soft(0.14, () => k.limb([0, 0.95, 0.1], [0, 1.0 - drop, 0.4 + reach], 0.4, 0.34, rawDough))
      k.at({
        pos: [0, 1.06 - drop, 0.42 + reach - under * 0.12], scale: [1 + splats * 0.16, 1 - splats * 0.1, 1 - splats * 0.12],
        rot: [6 + wave(p, 2) + p.eat * 20 + p.sad * 14 - p.joy * 10 + stretches * 6 - dares * 8, (p.view === 'front' ? 10 : -10) - p.hurt * 14, wave(p, 3, 0.2) + 3 + p.hurt * 12],
      }, () => doughFace(k, p, doubt, dares))
      cloth(k, p, [p.hurt * 0.12, 0.94 + under * 0.12, -0.36 + under * 0.3], [0.66 + under * 0.08, 0.44 + under * 0.22, 0.62 + under * 0.34], 0.5 + under * 0.12, p.joy * 0.8 + p.cast * 0.5 + splats * 0.5 + dares * 0.6)
      k.wear([0, 0.98 - drop * 0.2 + under * 0.16, 0.3 + reach * 0.5], 0.47, [58, 0, 0])
      if (under < 0.6) knot(k, [0, 0.7 - drop * 0.25, 0.42 + reach * 0.4], p)
    })
    if (p.eat) clover(k, [0.02, 0, 0.9], p.eat === 1)
  },
})

function doughFace(k: Rig, p: Pose, doubt: number, dares: number) {
  const droop = p.sad * 0.3 + p.sleep * 0.16 + p.hurt * 0.2
  k.soft(0.14, () => {
    k.ball([0, 0.06, 0.1], [0.52, 0.47, 0.46], rawDough)
    k.ball([0, -0.14, 0.42], [0.38, 0.29, 0.32], rawDough)
    k.limb([-0.34, 0.36, 0], [-0.48 - droop * 0.5, 0.62 + doubt - droop, -0.02], 0.15, 0.11 + doubt * 0.3, rawDough)
    k.limb([0.34, 0.36, 0], [0.62, 0.42 - doubt - droop * 0.8 + p.joy * 0.2, 0.06], 0.15, 0.12 - doubt * 0.3, rawDough)
  })
  // Nearly there
  const horn = 1 - doubt * 0.8 + p.joy * 0.4 + p.cast * 0.3 - p.sad * 0.3
  if (dares) {
    k.tube([[0, 0.0, 0.62], [0, 0.42, 0.86], [0, 0.7, 0.92]], 0.23, 0.17, rawDough)
    k.tube([[0, 0.66, 0.92], [0.01, 0.9, 0.9], [0.05, 1.08, 0.76], [0.14, 1.0, 0.56]], 0.17, 0.08, pinchTip)
  }
  else {
    k.tube([[0, 0.0, 0.62], [0, 0.14 * horn, 0.76], [0.02, 0.3 * horn, 0.81]], 0.2, 0.13, rawDough)
    k.cone([0.02, 0.27 * horn, 0.81], [0.07, 0.54 * horn, 0.74], 0.135, pinchTip)
  }
  k.both((side) => {
    k.eye([0.3, 0.1, 0.49], [0.5, 0.08, 1], [0.13, 0.16], { style: p.rest ? 'calm' : 'round', iris: '#8a4a2c', look: [side * (p.wind ? 0.2 : 0), p.sad * -0.6 + dares * 0.5] })
    const worry = dares ? -0.05 : 0.06 + p.sad * 0.04
    if (!p.blink) k.line([[0.2, 0.36 + worry, 0.5], [0.38, 0.34 - worry * 0.6, 0.42]], '#a0623c', [0.3, 0.2, 1])
    k.ball([0.42, -0.09, 0.44], [0.09, 0.055, 0.05], blush, [0, 40, 0])
    k.ball([0.12, -0.13, 0.72], [0.035, 0.03, 0.02], nostril)
  })
  const mouth = p.joy || dares ? 0.09 : p.hurt === 1 || p.strike || p.cast ? 0.06 : 0
  if (mouth) k.ball([0, -0.28, 0.68], [mouth, mouth * 0.8, 0.04], mouthInside)
  else k.line([[-0.08, -0.29, 0.7], [0, -0.26 + p.sad * 0.02, 0.72], [0.08, -0.29, 0.7]], '#7a4038')
  if (k.skin) {
    k.both(() => cornflower(k, [0.17, 0.39, 0.56], [-34, 24, 0], 0.13))
    cornflower(k, [0, 0.48, 0.5], [-44, 0, 0], 0.14)
    ryeLeaf(k)
  }
}
const ryeLeaf = (k: Rig) => k.at({ pos: [0.44, -0.14, 0.34], rot: [0, 54, -24], scale: 0.17 }, () => {
  k.limb([0, -0.9, 0], [0, 0.9, 0], 0.13, 0.08, crumb)
  for (const high of [-0.5, 0, 0.5]) k.both(() => k.limb([0, high, 0], [0.5, high + 0.4, 0], 0.12, 0.08, crumb))
})

const knot = (k: Rig, at: V3, p: Pose) => k.at({ pos: at, rot: [-14, 0, 0] }, () => {
  k.both((side) => {
    k.limb([0.5, 0.16, -0.24], [0.06, -0.02, 0.1], 0.1, 0.09, linen)
    k.plate([[-0.05, 0], [0.05, 0], [0.13, -0.26], [-0.02, -0.32]], 0.05, linenBlue, { pos: [0.05, -0.04, 0.14], rot: [-12, 0, 24 + wave(p, 5, side * 0.15)], round: 0.03 })
  })
  k.ball([0, 0, 0.13], [0.11, 0.09, 0.09], linen)
})

const leafGreen = paint('#7ab648', { grain: 0.06 })
const cloverWhite = paint('#fffbee')
const cloverStem = paint('#5c9440')
const clover = (k: Rig, at: V3, bitten: boolean) => k.at({ pos: at }, () => {
  for (const [x, y, z, lean] of bitten ? [[-0.1, 0.14, 0, 8], [0.12, 0.1, 0.06, -10]] as const : [[-0.14, 0.26, 0, 8], [0.12, 0.3, 0.04, -10], [0, 0.2, 0.1, 0]] as const) {
    k.limb([x * 0.5, 0, z], [x, y, z], 0.03, 0.025, cloverStem)
    around(3, (turn) => k.at({ pos: [x, y, z], rot: [20, turn + 34, lean] }, () => k.ball([0, 0.01, 0.08], [0.075, 0.03, 0.08], leafGreen)))
  }
  if (!bitten) k.ball([0.02, 0.42, 0.02], 0.08, cloverWhite)
})

const furLook = { grain: 0.13, shade: '#4a2440', light: '#ffdca6' }
const FUR = '#a9713f'
const fur = paint(FUR, furLook, ([, y]) => (y < -0.62 ? furPale : null))
const furFace = paint(FUR, furLook)
const furPale = paint('#c99a62', furLook)
const furDark = paint('#6f4430', furLook)
const muzzle = paint('#8a5a3a', furLook)
const turf = paint('#6fa544', { grain: 0.2, shade: '#24443c', light: '#eaf78c' }, (at) => {
  const seed = speckled(at, 9, 0.04)
  return at[1] < -0.55 ? turfDark : seed ? daisy : speckled(at, 13, 0.05) ? turfPale : null
})
const turfDark = paint('#4c7f3a', { grain: 0.2, shade: '#24443c' })
const turfPale = paint('#93c455')
const daisy = paint('#fff8dc')
const menhir = paint('#9aa0a8', { grain: 0.16, shade: '#3c3a5c', light: '#fdf6e0' }, ([, y]) => (y > 0.55 ? lichen : null))
const menhirDark = paint('#747a88', { grain: 0.16, shade: '#34325a' })
const lichen = paint('#c6cbb8', { grain: 0.16 })
const hearth = paint('#ffc558', { glow: true, light: '#fff0b0', shade: '#e07a2c' })
const hearthDeep = paint('#e8893a', { glow: true })
const wood = paint('#7a4a34', { shade: '#34203a' })
const barrowCoat = paint('#3f8f7a', { shade: '#1f3a5a' })
const barrowFace = paint('#ffe2bd')
const inkDot = paint('#2a1c30')
const robin = paint('#7c8ea8', { shade: '#34325a' })
const robinBreast = paint('#f08a4c')
const beak = paint('#f2b843')

const BARROW: V3 = [0, 1.26, -0.42]
const HENGE = [[0.13, 0.1], [0.2, 0.09], [0.12, 0.1], [0.19, 0.1], [0.14, 0.1], [0.21, 0.09]] as const

// Nobody remembers who stood them there. They ring when it breathes in
function henge(k: Rig, p: Pose, float: number, shaken: number) {
  HENGE.forEach(([high, wide], i) => {
    const turn = ((i + 1) / (HENGE.length + 1)) * TAU + 0.45 + float * p.t * TAU
    const bob = float ? 0.2 * float + wave(p, 0.05, i / 7) : 0
    const tip = shaken * (i % 2 ? 16 : -19) + p.sad * 13 * (i % 3 - 1)
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    k.at({ pos: [BARROW[0] + s * 0.42, BARROW[1] + 0.6 + bob, BARROW[2] + c * 0.42], rot: [c * -5, (turn * 360) / TAU, tip + (i % 2 ? 5 : -4)] }, () => {
      if (k.skin && i % 2) birch(k, p, i)
      else k.box([0, high * 0.8, 0], [wide, high, 0.08], 0.05, i % 3 ? menhir : menhirDark)
      if (float) k.ball([0, high * 0.9, 0.08], [0.05, 0.09, 0.04], hearth)
    })
  })
}

const birchBark = paint('#fff6ea', { shade: '#8a7aa0' }, ([, y]) => (((y * 4.4) % 1) < 0.24 ? barkMark : null))
const barkMark = paint('#4a3a50')
const birchGold = paint('#ffc83e', { grain: 0.24, shade: '#c0602c', light: '#fff6a8' })
const birch = (k: Rig, p: Pose, i: number) => {
  const lean = wave(p, 0.02, i * 0.2)
  k.limb([0, 0, 0], [lean, 0.2, 0], 0.045, 0.035, birchBark)
  k.soft(0.04, () => {
    k.ball([lean, 0.29, 0], [0.15, 0.13, 0.14], birchGold)
    k.ball([lean * 1.4 + 0.03, 0.4, 0], [0.09, 0.1, 0.09], birchGold)
  })
}
const mistPale = paint('#e6dff6', { shade: '#a99fd2', light: '#fbf8ff' })
const WISPS = [[70, 0.06, 74], [-20, 0.2, 50], [172, -0.02, 66], [262, 0.16, 58]] as const
// Lies there until noon
const noonMist = (k: Rig, p: Pose) => WISPS.forEach(([from, high, span], w) => {
  const start = from + wave(p, 9, w * 0.27)
  k.tube(count(6).map((i): V3 => {
    const turn = rad(start + (i / 5 - 0.5) * span)
    const reach = Math.sqrt(1 - (high / 0.64) ** 2) + 0.02
    return [BARROW[0] + Math.sin(turn) * 0.68 * reach, BARROW[1] + high + Math.sin(i * 1.3 + w) * 0.025, BARROW[2] + Math.cos(turn) * 0.74 * reach]
  }), 0.085, 0.015, mistPale)
})

// Lit from inside, whether anybody is home or not
function doorway(k: Rig, open: number) {
  k.at({ pos: [0.44, 1.2, 0.06], rot: [0, 44, 0], scale: 0.96 }, () => k.at({ rot: [-14, 0, 0] }, () => {
    k.box([0, 0.16, -0.02], [0.15, 0.25, 0.1], 0.06, open ? hearth : hearthDeep)
    k.both(() => k.box([0.2, 0.14, 0.05], [0.07, 0.3, 0.1], 0.05, menhir, [0, 0, 7]))
    k.box([0.01, 0.46, 0.07], [0.27, 0.075, 0.13], 0.06, menhirDark, [0, 0, -5])
    k.ball([-0.02, 0.56, 0.03], [0.24, 0.07, 0.13], turf)
    k.at({ pos: [-0.16, 0.14, 0.09], rot: [0, open ? -104 : -12, 0] }, () => {
      k.box([0.14, 0, 0], [0.14, 0.23, 0.03], 0.02, wood)
      if (!open) k.ball([0.07, 0.1, 0.03], [0.05, 0.05, 0.03], hearth)
      k.ball([0.24, -0.02, 0.04], 0.03, beak)
    })
    k.box([0, -0.14, 0.14], [0.2, 0.05, 0.1], 0.05, menhirDark)
  }))
}

const acornCap = paint('#8a5a34', { grain: 0.24, shade: '#3a2036' })
// Barrow folk: an acorn cap, a leaf coat and a light
const barrowFolk = (k: Rig, at: V3, turn: number, lifted: number) => k.at({ pos: at, rot: [0, turn, 0], scale: 1.3 }, () => {
  k.ball([0, 0.13, 0], [0.14, 0.15, 0.13], barrowCoat)
  around(5, (angle) => k.at({ rot: [0, angle, 0] }, () => k.cone([0, 0.1, 0.09], [0, -0.03, 0.17], 0.06, barrowCoat)))
  k.ball([0, 0.33, 0.02], [0.13, 0.12, 0.115], barrowFace)
  k.ball([0, 0.4, 0], [0.175, 0.1, 0.165], acornCap)
  k.limb([0, 0.48, 0], [0.03, 0.57, -0.02], 0.026, 0.03, wood)
  k.both(() => k.ball([0.05, 0.32, 0.125], [0.02, 0.03, 0.014], inkDot))
  k.limb([0.1, 0.18, 0.03], [0.2, 0.18 + lifted * 0.2, 0.09], 0.04, 0.035, barrowCoat)
  k.ball([0.22, 0.08 + lifted * 0.3, 0.11], [0.07, 0.08, 0.07], hearth)
  k.cone([0.22, 0.14 + lifted * 0.3, 0.11], [0.22, 0.24 + lifted * 0.3, 0.11], 0.065, wood)
})

function lodger(k: Rig, p: Pose, flap: number) {
  k.at({ pos: [0.19 - flap * 0.2, BARROW[1] + 0.6 + flap * 0.44, BARROW[2] + 0.4 - flap * 0.3], rot: [flap * -20, 20, 0], scale: 1.1 }, () => {
    k.ball([0, 0.1, 0], [0.17, 0.15 + wave(p, 0.012), 0.19], robin)
    k.ball([0, 0.08, 0.08], [0.13, 0.12, 0.13], robinBreast)
    k.ball([0, 0.23, 0.1], [0.115, 0.105, 0.11], robin)
    k.cone([0, 0.21, 0.19], [0, 0.19, 0.28], 0.035, beak)
    k.cone([0, 0.08, -0.14], [0, 0.14, -0.36], 0.07, robin)
    if (flap) k.both(() => k.ball([0.2, 0.24, -0.02], [0.2, 0.04, 0.12], robin, [0, 0, 44]))
    k.both(() => k.ball([0.07, 0.25, 0.185], [0.02, flap ? 0.026 : 0.008, 0.014], inkDot))
  })
}

function capyHead(k: Rig, p: Pose, bliss: number) {
  const chew = p.eat === 1 ? Math.sin(p.t * TAU) * 0.04 : 0
  k.soft(0.12, () => {
    k.box([0, 0.06, 0.02], [0.33, 0.32, 0.36], 0.2, furFace)
    k.box([0, -0.05, 0.42], [0.28, 0.26, 0.24], 0.16, furFace)
    k.box([chew, -0.1, 0.6], [0.25, 0.2, 0.12], 0.12, muzzle)
  })
  k.both((side) => {
    const flick = side === 1 ? Math.max(0, wave(p, 26, 0.1)) : 0
    k.at({ pos: [0.27, 0.36, -0.16], rot: [-10 - p.sad * 20, 0, -26 - flick - p.sad * 26] }, () => {
      k.ball([0, 0.08, 0], [0.12, 0.13, 0.07], furFace)
      k.ball([0.01, 0.08, 0.05], [0.07, 0.08, 0.035], furDark)
    })
    k.ball([0.13, 0.04, 0.71], [0.055, 0.035, 0.03], furDark)
    if (!bliss) sleepyEye(k)
    else k.line([[0.35, 0.16, 0.14], [0.35, 0.21, 0.22], [0.32, 0.17, 0.31]], '#3a2030', [0.86, 0.1, 0.6], 2)
  })
  k.line([[-0.14, -0.2 + p.joy * 0.03, 0.72], [0, -0.17 - p.sad * 0.02, 0.74], [0.14, -0.2 + p.joy * 0.03, 0.72]], '#4a2a34')
  k.line([[0, -0.02, 0.74], [0, -0.17, 0.74]], '#4a2a34')
}

// A lid is always half way down
const sleepyEye = (k: Rig) => {
  k.eye([0.3, 0.17, 0.22], [0.8, 0.1, 0.7], [0.1, 0.11], { style: 'round', iris: '#2c1a24', dark: '#1a1018', white: '#5a3a34' })
  k.line([[0.35, 0.24, 0.12], [0.34, 0.255, 0.22], [0.29, 0.23, 0.31]], '#4a2a30', [0.8, 0.2, 0.7], 2)
}

const supperGrass = (k: Rig, chewed: number) => {
  for (const [x, lean, long] of [[-0.12, -30, 0.44], [0.02, 6, 0.54], [0.14, 34, 0.42], [0.2, 58, 0.34]] as const) {
    k.at({ pos: [x, -0.24, 0.68], rot: [20, 0, lean] }, () => k.cone([0, 0.04, 0], [0, -long * (1.15 - chewed * 0.55), 0.02], 0.055, leafGreen))
  }
}

// Large, and in no hurry. People keep moving in
const capybarrow: Creature = ownBow({
  id: 'capybarrow', size: 1, gait: 'step', head: { at: [-0.3, 1.2, 1.2], r: 0.85 },
  build(k, p) {
    const [opens, sits] = beats(p)
    const [heaves, drops] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const low = p.sleep * 0.32 + p.rest * 0.3 + p.wind * 0.1 + drops * 0.14 + (opens + sits) * 0.28
    const breath = p.sleep ? p.breath * 0.05 : wave(p, 0.02)
    const bliss = p.sleep || p.joy || sits || p.blink && !p.hurt ? 1 : 0
    k.at({ pos: [0, -low, heaves * -0.1 + drops * 0.22], rot: [heaves * -13 + drops * 3, p.view === 'front' ? 0 : -8, 0] }, () => {
      k.soft(0.18, () => {
        k.box([0, 0.86, -0.12], [0.62 + breath, 0.5 + breath, 0.88], 0.42, fur)
        k.ball([0, 0.8, -0.72], [0.6, 0.52, 0.44], fur)
        k.box([0, 1.0, 0.66], [0.42, 0.4, 0.3], 0.26, furFace)
      })
      k.both((side) => {
        const [front, liftF] = stride(p, side * 0.25)
        const [back, liftB] = stride(p, side * -0.25)
        capyLeg(k, [0.38, 0.62], low, front * 0.2 + low * 0.9 + heaves * 0.16, liftF * 0.12 + heaves * 0.34)
        capyLeg(k, [0.42, -0.72], low, back * 0.2 + low * 0.5, liftB * 0.12)
      })
      const nod = p.sad * 0.26 + p.sleep * 0.2 + p.wind * 0.14 + drops * 0.1 + (p.eat ? 0.08 : 0)
      k.at({ pos: [0, 1.24 - nod, 1.0 + drops * 0.06], rot: [2 + wave(p, 1.5, 0.1) + p.sad * 20 + p.sleep * 6 - p.cast * 8 - p.joy * 8 + p.wind * 8 + p.eat * 6, p.view === 'front' ? 8 : 2, 0] }, () => {
        capyHead(k, p, bliss)
        if (p.eat) supperGrass(k, p.eat)
        if (sits) barrowFolk(k, [0.02, 0.36, 0.04], 6, 1)
      })
      barrow(k, p, { float: p.wind * 0.8 + p.cast + heaves * 0.6, shaken: p.hurt === 1 ? 1 : drops * 0.7, opens })
    })
  },
})

function capyLeg(k: Rig, [x, z]: V2, low: number, ahead: number, lift: number) {
  const foot: V3 = [x + low * 0.2, 0.12 + low + lift, z + ahead]
  k.limb([x, 0.56, z], foot, 0.22, 0.15, furFace)
  k.ball([foot[0], foot[1] - 0.02, foot[2] + 0.08], [0.17, 0.11, 0.21], furDark)
}

function barrow(k: Rig, p: Pose, { float, shaken, opens }: { float: number; shaken: number; opens: number }) {
  k.soft(0.14, () => {
    k.ball(BARROW, [0.68, 0.64, 0.74], turf)
    k.ball([BARROW[0], BARROW[1] + 0.44, BARROW[2]], [0.48, 0.24, 0.5], turf)
  })
  around(18, (turn, i) => k.at({ pos: [Math.sin(rad(turn)) * 0.62, BARROW[1] - 0.16, BARROW[2] + Math.cos(rad(turn)) * 0.7], rot: [0, turn, 0] }, () =>
    k.at({ rot: [52 + wave(p, 6, i / 18), 0, 0] }, () => k.cone([0, 0, 0], [0, 0.2 + (i % 3) * 0.05, 0], 0.09, i % 2 ? turfDark : turfPale))))
  if (p.joy) for (const [x, y, z] of [[0.4, 0.36, 0.42], [-0.34, 0.42, 0.44], [0.58, 0.1, 0.1], [0.44, 0.34, -0.44], [-0.56, 0.16, -0.1], [-0.3, 0.4, -0.5], [0.06, 0.4, 0.58]] as const) meadowBloom(k, [x, BARROW[1] + y, BARROW[2] + z])
  henge(k, p, float, shaken)
  doorway(k, opens)
  roundWindow(k)
  const near = p.view === 'front' ? 1 : -1
  k.wear([near * 0.04, BARROW[1] + 0.42, BARROW[2] + near * 0.5], 0.42, [0, near > 0 ? 34 : 214, 0])
  if (k.skin) noonMist(k, p)
  lodger(k, p, shaken || float > 0.4 ? 1 : 0)
  if (opens) barrowFolk(k, [0.78, 1.0, 0.26], 40, 0.4)
}

const roundWindow = (k: Rig) => k.at({ pos: [-0.42, 1.36, -0.92], rot: [0, -138, 0], scale: 1.25 }, () => k.at({ rot: [-22, 0, 0] }, () => {
  k.ball([0, 0, 0.02], [0.15, 0.15, 0.07], hearth)
  k.ring([0, 0, 0.06], 0.17, 0.05, menhirDark, [90, 0, 0])
  k.box([0, 0, 0.09], [0.02, 0.15, 0.015], 0.01, wood)
  k.box([0, 0, 0.09], [0.15, 0.02, 0.015], 0.01, wood)
}))

const petalRose = paint('#ff9fb8')
const meadowBloom = (k: Rig, at: V3) => k.at({ pos: at }, () => {
  around(5, (turn) => k.ball([Math.sin(rad(turn)) * 0.09, Math.cos(rad(turn)) * 0.09, 0.04], [0.07, 0.07, 0.04], petalRose))
  k.ball([0, 0, 0.08], 0.05, beak)
})

const canvasLook = { shade: '#16264c', light: '#c8f0d8', contrast: 1 }
const canvas = paint('#3d8088', canvasLook, ([, y]) => (Math.abs(y - 0.02) < 0.025 ? seamThread : null))
const canvasPlain = paint('#3d8088', canvasLook)
const canvasDark = paint('#2c5f70', canvasLook)
const seamThread = paint('#8fc4b0')
const patched = paint('#c98a4a', { shade: '#5a2c3c', grain: 0.1 })
const oldBrass = paint('#d9993c', { gloss: 0.55, shade: '#5a2440', light: '#fff0b0' }, (at) => (speckled(at, 7, 0.1) && at[1] < 0.2 ? verdigris : null))
const brassRim = paint('#f0bc58', { gloss: 0.7, shade: '#6a3038' })
const brassDark = paint('#a8692e', { gloss: 0.4, shade: '#4a2038' })
const verdigris = paint('#6fb8a0', { gloss: 0.2 })
const lead = paint('#9297ae', { gloss: 0.3, grain: 0.1, shade: '#2c2a50' })
const leadDark = paint('#5a5f7a', { gloss: 0.2, grain: 0.1, shade: '#26244a' })
const strap = paint('#7a4634', { shade: '#34203a' })
const pelt = paint('#7d4c33', { grain: 0.18, shade: '#34182e' })
const peltPale = paint('#d8a878', { grain: 0.08, shade: '#7a4438' })
const claw = paint('#fff0d0', { gloss: 0.3 })
const hose = paint('#c9683a', { shade: '#5a2440' }, ([, y]) => (y > 0.55 ? hoseRib : null))
const hoseRib = paint('#8f4430', { shade: '#4a2038' })
const moss = paint('#7fae4a', { grain: 0.25, shade: '#2c4a3a' })
const bubble = paint('#d6f6ff', { gloss: 1, light: '#ffffff', shade: '#6fb8d8' }, ([x, y]) => (Math.hypot(x + 0.34, y - 0.4) < 0.2 ? bubbleGleam : null))
const bubbleGleam = paint('#ffffff', { glow: true })
const honey = paint('#ffb42e', { gloss: 0.8, light: '#fff0a0' })
const gullet = paint('#5a2438')
const tongue = paint('#f08a8a')
const bearNose = paint('#2c1a28', { gloss: 0.8 })

interface Snooze { fog: number; eye: 'shut' | 'open' | 'glad'; tears: number; fish: number | null }
const pane = { dark: paint('#1d3a52', { gloss: 0.9 }), fog: paint('#c4e6ea', { gloss: 0.9 }), tears: paint('#4fa8d8', { gloss: 0.9 }), iris: paint('#b8702c', { gloss: 0.6 }), white: paint('#fff0d6'), lash: paint('#2c1424'), pelt: paint('#96603c', { gloss: 0.5 }), snout: paint('#e2b687', { gloss: 0.5 }), nose: paint('#2c1a28') }
// Fog comes and goes with the snoring
const windowOf = ({ fog, eye, tears, fish }: Snooze) => paint('#1d3a52', { gloss: 0.9 }, ([x, y]) => {
  const [side, high] = [Math.abs(x), y]
  if (fish !== null) {
    const [u, v] = [(x - Math.sin(fish * TAU) * 0.3) * (Math.cos(fish * TAU) > 0 ? 1 : -1), y - 0.62 - Math.cos(fish * TAU) * 0.04]
    if (Math.hypot(u - 0.18, v - 0.05) < 0.065) return pane.lash
    if (Math.hypot(u / 0.33, v / 0.2) < 1 || (u < -0.22 && u > -0.56 && Math.abs(v) < (-u - 0.14) * 0.66)) return lodgerFish
    if (y > 0.36 + Math.sin(x * 6) * 0.04) return pane.tears
  }
  if (y < -1 + tears * 1.1 + Math.sin(x * 7) * 0.05) return pane.tears
  if (Math.hypot(x, (y + 0.3) * 1.3) < 0.13) return pane.nose
  if (y < -0.56 + fog * 0.5 + Math.cos(x * 5) * 0.08) return pane.fog
  if (Math.hypot(x, (y + 0.44) * 1.25) < 0.42) return pane.snout
  const [ex, ey] = [side - 0.4, high - 0.16]
  if (eye === 'open' && x > 0 && Math.hypot(ex, ey) < 0.22) return Math.hypot(ex, ey) < 0.08 ? pane.lash : Math.hypot(ex, ey) < 0.15 ? pane.iris : pane.white
  if (eye === 'glad' && Math.abs(ey - 0.1 + ex * ex * 5) < 0.075 && Math.abs(ex) < 0.2) return pane.lash
  if ((eye === 'shut' || (eye === 'open' && x <= 0)) && Math.abs(ey + 0.08 - ex * ex * 4) < 0.07 && Math.abs(ex) < 0.2) return pane.lash
  return Math.hypot(x, y * 1.02) < 0.86 ? pane.pelt : null
})

const seaGrass = paint('#4fb87a', { shade: '#1f5a6a', light: '#d8ffc0' })
const lodgerFish = paint('#ff8a2c', { gloss: 0.6, light: '#ffe0a0', shade: '#b0402c' })
const coral = paint('#ff6f7c', { gloss: 0.2, shade: '#8a2a5c', light: '#ffd8c4' })
const coralTip = paint('#ffe3cf')
const shellWhite = paint('#fff8ee', { gloss: 0.3, shade: '#a88ab0' }, ([x, y]) => (Math.abs(((Math.atan2(x, y + 1) * 5 + 4) % 1) - 0.5) < 0.16 ? shellRib : null))
const shellRib = paint('#f0c4c0')
const scallop: V2[] = [[-0.16, -1], [0.16, -1], [0.3, -0.8], [0.94, 0.1], [0.72, 0.62], [0.26, 0.9], [-0.26, 0.9], [-0.72, 0.62], [-0.94, 0.1], [-0.3, -0.8]]

// What grows on somebody who has not moved since autumn
function reefOn(k: Rig) {
  k.both((side) => {
    const [root, fork]: [V3, V3] = [[0.42, 0.36, -0.05], [0.68, 0.54, -0.06]]
    k.limb(root, fork, 0.1, 0.08, coral)
    for (const [x, y, z] of [[0.64, 0.76, 0], [0.88, 0.7 + side * 0.03, -0.1], [0.94, 0.44, 0.04]] as const) {
      k.limb(fork, [x, y, z], 0.075, 0.055, coral)
      k.ball([x, y, z], 0.062, coralTip)
    }
  })
  shell(k, [0.2, 0.5, 0.36], [-46, 20, 16], 0.15)
  shell(k, [-0.34, 0.36, 0.4], [-34, -34, -20], 0.12)
  shell(k, [0.1, 0.4, -0.5], [40, 180, -12], 0.17)
}
const shell = (k: Rig, at: V3, rot: V3, size: number) => k.at({ pos: at, rot, scale: size }, () => k.plate(scallop, 0.5, shellWhite, { round: 0.2 }))
const grassyBoot = (k: Rig, p: Pose, side: number) => count(6).forEach((i) => {
  const [x, z] = [0.2 * Math.cos(i * 1.9), 0.02 + 0.2 * Math.sin(i * 1.9)]
  const sway = wave(p, 0.05, i * 0.17 + side * 0.1)
  k.tube([[x, 0.12, z], [x * 1.3 + sway, 0.3, z * 1.2], [x * 1.4 + sway * 2.4, 0.44 + (i % 3) * 0.06, z * 1.3 - 0.04]], 0.045, 0.012, seaGrass)
})

function divingHelmet(k: Rig, p: Pose, seen: Snooze, open: number, gape: number) {
  k.ball([0, 0.06, 0], [0.62, 0.6, 0.6], oldBrass)
  k.ring([0, -0.42, 0], 0.46, 0.1, brassRim)
  k.both(() => {
    // Somebody bolted these on for him
    k.at({ pos: [0.42, 0.52, 0], rot: [0, 0, -38] }, () => {
      k.ball([0, 0.06, 0], [0.22, 0.24, 0.12], oldBrass)
      k.ball([0, 0.06, 0.08], [0.13, 0.14, 0.07], brassDark)
      k.ring([0, -0.1, 0], 0.13, 0.05, brassRim)
    })
    k.at({ pos: [0.57, 0.04, 0.06], rot: [0, 84, 0] }, () => {
      k.ring([0, 0, 0], 0.19, 0.06, brassRim, [90, 0, 0])
      k.ball([0, 0, 0], [0.18, 0.18, 0.05], pane.dark)
      for (const x of [-0.07, 0.07]) k.box([x, 0, 0.05], [0.018, 0.18, 0.02], 0.01, brassRim)
    })
  })
  if (k.skin) reefOn(k)
  k.limb([0, 0.62, 0], [0, 0.76, 0], 0.09, 0.07, brassDark)
  k.box([0, 0.79, 0], [0.17, 0.035, 0.05], 0.03, brassRim, [0, 30, 0])
  const glass = () => {
    around(8, (turn) => k.ball([Math.sin(rad(turn)) * 0.42, Math.cos(rad(turn)) * 0.42, 0.03], 0.045, brassDark))
    k.ring([0, 0, 0], 0.4, 0.085, brassRim, [90, 0, 0])
  }
  if (!open) {
    k.at({ pos: [0, 0.03, 0.52] }, () => {
      k.ball([0, 0, 0], [0.38, 0.38, 0.1], windowOf(seen))
      glass()
    })
    return
  }
  k.at({ pos: [0, 0.03, 0.5] }, () => {
    k.ring([0, 0, 0], 0.4, 0.075, brassDark, [90, 0, 0])
    k.ball([0, 0, -0.02], [0.38, 0.38, 0.06], pane.lash)
  })
  k.at({ pos: [0.43, 0.03, 0.55], rot: [0, 112, 0] }, () => k.at({ pos: [0.42, 0, 0] }, () => {
    k.ball([0, 0, 0], [0.36, 0.36, 0.04], pane.fog)
    glass()
  }))
  snoutOut(k, p, gape)
}

function snoutOut(k: Rig, p: Pose, gape: number) {
  k.ball([0, 0.08, 0.38], [0.33, 0.3, 0.26], pelt)
  k.soft(0.05, () => {
    k.ball([0, -0.03, 0.66], [0.2, 0.13, 0.22], peltPale)
    k.ball([0, -0.16 - gape * 0.16, 0.6], [0.17, 0.07, 0.18], peltPale)
  })
  if (gape > 0.3) {
    k.ball([0, -0.13 - gape * 0.04, 0.64], [0.145, 0.04 + gape * 0.1, 0.18], gullet)
    k.ball([0, -0.17 - gape * 0.1, 0.7], [0.085, 0.035, 0.14], tongue)
    k.both(() => k.cone([0.1, -0.08, 0.76], [0.1, -0.17, 0.77], 0.03, claw))
  }
  k.ball([0, 0.06, 0.85], [0.085, 0.06, 0.05], bearNose)
  k.both((side) => (side === 1 && p.special === 0.5
    ? k.eye([0.15, 0.17, 0.56], [0.3, 0.1, 1], [0.07, 0.07], { style: 'calm', iris: '#8a5a1e' })
    : k.line([[0.08, 0.17, 0.62], [0.15, 0.14, 0.61], [0.22, 0.17, 0.57]], '#2c1424', [0.2, 0.2, 1], 2)))
}

const bearPaw = (k: Rig, at: V3, rot: V3, size: number, spread: number) => k.at({ pos: at, rot, scale: size }, () => {
  k.ball([0, 0, -0.06], [0.2, 0.17, 0.2], canvasDark)
  around(6, (turn) => k.cone([Math.sin(rad(turn)) * 0.15, Math.cos(rad(turn)) * 0.12, 0.04], [Math.sin(rad(turn)) * 0.2, Math.cos(rad(turn)) * 0.17, 0.16], 0.06, canvasDark))
  k.ball([0, 0, 0.16], [0.19, 0.15, 0.2], pelt)
  for (const x of [-0.12, 0, 0.12]) {
    k.ball([x * (1 + spread * 0.4), 0.02, 0.32], [0.075, 0.08, 0.08], pelt)
    k.cone([x * (1 + spread * 0.5), 0.0, 0.36], [x * (1 + spread * 0.7), -0.05, 0.46 + spread * 0.02], 0.042, claw)
  }
})

const leadBoot = (k: Rig, p: Pose, at: V3, rot: V3) => k.at({ pos: at, rot }, () => {
  k.limb([0, 0.34, -0.06], [0, 0.12, -0.02], 0.2, 0.22, strap)
  k.box([0, 0.02, 0.12], [0.24, 0.15, 0.34], 0.12, lead)
  k.ball([0, 0.06, 0.38], [0.22, 0.17, 0.16], oldBrass)
  k.box([0, -0.13, 0.12], [0.26, 0.06, 0.38], 0.04, leadDark)
  k.box([0, 0.17, 0.08], [0.25, 0.035, 0.05], 0.03, strap)
  k.ball([0.14, 0.15, 0.24], [0.13, 0.06, 0.12], moss)
  k.ball([-0.1, 0.1, -0.1], [0.12, 0.09, 0.1], moss)
  if (k.skin) grassyBoot(k, p, at[0])
})

// Goes up, over, and stops. That is where the snoring comes out
function looseHose(k: Rig, p: Pose, up: number) {
  const sway = wave(p, 0.05, 0.2)
  const end: V3 = [1.12 + sway - p.sleep * 0.3, 1.72 + up * 0.3 + p.sleep * 0.3, -0.28 + p.sleep * 0.5]
  const arch = count(11).map((i): V3 => {
    const share = i / 10
    return [0.1 + (end[0] - 0.1) * share ** 1.2, 1.86 + (end[1] - 1.86) * share + Math.sin(share * Math.PI) * (0.6 - p.sleep * 0.16), -0.5 + (end[2] + 0.5) * share - Math.sin(share * Math.PI) * 0.26]
  })
  k.tube(arch, 0.095, 0.09, hose)
  k.ring(end, 0.09, 0.045, brassRim, [0, 0, 12])
  return end
}

function snore(k: Rig, p: Pose, [x, y, z]: V3) {
  const grown = p.sleep ? 0.6 + p.breath * 0.4 : p.t
  if (p.wind || p.strike || p.hurt === 1 || p.walk) return
  if (p.t < 0.86 || p.sleep) k.ball([x, y - 0.12 - grown * 0.17, z], 0.07 + grown * 0.24, bubble)
  else around(6, (turn) => k.ball([x + Math.sin(rad(turn)) * 0.27, y - 0.3 + Math.cos(rad(turn)) * 0.27, z], 0.035, bubble))
  if (p.cast) for (const [bx, by, bz, size] of [[-0.95, 1.9, 0.3, 0.13], [-0.78, 2.4, 0, 0.08], [0.86, 2.6, 0.2, 0.1], [1.12, 1.0, 0.4, 0.09], [-1.08, 1.2, 0.2, 0.07]] as const) k.ball([bx, by + p.t * 0.1, bz], size, bubble)
}

// Went down in autumn. Still asleep, and it has not made much difference
const hibernaut: Creature = ownBow({
  id: 'hibernaut', size: 1, gait: 'step', head: { at: [-0.1, 1.72, 0.3], r: 0.9 },
  build(k, p) {
    const [stirs, yawns] = beats(p)
    const [raised, struck] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const up = Math.max(p.walk, struck * 0.35)
    const breath = p.sleep ? p.breath * 0.06 : wave(p, 0.035)
    const flat = p.sleep
    const lift = up * 0.3 + p.cast * 0.12 + p.joy * 0.05
    k.at({ pos: [flat * -0.16, lift + flat * 0.14, flat * 0.06 + struck * 0.1], rot: [flat * -36 + struck * 12 - p.wind * 6 - yawns * 6, 0, p.rest * 10 + (p.walk ? wave(p, 4) : 0)] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.64, -0.04], [0.86 + breath, 0.64, 0.76 + breath], canvas)
        k.ball([0, 1.02, -0.06], [0.7, 0.46, 0.58], canvasPlain)
      })
      k.ring([0, 0.46, -0.04], 0.78, 0.085, strap, [4, 0, 0])
      k.box([0.0, 0.42, 0.74 + breath], [0.17, 0.12, 0.05], 0.03, brassRim)
      k.ball([-0.42, 1.16, -0.38], [0.2, 0.12, 0.2], moss)
      if (k.skin) {
        shell(k, [0.56, 1.24, 0.36], [-46, 40, 10], 0.2)
        shell(k, [-0.44, 0.78, 0.66], [-6, -30, -14], 0.16)
        shell(k, [0.24, 0.8, -0.74], [-8, 180, 12], 0.22)
        k.at({ pos: [-0.4, 0.98, -0.6], rot: [-30, 0, 20] }, () => k.tube([[0, 0, 0], [0.04, 0.22, 0], [0.16, 0.36, 0]], 0.08, 0.05, coral))
      }
      k.plate([[-0.14, -0.13], [0.13, -0.15], [0.15, 0.12], [-0.12, 0.14]], 0.06, patched, { pos: [-0.26, 0.86, -0.66], rot: [-16, 200, -8], round: 0.02 })
      k.plate([[-0.14, -0.13], [0.13, -0.15], [0.15, 0.12], [-0.12, 0.14]], 0.06, patched, { pos: [0.46, 0.8, 0.56], rot: [-14, 40, 8], round: 0.02 })
      corselet(k)
      const [stepL, highL] = stride(p, 0)
      const [stepR, highR] = stride(p, 0.5)
      k.both((side) => {
        const [step, high] = side === 1 ? [stepL, highL] : [stepR, highR]
        const seat = 1 - up
        const foot: V3 = [0.32 + seat * 0.2 + p.cast * 0.04, 0.2 * seat + 0.18 * (1 - seat) - lift + high * 0.2, 0.12 + seat * 0.72 + step * 0.3]
        k.limb([0.34, 0.4, 0.06], [foot[0], foot[1] + 0.16, foot[2] - 0.12], 0.3, 0.23, canvasDark)
        leadBoot(k, p, foot, [seat * -44 - high * 20 + p.cast * 30, 8 + seat * 8, 0])
      })
      divingArms(k, p, { raised, struck, stirs, yawns, breath })
      const nod = p.wind || p.strike ? 0 : p.sad ? 1.5 : p.joy || yawns ? -0.7 : 1
      const spun = p.hurt === 1 ? 1 : 0
      k.at({ pos: [0, 1.66 + p.wind * 0.05 + spun * 0.1, 0.02 + nod * 0.04], rot: [nod * 13 + wave(p, 3, 0.1) - p.wind * 8 - struck * 24 - raised * 10 - flat * 8, (p.view === 'front' ? 6 : 0) + spun * 64, 7 - p.wind * 10 + wave(p, 2) - spun * 18 - p.rest * 6] }, () => {
        const fog = p.sleep ? 0.5 + p.breath * 0.4 : 0.5 + Math.cos(p.t * TAU) * 0.5
        divingHelmet(k, p, { fog, eye: p.wind || p.strike || p.rest ? 'open' : p.joy ? 'glad' : 'shut', tears: p.sad, fish: k.skin ? p.t : null }, stirs || yawns || p.eat ? 1 : 0, yawns || (p.eat && p.eat < 1 ? 0.7 : 0))
      })
      k.wear([0, 0.94, 0.5 + breath], 0.5, [-10, 0, 0])
      snore(k, p, looseHose(k, p, p.cast * 0.4 - p.sad * 0.3))
    })
  },
})

function corselet(k: Rig) {
  k.ball([0, 1.2, -0.04], [0.66, 0.24, 0.56], oldBrass)
  k.ring([0, 1.22, -0.04], 0.56, 0.06, brassRim)
  around(10, (turn) => k.ball([Math.sin(rad(turn)) * 0.56, 1.3, -0.04 + Math.cos(rad(turn)) * 0.52], 0.045, brassDark))
  k.at({ pos: [0, 0.96, 0.5], rot: [-10, 0, 0] }, () => {
    k.plate([[-0.22, 0.18], [0.22, 0.18], [0.24, -0.06], [0, -0.26], [-0.24, -0.06]], 0.12, lead, { round: 0.05 })
    k.both(() => k.ball([0.14, 0.1, 0.06], 0.035, brassRim))
    k.ring([0, -0.06, 0.06], 0.075, 0.025, leadDark, [90, 0, 0])
  })
}

interface Reach { raised: number; struck: number; stirs: number; yawns: number; breath: number }
function divingArms(k: Rig, p: Pose, { raised, struck, stirs, yawns, breath }: Reach) {
  k.both((side) => {
    const leading = side === 1 ? 1 : 0
    const shoulder: V3 = [0.62, 1.1, 0]
    const home: V3[] = [[1.0, 0.8, 0.1], side === 1 ? [0.64, 0.66 + breath, 0.72] : [1.08, 0.36, 0.34]]
    const [elbow, hand] = along(home,
      [p.wind * leading, [[1.1, 1.34, 0.0], [1.34, 1.94, 0.12]]],
      [raised * leading, [[1.06, 1.5, 0.24], [0.94, 2.1, 0.62]]],
      [struck * leading, [[0.9, 1.12, 0.66], [0.42, 0.98, 1.36]]],
      [p.cast, [[1.02, 1.1, 0.1], [1.26, 1.3 + wave(p, 0.06, side * 0.2), 0.3]]],
      [p.walk, [[0.7, 1.12, 0.46], [0.52, 1.1 + wave(p, 0.05, side * 0.25), 0.98]]],
      [Math.max(p.joy, yawns), [[1.08, 1.26, 0.06], [1.18, 1.68 - p.joy * 0.06, 0.2]]],
      [p.eat ? 1 : 0, [[0.8, 0.86, 0.4], [0.3, 1.08 + (p.eat === 1 ? 0.14 : 0), 0.92]]],
      [p.sleep, [[0.98, 0.86, -0.1], [1.12, 0.5, 0.1]]],
      [stirs * leading, [[0.92, 0.9, 0.4], [0.72, 1.3, 0.72]]],
      [p.sad, [[0.8, 0.76, 0.2], [0.24, 0.56, 0.66]]],
      [p.hurt === 1 ? 1 : 0, [[1.0, 1.0, 0.16], [1.24, 0.94, 0.4]]],
      [p.rest * leading, [[0.94, 0.86, 0.2], [0.72, 1.2, 0.36]]],
    ) as [V3, V3]
    k.tube([shoulder, elbow, hand], 0.24, 0.18, canvasPlain)
    k.ball(elbow, 0.2, canvasDark)
    const swung = leading * (p.wind + raised + struck)
    bearPaw(k, hand, [swung ? -34 + struck * 50 : p.walk ? 10 : 30 - Math.max(p.joy, yawns, p.cast) * 100, side === 1 && !swung ? -20 : 0, 0], 1 + leading * (raised * 0.2 + struck * 0.4), Math.min(1, swung))
  })
  if (p.eat) honeyJar(k, [0, 1.16 + (p.eat === 1 ? 0.14 : 0), 1.0], p.eat === 1)
}

const honeyJar = (k: Rig, at: V3, tipped: boolean) => k.at({ pos: at, rot: [tipped ? -62 : -12, 0, 0] }, () => {
  k.limb([0, -0.14, 0], [0, 0.1, 0], 0.2, 0.2, honey)
  k.ring([0, 0.2, 0], 0.16, 0.06, claw)
  k.ball([0, 0.2, 0], [0.15, 0.05, 0.15], honey)
  k.limb([0.1, 0.2, 0.13], [0.11, 0.0, 0.2], 0.05, 0.04, honey)
})

const NIGHTFALL = ['#26306f', '#453d96', '#8154ae', '#dd7fa0', '#ffc68c'] as const
const coatLook = { shade: '#0c0a34', light: '#a8c4ff', contrast: 0.95 }
const [midnightCoat, duskCoat, violetCoat, roseCoat, dawnCoat] = NIGHTFALL.map((color, i) => paint(color, i < 2 ? coatLook : { shade: '#3a1f6a', light: '#fff0d0' })) as [Material, Material, Material, Material, Material]
const COAT = [midnightCoat, duskCoat, violetCoat, roseCoat, dawnCoat]
const coatStar = paint('#fff4c4', { glow: true })
const coatStarSmall = paint('#8fb4ff', { glow: true })
const starry = ([x, y, z]: V3, fine: number, share: number) => {
  const chance = scatter(Math.floor(x * fine) + 5, Math.floor(y * fine) * 13 + Math.floor(z * fine) * 7)
  return chance < share * 0.4 ? coatStar : chance < share ? coatStarSmall : null
}
// Night on the back, morning at the paws
const nightfall = (from: number, to: number) => paint(NIGHTFALL[0], coatLook, (at) => {
  const grain = (scatter(Math.floor(at[0] * 9), Math.floor(at[1] * 11) + Math.floor(at[2] * 9)) - 0.5) * 0.09
  const share = from + (to - from) * at[1] + grain
  return COAT[Math.min(4, Math.max(0, Math.floor(share * 5)))]!
})
const backCoat = paint(NIGHTFALL[0], coatLook, (at) => (at[1] < -0.52 ? violetCoat : at[1] < -0.2 ? duskCoat : starry(at, 6, 0.035)))
const muzzleCoat = paint(NIGHTFALL[1], coatLook, ([, y]) => (y < -0.4 ? roseCoat : y < 0.25 ? violetCoat : null))
const faceCoat = paint(NIGHTFALL[0], coatLook)
const earCoat = paint('#1c2158', coatLook, ([, y]) => (y < -0.62 ? violetCoat : null))
const astroBrass = paint('#e8b04a', { gloss: 0.7, shade: '#6a2c4a', light: '#fff4c0' })
const astroDark = paint('#a8702f', { gloss: 0.5, shade: '#4a2040' })
const pupTongue = paint('#ff8f9c', { gloss: 0.3 })
const pupNose = paint('#120e2c', { gloss: 1 })
const starGold = paint('#ffe07a', { glow: true, light: '#ffffff', shade: '#ff9f4a' })
const PLANETS = [paint('#ff8a5c', { gloss: 0.6 }), paint('#7fe0d8', { gloss: 0.6 }), paint('#d8a0ff', { gloss: 0.6 })]
const STREAMERS = [paint('#6f8cf0', { glow: true, light: '#a8c8ff', shade: '#3f4fc0' }), paint('#fff0b8', { glow: true, light: '#ffffff', shade: '#ffc870' }), paint('#a8d8ff', { glow: true, light: '#ffffff', shade: '#5f8fe8' })]

const starOutline = (points: number, inner: number): V2[] => count(points * 2).map((i) => {
  const [turn, reach] = [(i / (points * 2)) * TAU, i % 2 ? inner : 1]
  return [Math.sin(turn) * reach, Math.cos(turn) * reach]
})
const FIVE = starOutline(5, 0.46)
const FOUR = starOutline(4, 0.3)
const starPiece = (k: Rig, at: V3, size: number, rot: V3, material: Material, points = FIVE) =>
  k.at({ pos: at, rot, scale: size }, () => k.plate(points, 0.3, material, { round: 0.06 }))

const HUB: V3 = [0, 1.16, 0]
interface Stance { pitch: number; lift: number; ahead: number; sit: number }
// Same turn the kit gives the trunk, for the hips
const settled = ({ pitch, lift, ahead }: Stance, [x, y, z]: V3): V3 => {
  const [s, c] = [Math.sin(rad(pitch)), Math.cos(rad(pitch))]
  return [x, HUB[1] + lift + y * c - z * s, HUB[2] + ahead + y * s + z * c]
}

function pupLeg(k: Rig, hip: V3, foot: V3, knee: number, thick: number) {
  const joint: V3 = [(hip[0] + foot[0]) / 2 + 0.03, (hip[1] + foot[1]) / 2 + 0.02, (hip[2] + foot[2]) / 2 + knee]
  k.limb(hip, joint, thick, thick * 0.66, nightfall(0.06, 0.5))
  k.limb(joint, foot, thick * 0.68, 0.125, nightfall(0.5, 0.98))
  k.ball([foot[0], foot[1] - 0.03, foot[2] + 0.07], [0.16, 0.11, 0.2], dawnCoat)
}

// Rings of an astrolabe, sized for shoulders. One mark a loop, so it never ends
function astrolabe(k: Rig, p: Pose, { wide, askew, turnBy, pitch }: { wide: number; askew: number; turnBy: number; pitch: number }) {
  k.at({ pos: [0, 0.34, 0.36], rot: [27 + askew * 0.4 - pitch * 0.8, 0, askew - 5], scale: wide }, () => {
    const RADIUS = 0.98
    k.at({ scale: [1, 1.7, 1] }, () => k.ring([0, 0, 0], RADIUS, 0.056, astroBrass))
    k.ring([0, 0, 0], RADIUS - 0.2, 0.035, astroBrass)
    around(4, (turn) => k.at({ rot: [0, turn + 45, 0] }, () => k.box([0, 0, RADIUS - 0.1], [0.03, 0.025, 0.1], 0.01, astroDark)))
    around(20, (turn, i) => k.at({ rot: [0, turn + (p.t * 360) / 10, 0] }, () =>
      k.box([0, 0.085, RADIUS + 0.02], [0.02, i % 2 ? 0.03 : 0.05, 0.05], 0.01, astroDark)))
    around(3, (turn, i) => k.at({ rot: [0, turn + p.t * 120 + turnBy, 0] }, () => {
      k.ball([0, 0.1, RADIUS], i === 0 ? 0.15 : 0.12, PLANETS[i]!)
      if (i === 0) k.ring([0, 0.1, RADIUS], 0.21, 0.025, coatStar, [24, 0, 14])
    }))
  })
}

function cometTail(k: Rig, p: Pose, wag: number, high: number, dim: number) {
  const tip: V3 = [wag * 0.5, 0.3 + high * 0.78, -1.1 - (1 - high) * 0.2]
  if (k.skin && !dim) return rainbowTail(k, p, wag, high, tip)
  STREAMERS.forEach((streamer, i) => {
    const off = (i - 1) * 0.13
    const curl = wave(p, 0.05, i * 0.33)
    k.tube([[off * 0.6, 0.16, -0.76], [wag * 0.14 + off, 0.16 + high * 0.1 + curl, -1.0], [wag * 0.36 + off * 0.9, 0.24 + high * 0.42 - curl, -1.2 - i * 0.03], tip], 0.13, 0.05, dim ? COAT[1 + i]! : streamer)
  })
  if (dim) k.ball(tip, 0.12, coatStarSmall)
  else {
    starPiece(k, tip, 0.33 + wave(p, 0.02, 0.2), [0, 20, wave(p, 12)], starGold)
    k.ball(tip, 0.16, coatStar)
  }
}

const cloudPuff = paint('#ffffff', { shade: '#8fa8dc', light: '#ffffff' })
const RAINBOW = ['#ff6478', '#ff9f4c', '#ffe45e', '#62d68c', '#5b8cff', '#b184f4'].map((color) => paint(color, { glow: true, light: '#ffffff', shade: '#7a6ad0' }))
// Skin only: it ends in a cloud, as they do
function rainbowTail(k: Rig, p: Pose, wag: number, high: number, tip: V3) {
  RAINBOW.forEach((stripe, i) => {
    const off = (i - 2.5) * 0.085
    k.tube([[off, 0.2 - i * 0.02, -0.72], [wag * 0.14 + off, 0.26 + high * 0.2 - i * 0.02, -1.06], [wag * 0.36 + off, 0.28 + high * 0.52 - i * 0.01, -1.16], [tip[0] + off * 0.9, tip[1], tip[2]]], 0.06, 0.055, stripe)
  })
  k.soft(0.06, () => ([[-0.2, -0.02, 0.17], [0.02, 0.08, 0.22], [0.22, -0.02, 0.17]] as const).forEach(([x, y, size], i) => k.ball([tip[0] + x, tip[1] + y + wave(p, 0.015, i * 0.3), tip[2]], size, cloudPuff)))
}
const FLOCK = 3
// A third of the way each loop, so it never jumps
const wanderingClouds = (k: Rig, p: Pose) => k.both((side) => count(FLOCK).forEach((i) => {
  const share = (((p.t + i + (side === 1 ? 0 : 0.5)) / FLOCK) % 1)
  const size = Math.sin(share * Math.PI) ** 0.6
  // A ball without size darkens everything
  if (size < 0.2) return
  const [high, along] = [i % 2 ? 0.06 : 0.22, 0.62 - share * 1.42]
  k.soft(0.05, () => ([[-0.2, 0, 0.16], [0.01, 0.08, 0.22], [0.22, 0, 0.15]] as const).forEach(([z, y, puff]) =>
    k.ball([0.4, high + y, along + z * size], [puff * size * 0.7, puff * size * 0.8, puff * size], cloudPuff)))
}))

interface Mood { grin: number; eyes: 'open' | 'glad' | 'shut'; ears: number; flung: number; catches: boolean }
function pupHead(k: Rig, p: Pose, { grin, eyes, ears, flung, catches }: Mood) {
  k.soft(0.09, () => {
    k.ball([0, 0.08, 0], [0.43, 0.39, 0.4], faceCoat)
    k.box([0, -0.05, 0.4], [0.21, 0.16, 0.26], 0.13, muzzleCoat)
    k.ball([0.13, -0.12, 0.5], [0.14, 0.12, 0.15], muzzleCoat)
    k.ball([-0.13, -0.12, 0.5], [0.14, 0.12, 0.15], muzzleCoat)
  })
  k.limb([0, -0.14, 0.18], [0, -0.17 - grin * 0.16, 0.5], 0.16, 0.12, roseCoat)
  if (grin > 0.2) {
    k.limb([0, -0.14, 0.26], [0, -0.13 - grin * 0.07, 0.54], 0.11, 0.115, gullet)
    if (!catches) k.tube([[0.02, -0.16 - grin * 0.06, 0.46], [0.06, -0.2 - grin * 0.1, 0.62], [0.09, -0.36 - grin * 0.1 + wave(p, 0.02, 0.3), 0.64]], 0.085, 0.08, pupTongue)
  }
  k.ball([0, 0.06, 0.66], [0.1, 0.075, 0.06], pupNose)
  starPiece(k, [0, 0.36, 0.25], 0.13, [-48, 0, 0], coatStar, FOUR)
  k.both((side) => {
    if (eyes === 'open') k.eye([0.21, 0.13, 0.32], [0.42, 0.12, 1], [0.125, 0.15], { style: 'round', iris: '#a85a24', white: '#fff2d6' })
    else {
      const bend = eyes === 'glad' ? 0.07 : -0.05
      k.line([[0.12, 0.12, 0.38], [0.21, 0.12 + bend, 0.36], [0.3, 0.12, 0.3]], '#0c0a34', [0.4, 0.1, 1], 2)
    }
    k.ball([0.18, 0.345, 0.29], [0.06, 0.04, 0.04], dawnCoat)
    const flap = ears + wave(p, 4, side * 0.12)
    k.at({ pos: [0.38, 0.27, -0.06], rot: [flung * -30, 0, 22 + flap] }, () => k.soft(0.05, () => {
      k.ball([0.06, -0.1, 0], [0.12, 0.17, 0.18], earCoat)
      k.ball([0.11, -0.34, 0.03], [0.1, 0.22, 0.19], earCoat)
    }))
  })
  if (catches) starPiece(k, [0, -0.13, 0.7], 0.3, [0, 0, 8], starGold)
  k.wear([0, -0.2, 0.1], 0.37)
}

const FLANK: V3[] = [[0.36, 0.28, -0.02], [0.42, 0.02, -0.2], [0.4, 0.2, -0.46], [0.41, -0.06, -0.68]]
const chart = (k: Rig) => k.both(() => {
  k.line(FLANK, '#8fb0ff', [1, 0.1, 0])
  FLANK.forEach((at, i) => k.ball(at, i % 2 ? 0.05 : 0.07, coatStar))
})

const starBiscuit = paint('#e8b878', { grain: 0.2, shade: '#8a4a3a' })
// It is the night, and it is very pleased to see you
const astrolabrador: Creature = ownBow({
  id: 'astrolabrador', size: 1, gait: 'step', head: { at: [-0.2, 1.62, 1.0], r: 0.95 },
  build(k, p) {
    const [plays, leaps] = beats(p)
    const [springs, lands] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const bows = Math.max(p.wind, plays)
    const lying = Math.max(p.sleep, p.rest)
    const air = springs * 0.34 + leaps * 0.42 + p.joy * 0.2
    const stance: Stance = {
      pitch: bows * 24 - springs * 20 - leaps * 26 + lands * 12 - p.cast * 10 - p.joy * 10 + p.sad * 3,
      lift: air - bows * 0.16 - lying * 0.66 - lands * 0.16 - p.sad * 0.06 + (p.sleep ? p.breath * 0.03 : wave(p, 0.015)),
      ahead: lands * 0.3 + springs * 0.1 - bows * 0.14, sit: 0,
    }
    const hurt = p.hurt === 1 ? 1 : 0
    k.at({ pos: [HUB[0], HUB[1] + stance.lift, HUB[2] + stance.ahead], rot: [stance.pitch, 0, 0] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.02, 0.36], [0.48, 0.54, 0.48], backCoat)
        k.ball([0, 0.08, -0.12], [0.42, 0.42, 0.54], backCoat)
        k.ball([0, 0.06, -0.56], [0.44, 0.44, 0.4], backCoat)
        k.limb([0, 0.24, 0.44], [0, 0.5, 0.66], 0.33, 0.28, faceCoat)
      })
      if (k.skin) wanderingClouds(k, p)
      else chart(k)
      const wag = p.sleep || p.sad ? 0.2 : Math.sin(p.t * TAU * 2) * (p.joy || bows ? 0.9 : 0.6)
      cometTail(k, p, wag, 1 - p.sad * 0.9 - p.sleep * 0.8 - p.rest * 0.3 + bows * 0.1, p.sad)
      astrolabe(k, p, { wide: 1 + p.cast * 0.16 + lands * 0.06 - lying * 0.04, askew: hurt * 24 + p.sad * 8 + wave(p, 2, 0.3), turnBy: p.cast * 60 + p.strike * 50, pitch: stance.pitch })
    })
    const neck = settled(stance, [0, 0.6, 0.78])
    const up = p.cast * 30 + bows * 14 + leaps * 16 + p.joy * 8
    k.at({
      pos: [0, neck[1] - lying * 0.02 - p.sad * 0.2 - p.sleep * 0.42 - p.eat * 0.16, neck[2] + p.sleep * 0.16],
      scale: 1.06, rot: [4 - up + p.sad * 24 + p.eat * 16 + p.sleep * 8 + hurt * -12, (p.view === 'front' ? 8 : 0) + hurt * -14, wave(p, 4, 0.1) + (bows ? 12 : 0) + p.sleep * 10],
    }, () => pupHead(k, p, {
      grin: p.sad || p.sleep || hurt ? 0 : p.eat ? (p.eat === 1 ? 0.3 : 0.9) : p.wind ? 0.5 : p.cast ? 0.7 : 1,
      eyes: p.blink || p.sleep ? 'shut' : p.joy || leaps ? 'glad' : 'open',
      ears: springs * 40 + leaps * 46 + p.joy * 40 + hurt * 50 - p.sad * 6, flung: springs + leaps + lands * 0.5, catches: leaps > 0,
    }))
    k.both((side) => {
      const [front, liftF] = stride(p, side * 0.25)
      const [back, liftB] = stride(p, side * -0.25)
      const fore = settled(stance, [0.29, -0.12, 0.42])
      const hind = settled(stance, [0.3, -0.04, -0.58])
      const reach = Math.max(springs, leaps)
      pupLeg(k, fore, [0.31 + bows * 0.08, 0.13 + liftF * 0.18 + reach * (0.5 + side * 0.1), 0.5 + front * 0.28 + bows * 0.52 + lying * 0.44 + reach * 0.56 + lands * (0.44 + side * 0.12)], -0.06 - bows * 0.16 - lying * 0.12, 0.2)
      pupLeg(k, hind, [0.33 + lying * 0.14, 0.13 + liftB * 0.18 + reach * 0.16, -0.7 + back * 0.28 + lying * 0.42 - reach * 0.4 - lands * 0.2], 0.14 + lying * 0.1, 0.25)
    })
    if (plays) starPiece(k, [-0.62, 2.62, 1.0], 0.22, [0, -20, 14], starGold)
    if (p.eat && p.eat < 1) starPiece(k, [0, 1.12, 1.62], 0.2, [-30, 0, 10], starBiscuit)
  },
})

const reedLook = { gloss: 0.35, shade: '#5a2c44', light: '#fff6c4' }
const reedPale = paint('#ecca74', reedLook)
const reedNode = paint('#b9793a', { gloss: 0.3, shade: '#5a2c3c' })
const holeDark = paint('#43203a')
const holeLit = paint('#fff2a0', { glow: true, light: '#ffffff', shade: '#ffc84a' })
const holeWarm = paint('#ff8a30', { glow: true, light: '#ffb84a', shade: '#e0502c' })
const rush = paint('#6fae48', { grain: 0.12, shade: '#1f4a4a', light: '#eaf79a' })
const rushDark = paint('#437f3f', { grain: 0.1, shade: '#1a3a48' })
const beadEye = paint('#2fbf9c', { gloss: 0.8, shade: '#123a5c', light: '#d8ffd0' }, ([x, y, z]) => {
  if (z < 0) return null
  if (Math.hypot(x - 0.2, y - 0.4) < 0.2) return eyeGleam
  return Math.hypot(x, (y - 0.06) * 0.86) < 0.42 ? eyeWell : y < -0.42 ? beadGlow : null
})
const beadShut = paint('#27a88e', { gloss: 0.8, shade: '#123a5c', light: '#d8ffd0' })
const eyeWell = paint('#0f2f4a', { gloss: 0.6 })
const beadGlow = paint('#9df0b8', { gloss: 0.6, shade: '#2f8f8a' })
const eyeGleam = paint('#f4fff0', { glow: true })
const glassVein = paint('#d8ffb0', { gloss: 0.8 })
const wingGlass = paint('#7fd08a', { gloss: 0.9, shade: '#2f8a86', light: '#f4ffd0' }, ([x, y]) => {
  if (x > 1.08 && x < 1.22 && y > 0.02) return wingMark
  const rib = Math.abs(y - 0.02 - Math.sin(x * 2) * 0.05)
  return rib < 0.022 || Math.abs(((x * 4.2 + y * 2.4) % 1) - 0.5) < 0.07 ? glassVein : null
})
const goldEdge = paint('#f2bc48', { gloss: 0.8, shade: '#8a4a2c', light: '#fff6c0' })
const silkFold = paint('#7c0c2a', { gloss: 0.5, light: '#ff7a5c' })
const edgeOf = (outline: V2[], x: number, y: number) => Math.min(...outline.map(([ax, ay], i) => {
  const [bx, by] = outline[(i + 1) % outline.length]!
  const [dx, dy] = [bx - ax, by - ay]
  const share = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - ax - dx * share, y - ay - dy * share)
}))
// Skin only: red silk, hemmed with gold
const redSilk = paint('#b0122c', { gloss: 0.6, shade: '#4a0c38', light: '#ff6a4c' }, ([x, y]) => {
  if (edgeOf(WING, x, y) < 0.055) return goldEdge
  return Math.abs(((x * 0.9 - y * 5) % 1 + 1) % 1 - 0.5) < 0.1 ? silkFold : null
})
const GOLD_REEDS = [[0.12, 46, 0.15], [0.12, -50, 0.22], [0.3, 52, 0.12], [0.55, 48, 0.2], [0.55, -48, 0.13], [0.74, -54, 0.14]] as const
// Skin only: painted by somebody with one very fine brush
const goldReeds = (k: Rig, path: V3[]) => GOLD_REEDS.forEach(([from, angle, long]) => {
  for (const half of [0, 180]) {
    const stalk = count(5).map((i) => {
      const share = from + (long * i) / 4
      const [at, ahead, behind] = [pathPoint(path, share), pathPoint(path, share + 0.03), pathPoint(path, share - 0.03)]
      const run: V3 = [ahead[0] - behind[0], ahead[1] - behind[1], ahead[2] - behind[2]]
      const near = turned(run)
      const length = Math.hypot(...run)
      const over: V3 = [(run[1] * near[2] - run[2] * near[1]) / length, (run[2] * near[0] - run[0] * near[2]) / length, (run[0] * near[1] - run[1] * near[0]) / length]
      const turn = rad(angle + half + i * 4 * Math.sign(angle))
      return at.map((v, axis) => v + (near[axis]! * Math.cos(turn) + over[axis]! * Math.sin(turn)) * 0.185) as V3
    })
    k.tube(stalk, 0.018, 0.014, goldEdge)
    k.limb(stalk[3]!, stalk[4]!, 0.038, 0.03, goldEdge)
  }
})

const wingMark = paint('#2f7a5c', { gloss: 0.6 })
const noteInk = paint('#fff0a8', { glow: true, light: '#ffffff', shade: '#ffb84a' })

const WING: V2[] = [[0, -0.07], [0.3, -0.19], [0.8, -0.29], [1.2, -0.25], [1.42, -0.04], [1.38, 0.14], [1.1, 0.24], [0.5, 0.16], [0, 0.08]]
const pathPoint = (path: V3[], share: number): V3 => {
  const last = path.length - 1
  const spot = Math.min(last - 0.0001, share * last)
  const [i, t] = [Math.floor(spot), spot % 1]
  const [before, from, to, after] = [path[Math.max(0, i - 1)]!, path[i]!, path[i + 1]!, path[Math.min(last, i + 2)]!]
  return from.map((v, axis) => {
    const [a, c, d] = [before[axis]!, to[axis]!, after[axis]!]
    return v + 0.5 * t * (c - a + t * (2 * a - 5 * v + 4 * c - d + t * (3 * (v - c) + d - a)))
  }) as V3
}

const note = (k: Rig, at: V3, size: number, lean: number) => k.at({ pos: at, rot: [0, 30, lean], scale: size }, () => {
  k.ball([0, 0, 0], [0.15, 0.11, 0.07], noteInk, [0, 0, 20])
  k.limb([0.12, 0.03, 0], [0.12, 0.48, 0], 0.035, 0.035, noteInk)
  k.plate([[0.1, 0.5], [0.34, 0.3], [0.3, 0.16], [0.24, 0.28], [0.1, 0.36]], 0.07, noteInk)
})

const TUNE = [0, 2, 4, 3, 5, 1]
const HOLES = 6
function reedFlute(k: Rig, path: V3[], lit: (hole: number) => boolean) {
  const parts = count(13).map((i) => pathPoint(path, i / 12))
  k.soft(0.02, () => parts.slice(1).forEach((to, i) => k.limb(parts[i]!, to, 0.19 - i * 0.003, 0.187 - i * 0.003, reedPale)))
  for (const share of [0.07, 0.5, 0.95]) k.ball(pathPoint(path, share), 0.215 - share * 0.03, reedNode)
  count(HOLES).forEach((hole) => {
    const share = 0.18 + hole * 0.12 + (hole > 2 ? 0.05 : 0)
    const at = pathPoint(path, share)
    const [ahead, behind] = [pathPoint(path, share + 0.03), pathPoint(path, share - 0.03)]
    const away = turned([ahead[0] - behind[0], ahead[1] - behind[1], ahead[2] - behind[2]])
    const off = (side: number, far: number): V3 => [at[0] + away[0] * side * far, at[1] + away[1] * side * far, at[2] + away[2] * side * far]
    for (const side of [1, -1]) {
      k.ball(off(side, 0.13), lit(hole) ? 0.105 : 0.078, lit(hole) ? holeWarm : holeDark)
      if (lit(hole)) k.ball(off(side, 0.19), 0.06, holeLit)
    }
  })
  if (k.skin) goldReeds(k, path)
  const [end, before] = [pathPoint(path, 1), pathPoint(path, 0.93)]
  const out: V3 = [end[0] - before[0], end[1] - before[1], end[2] - before[2]]
  for (const [side, long] of [[0.5, 3.2], [-0.45, 2.5]] as const) k.cone(end, [end[0] + out[0] * long - out[2] * side * 2, end[1] + out[1] * long + side * 0.12, end[2] + out[2] * long + out[0] * side * 2], 0.11, side > 0 ? rush : rushDark)
}
// Square to the flute, on the side people see
const turned = ([x, y, z]: V3): V3 => {
  const seen: V3 = [0.5, 0.3, 0.8]
  const across = (seen[0] * x + seen[1] * y + seen[2] * z) / (x * x + y * y + z * z || 1)
  const flat: V3 = [seen[0] - across * x, seen[1] - across * y, seen[2] - across * z]
  const size = Math.hypot(...flat) || 1
  return [flat[0] / size, flat[1] / size, flat[2] / size]
}

const HOVER: V3[] = [[0, 1.2, 0.1], [0.1, 1.34, -0.14], [0.2, 1.5, -0.38], [0.31, 1.67, -0.62], [0.42, 1.85, -0.86], [0.53, 2.04, -1.1], [0.64, 2.24, -1.34]]
const SPIRAL: V3[] = [[0, 1.18, 0.0], [0.4, 0.98, -0.4], [0.88, 1.2, -0.42], [1.08, 1.7, -0.1], [0.86, 2.1, 0.36], [0.42, 1.98, 0.86], [0.06, 1.5, 1.14]]

// Hums whatever the reeds were humming. Its body does the rest
const dragonflute: Creature = {
  id: 'dragonflute', size: 0.9, gait: 'drift', life: { nod: 0 }, head: { at: [-0.1, 1.15, 0.62], r: 0.8 },
  build(k, p) {
    const [curls, plays] = beats(p)
    const [darts, hits] = [p.strike > 0 && p.strike < 1 ? 1 : 0, p.strike === 1 ? 1 : 0]
    const down = Math.max(p.sleep, p.rest)
    const hurt = p.hurt === 1 ? 1 : 0
    const path = along(HOVER,
      [p.wind, [[0, 1.2, 0.1], [0.06, 1.42, -0.12], [0.1, 1.7, -0.26], [0.12, 2.0, -0.26], [0.12, 2.26, -0.08], [0.1, 2.4, 0.2], [0.06, 2.4, 0.5]]],
      [darts, [[0, 1.2, 0.1], [0.1, 1.28, -0.16], [0.2, 1.36, -0.42], [0.3, 1.42, -0.7], [0.4, 1.48, -0.98], [0.5, 1.52, -1.26], [0.6, 1.56, -1.54]]],
      [hits, [[0, 1.2, 0.1], [0.08, 1.02, -0.1], [0.24, 0.8, -0.12], [0.38, 0.62, 0.1], [0.42, 0.56, 0.42], [0.36, 0.6, 0.78], [0.24, 0.7, 1.12]]],
      [p.cast, [[0, 1.2, 0.1], [0.05, 1.44, -0.02], [0.1, 1.7, -0.1], [0.14, 1.96, -0.16], [0.18, 2.18, -0.22], [0.22, 2.38, -0.26], [0.26, 2.56, -0.3]]],
      [hurt, [[0, 1.2, 0.1], [0.12, 1.26, -0.14], [0.26, 1.2, -0.4], [0.44, 1.04, -0.62], [0.62, 1.12, -0.82], [0.76, 1.36, -0.98], [0.86, 1.62, -1.1]]],
      [p.sleep, [[0, 1.2, 0.1], [0.14, 1.1, -0.18], [0.34, 1.02, -0.42], [0.62, 0.98, -0.52], [0.9, 0.98, -0.36], [1.04, 1.0, -0.04], [1.0, 1.02, 0.3]]],
      [p.rest, [[0, 1.2, 0.1], [0.1, 1.18, -0.16], [0.2, 1.18, -0.42], [0.32, 1.2, -0.7], [0.44, 1.26, -0.98], [0.56, 1.36, -1.24], [0.68, 1.5, -1.48]]],
      [p.sad, [[0, 1.2, 0.1], [0.12, 1.16, -0.16], [0.26, 1.04, -0.36], [0.38, 0.9, -0.52], [0.48, 0.76, -0.62], [0.56, 0.6, -0.68], [0.62, 0.46, -0.72]]],
      [Math.max(p.joy === 1 ? 0.7 : 0, curls, plays), SPIRAL])
    const lit = (hole: number) => {
      if (p.wind || p.sad || hurt) return false
      if (p.strike) return hole < 6 * p.strike
      if (p.cast === 1 || plays) return true
      return TUNE[Math.floor(p.t * HOLES + 0.01) % HOLES] === hole
    }
    const bob = down ? -0.78 + p.sleep * p.breath * 0.02 : wave(p, 0.06) - p.sad * 0.2 + p.joy * 0.08
    k.at({ pos: [0, bob, hits * 0.12], rot: [0, 0, wave(p, 3, 0.2) * (1 - down)] }, () => {
      reedFlute(k, path, lit)
      k.soft(0.1, () => {
        k.ball([0, 1.2, 0.14], [0.29, 0.28, 0.32], rush)
        k.ball([0, 1.26, -0.02], [0.23, 0.22, 0.2], rush)
      })
      around(6, (turn) => k.at({ pos: [0, 1.18, 0.36], rot: [0, 0, turn] }, () => k.cone([0, 0.12, 0], [0, 0.3, -0.12], 0.09, rushDark)))
      wings(k, p, { down, hurt, spread: darts })
      for (const [z, out] of [[0.34, 0.1], [0.2, 0.16], [0.04, 0.12]] as const) k.both((side) => {
        const kick = wave(p, 0.03, z + side * 0.1)
        k.tube([[0.14, 1.0, z], [0.2 + out, 0.92 - down * 0.02, z + 0.06 + kick], [0.18 + out + down * 0.1, 0.8 - down * 0.02, z + 0.04 + kick]], 0.036, 0.03, rushDark)
      })
      const playing = curls || plays
      k.at({ pos: [0, 1.22, 0.42], rot: [4 + p.sad * 24 + p.sleep * 16 - p.cast * 16 - hurt * 16 + p.eat * 14 - p.joy * 8, (p.view === 'front' ? 6 : 0) + playing * 8, wave(p, 4, 0.15) + hurt * 16 + p.sleep * 8] }, () => fluteFace(k, p, playing))
      if (p.eat) dewFlower(k, [0.0, 0.62, 1.0], p.eat === 1)
    })
    const end = pathPoint(path, 1)
    if (p.cast === 1) for (const [x, y, z, size, lean] of [[-0.34, 2.5, 0, 0.9, -14], [0.86, 2.5, 0, 0.8, 12], [-0.86, 2.14, 0.2, 0.7, 16]] as const) note(k, [x, y, z], size, lean)
    if (plays) for (const [x, y, z, size, lean] of [[-0.8, 2.1, 0.4, 0.9, -14], [1.4, 2.3, 0.2, 0.85, 14], [-0.2, 2.46, 0, 0.8, 8], [0.66, 2.56, 0.1, 0.7, -10]] as const) note(k, [x, y, z], size, lean)
    if (p.sleep) note(k, [end[0] + 0.1, 0.62 + p.breath * 0.14, end[2] + 0.1], 0.6, 10)
  },
}

function wings(k: Rig, p: Pose, { down, hurt, spread }: { down: number; hurt: number; spread: number }) {
  k.both((side) => {
    for (const [z, long, delay, home, sweep] of [[0.2, 0.86, 0, 24, 8], [-0.04, 0.76, 0.5, 0, 38]] as const) {
      const beat = down || p.sad ? 0 : Math.sin((p.t * (p.walk ? 1 : 2) + delay) * TAU) * 24
      const lift = home + beat - down * (home - 6) - p.sad * (40 + sweep * 0.4) + p.wind * 26 + p.joy * 10 + hurt * (side === 1 ? 34 : -34)
      const back = sweep + p.sleep * 44 + spread * 34 + p.rest * 14
      k.at({ pos: [0.14, 1.38, z], rot: [0, back, 0] }, () => k.at({ rot: [0, 0, lift] }, () => k.at({ rot: [-58, 0, 0], scale: long }, () => k.plate(WING, 0.035, k.skin ? redSilk : wingGlass, { round: 0.02 }))))
    }
  })
}

function fluteFace(k: Rig, p: Pose, playing: number) {
  const shut = p.blink || p.sleep || p.joy || playing
  k.ball([0, 0, 0.12], [0.25, 0.24, 0.24], rush)
  k.ball([0, -0.08, 0.26], [0.17, 0.13, 0.13], reedPale)
  k.both((side) => {
    k.ball([0.23, 0.1, 0.18], [0.25, 0.27, 0.24], shut ? beadShut : beadEye, [0, 16, 0])
    if (shut) k.line([[0.16, 0.08, 0.4], [0.27, p.sleep ? 0.03 : 0.14, 0.4], [0.38, 0.08, 0.32]], '#0f2a3c', [0.4, 0.1, 1], 2)
    k.tube([[0.08, 0.2, 0.2], [0.14, 0.42, 0.22], [0.24, 0.5 - p.sad * 0.16, 0.26 + wave(p, 0.03, side * 0.2)]], 0.03, 0.022, reedNode)
    k.ball([0.25, 0.5 - p.sad * 0.16, 0.27 + wave(p, 0.03, side * 0.2)], 0.05, holeLit)
    k.ball([0.15, -0.09, 0.355], [0.05, 0.035, 0.03], blush)
  })
  if (p.wind || p.strike || p.cast || playing) k.ball([0, -0.11, 0.385], [0.05, 0.05, 0.03], holeDark)
  else k.line([[-0.06, -0.09 - p.sad * 0.03, 0.39], [0, -0.12 + p.sad * 0.02, 0.4], [0.06, -0.09 - p.sad * 0.03, 0.39]], '#5a2c30')
  k.wear([0, 0.06, 0.14], [0.36, 0.33, 0.32], [0, 0, 0])
}

const petalBell = paint('#c9a4ff', { shade: '#5f3f9a', light: '#fff0ff' })
const dew = paint('#c8f4ff', { gloss: 1, light: '#ffffff', shade: '#5fb0d8' })
const dewFlower = (k: Rig, at: V3, sipped: boolean) => k.at({ pos: at }, () => {
  k.tube([[0.08, -0.36, -0.08], [0.03, -0.16, 0], [0, 0.1, 0]], 0.04, 0.04, rushDark)
  k.at({ pos: [0.06, -0.26, 0], rot: [0, 0, -50] }, () => k.cone([0, 0, 0], [0, 0.3, 0.04], 0.07, rush))
  around(5, (turn) => k.at({ pos: [0, 0.12, 0], rot: [0, turn, 0] }, () => k.cone([0, 0, 0.02], [0, 0.2, 0.24], 0.12, petalBell)))
  if (!sipped) k.ball([0, 0.24, 0], 0.11, dew)
})

export const SHORES_A: Creature[] = [crumbino, breadnought, capybarrow, hibernaut, astrolabrador, dragonflute]
