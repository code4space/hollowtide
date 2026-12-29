import type { V2, V3 } from '../kit/math.ts'
import { around, beats, ownBow, stride } from '../kit/poses.ts'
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
interface Plate { at: V3; radius: V3; cuts?: readonly Cut[]; behind?: readonly Cut[] }
const crust = (heat: number, { radius: [wide, high, deep], cuts = [], behind = [] }: Plate, dust = 0.8): Material => {
  const [core, edge] = [heatAt(heat + 0.1), heatAt(heat - 0.2)]
  return paint(CRUST, crustLook, ([x, y, z]) => {
    const near = z < -0.68 ? Math.min(9, ...behind.map((cut) => inCut(cut, Math.abs(x * wide), y * high))) : Math.min(9, ...cuts.map((cut) => inCut(cut, z * deep, y * high)))
    if (near < 0.32) return core
    if (near < 0.8) return edge
    if (near < 1.15) return crumb
    if (near < 1.7) return toasted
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
  { at: [0, 1.24, -0.66], radius: [0.78, 0.82, 0.54], cuts: [[-0.08, 0.14, 62, 0.42, 0.085], [-0.36, 0.08, 62, 0.34, 0.075]], behind: [[0.32, 0.1, 66, 0.36, 0.08]] },
  { at: [0, 1.4, -0.24], radius: [0.88, 0.9, 0.46], cuts: [[-0.12, 0.12, 62, 0.5, 0.09]] },
  { at: [0, 1.52, 0.22], radius: [1.0, 1.02, 0.46], cuts: [[-0.14, 0.12, 62, 0.52, 0.09], [0.16, 0.04, 62, 0.46, 0.085]] },
  { at: [0, 1.42, 0.66], radius: [0.7, 0.74, 0.32] },
]
// Broken off for somebody who looked tired
const missing = paint('#f3cf8c', { grain: 0.2, shade: '#a8643c' })
function crustOf(k: Rig, heat: number, ajar: number, shared: boolean) {
  PLATES.forEach((plate, i) => {
    k.ball(plate.at, plate.radius, crust(heat, plate))
    if (i) seam(k, plate, PLATES[i - 1]!, heat, ajar)
  })
  if (shared) k.at({ pos: [0.52, 2.2, 0.3], rot: [0, 0, -34] }, () => {
    k.ball([0, 0, 0], [0.34, 0.16, 0.32], missing)
    for (const [x, z] of [[0.1, 0.1], [-0.12, 0.02], [0.04, -0.14]] as const) k.ball([x, 0.13, z], [0.05, 0.04, 0.05], crumb)
  })
  if (k.skin) for (const [y, z, size, lean] of [[2.52, 0.24, 0.42, 6], [2.28, -0.3, 0.36, -10], [2.0, -0.7, 0.3, -28]] as const) crescentRoll(k, [0, y, z], size, lean)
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
  k.wear([0, 0.08, 0.2], [0.46, 0.44, 0.46], [8, 0, 0])
}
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

// Baked at the same time, from what was left over
function crescentRoll(k: Rig, at: V3, size: number, lean: number) {
  k.at({ pos: at, rot: [lean, 0, 0], scale: size }, () => count(7).forEach((i) => {
    const turn = -78 + i * 26
    const thick = 0.32 - Math.abs(i - 3) * 0.06
    k.ball([Math.sin(rad(turn)) * 0.78, 0.72 - Math.cos(rad(turn)) * 0.78 + 0.1, 0], [0.19, thick, thick * 0.9], i % 2 ? roll : rollDark, [0, 0, turn])
  }))
}
const roll = paint('#f2c06a', { gloss: 0.3, shade: '#8a4a2a' })
const rollDark = paint('#d99a45', { gloss: 0.3, shade: '#7a3a2a' })

const rotinoo: Creature = ownBow({
  id: 'rotinoo', size: 1, head: { at: [-0.3, 1.25, 1.2], r: 0.95 },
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
      if (k.skin) crescentRoll(k, [p.hurt * 0.12, 1.4 + under * 0.3, -0.42 + under * 0.24], 0.36, -4)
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
  k.wear([0, 0.08, 0.06], [0.52, 0.48, 0.46], [4, 0, 0])
}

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
      if (k.skin) stoneLantern(k, high)
      else k.box([0, high * 0.8, 0], [wide, high, 0.08], 0.05, i % 3 ? menhir : menhirDark)
      if (float) k.ball([0, high * 0.9, 0.08], [0.05, 0.09, 0.04], hearth)
    })
  })
}

const lanternStone = paint('#c9cede', { grain: 0.1, shade: '#4a4680' })
const stoneLantern = (k: Rig, high: number) => {
  k.box([0, 0.1, 0], [0.06, 0.14, 0.06], 0.02, lanternStone)
  const top = high * 0.9
  k.box([0, 0.14 + top, 0], [0.095, 0.12, 0.095], 0.02, hearth)
  k.box([0, 0.0 + top, 0], [0.12, 0.03, 0.12], 0.02, lanternStone)
  k.box([0, 0.27 + top, 0], [0.14, 0.03, 0.14], 0.02, lanternStone)
  k.cone([0, 0.28 + top, 0], [0, 0.4 + top, 0], 0.1, lanternStone)
}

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
  k.wear([0, 0.1, 0.04], [0.36, 0.36, 0.38], [0, 0, 0])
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

export const SHORES_A: Creature[] = [crumbino, rotinoo, capybarrow]
