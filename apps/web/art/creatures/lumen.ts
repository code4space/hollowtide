import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { around, beats, bowed, ownBow, spin, toward } from './venom.ts'

// Feather or fin outline growing up from its root
const petal = (length: number, width: number): V2[] => smooth([[-width * 0.18, 0], [-width * 0.5, length * 0.6], [-width * 0.32, length * 0.92], [0, length], [width * 0.32, length * 0.92], [width * 0.5, length * 0.6], [width * 0.18, 0]], 3)

const brass = paint('#d9a441', { gloss: 0.45 })
const oldBrass = paint('#a8762f', { gloss: 0.35 })
const flame = paint('#ffe58a', { glow: true })
const flameLow = paint('#b98a4a', { contrast: 0.8 })
const ember = paint('#ffb347', { glow: true })
const cream = paint('#fbe3c2')
const coral = paint('#e8794f', { gloss: 0.2 }, ([, y, z]) => (y < -0.45 && z > -0.6 ? cream : null))
const dusk = '#4a2436'
const kelp = paint('#4c8f62', { gloss: 0.2 })

const snowdrift = paint('#ffffff', { grain: 0.06 })
const ice = paint('#d9f1ff', { gloss: 0.7 })
const redGlow = paint('#ff5a4a', { glow: true })
const redHaze = paint('#ffb0a6', { glow: true })
// A red light, seen through frost
const frosted = paint('#eaf5ff', { glow: true }, ([x, y, z]) => {
  const off = Math.hypot(Math.min(Math.abs(x), Math.abs(z)), y)
  return off < 0.42 ? redGlow : off < 0.68 ? redHaze : null
})
const frostedLow = paint('#b9cbe0', {}, ([x, y, z]) => (Math.hypot(Math.min(Math.abs(x), Math.abs(z)), y) < 0.4 ? emberLow : null))
const emberLow = paint('#a85a62')
export const icicle = (k: Rig, [x, y, z]: V3, length: number) => k.cone([x, y, z], [x, y - length, z], 0.07, ice)
export const snowCap = (k: Rig, pos: V3, reach: V3) => k.ball(pos, reach, snowdrift)

// Claw that points along z and opens like a beak
export function pincer(k: Rig, open: number, skin: Material, tip: Material) {
  k.ball([0, 0, 0.08], [0.27, 0.32, 0.32], skin)
  k.at({ pos: [0, 0.08, 0.22], rot: [-open, 0, 0] }, () => k.tube([[0, 0.1, 0], [0, 0.18, 0.24], [0, 0.06, 0.5]], 0.19, 0.05, tip))
  k.at({ pos: [0, -0.12, 0.22], rot: [open * 0.6, 0, 0] }, () => k.tube([[0, -0.04, 0], [0, -0.08, 0.22], [0, 0.04, 0.42]], 0.14, 0.045, tip))
}
// Keeps a joint with the claw that has moved
export const follow = ([x, y, z]: V3, home: V3, now: V3): V3 => [x + (now[0] - home[0]), y + (now[1] - home[1]), z + (now[2] - home[2])]
// Bites get smaller, the ribbon does not get longer
export const kelpSnack = (k: Rig, pos: V3, left: number) => k.at({ pos }, () => {
  k.plate(smooth([[-0.09, -0.1], [0.09, -0.1], [0.13, 0.14], [0.06, 0.3 * left + 0.1], [0.12, 0.5 * left], [-0.04, 0.6 * left], [-0.1, 0.32 * left], [-0.05, 0.14]]), 0.05, kelp, { rot: [0, 10, -14] })
})

// Hermit crab at home in a small brass lantern
const lampinch: Creature = ownBow({
  id: 'lampinch', size: 0.82, head: { at: [0, 1.0, 0.5], r: 0.76 },
  build(k, p) {
    const [waving, gone] = beats(p)
    const nap = p.sleep + p.rest * 0.6
    const hide = p.hurt * 0.16 + p.wind * 0.06 + p.sleep * 0.16 + p.sad * 0.06
    const sag = nap * 0.22 + p.sad * 0.05
    k.at({ pos: [0, 0.5 - hide * 0.5 - nap * 0.2 - gone * 0.38, -0.3 + gone * 0.24], rot: [(-14 + wave(p, 1.5) + p.strike * 8) * (1 - gone * 0.8), 0, wave(p, 2, 0.1) - 5 + p.joy * wave(p, 8) + gone * 3] }, () => {
      lantern(k, p)
      if (gone) atTheWindow(k)
    })
    if (gone) return k.wear([0, 0.9, -0.06], [0.5, 0.36, 0.5])
    k.ball([0, 0.52 - hide * 0.5 - sag, 0.36 - hide], [0.48, 0.34, 0.38], coral)
    k.wear([0, 1.14 - hide * 1.6 - sag - p.sad * 0.16, 0.62 - hide], [0.5, 0.36, 0.34])
    k.both((side) => {
      const big = side === -1
      for (const [i, z] of [0.24, -0.08, -0.4].entries()) {
        const lift = big ? p.strike * 0.12 : p.wind * 0.1
        k.tube([[0.34, 0.42 - sag, z], [0.7, 0.46 + lift - nap * 0.16, z + 0.02 - i * 0.06], [0.86 + nap * 0.06, 0.05, z + 0.06 - i * 0.1]], 0.1, 0.045, coral)
      }
      const low = hide * 1.6 + sag + p.sad * 0.16
      k.limb([0.17, 0.72 - hide - sag, 0.5 - hide], [0.24 + p.sad * 0.06, 1.12 - low, 0.66 - hide], 0.065, 0.06, coral)
      k.ball([0.25 + p.sad * 0.06, 1.2 - low, 0.68 - hide], [0.18, 0.2, 0.17], cream)
      k.eye([0.27 + p.sad * 0.06, 1.21 - low, 0.83 - hide], [0.28, 0.02, 1], [0.14, 0.165], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#3f7f8c', look: [0, p.sad * -0.6] })
      const wag = waving * (big ? 1 : 0)
      const eats = p.eat * (big ? 0 : 1)
      k.tube([[0.36, 0.44 - sag, 0.5], toward([0.64, 0.38, 0.64], [wag, [0.76, 0.74, 0.62]], [nap, [0.62, 0.18, 0.62]], [p.joy, [0.76, 0.72, 0.6]]), toward([0.6, 0.42, 0.82], [wag, [0.78, 1.16, 0.7]], [nap, [0.5, 0.18, 0.78]], [p.joy, [0.76, 1.1, 0.7]], [eats, [0.44, 0.5, 0.84]])], 0.1, 0.1, coral)
      const reach = big ? p.strike * 0.3 : 0
      const spot = toward([big ? 0.6 : 0.56, (big ? 0.6 : 0.36) + p.cast * 0.42 + wave(p, 0.03, big ? 0 : 0.5), 0.84 + reach - hide],
        [wag, [0.8, 1.34, 0.72]], [p.joy, [0.78, 1.26 + (big ? 0.06 : 0) + wave(p, 0.08, side * 0.25), 0.72]], [nap, [0.46, 0.22, 0.78]], [p.sad, [0.5, 0.24, 0.8]], [eats, [0.34, 0.5, 0.9]])
      k.at({ pos: spot, rot: [(big ? -38 : -10) - p.cast * 26 + reach * 90 - wag * 46 - p.joy * (big ? 44 : 66) + nap * 24, -24 + eats * -26, wag * 24 + p.joy * wave(p, 16)], scale: big ? 1.15 : 0.72 }, () => pincer(k, 16 + p.wind * 22 + p.cast * 14 - p.strike * 14 + wag * 16 - nap * 12, coral, cream))
    })
    if (p.eat) kelpSnack(k, [0.04, 0.52, 1.02], p.eat === 1 ? 0.5 : 1)
    const glad = (p.joy + waving) * 0.03
    k.line([[-0.12, 0.52 - sag + glad, 0.74 - hide], [-0.04, 0.47 - sag - glad, 0.76 - hide], [0.06, 0.47 - sag - glad, 0.76 - hide], [0.14, 0.52 - sag + glad, 0.74 - hide]], dusk)
  },
})
function lantern(k: Rig, p: Pose) {
  const low = p.sleep || p.sad
  k.box([0, 0.1, 0], [0.56, 0.12, 0.52], 0.08, brass)
  k.box([0, 0.66, 0], [0.4, 0.46, 0.38], 0.06, k.skin ? (low ? frostedLow : frosted) : low ? flameLow : flame)
  k.both(() => {
    for (const z of [-0.4, 0.4]) k.limb([0.42, 0.2, z], [0.42, 1.12, z], 0.06, 0.06, oldBrass)
  })
  k.box([0, 0.66, 0], [0.46, 0.035, 0.44], 0.02, oldBrass)
  k.box([0, 1.16, 0], [0.54, 0.09, 0.5], 0.07, brass)
  k.cone([0, 1.16, 0], [0, 1.66, 0], 0.42, brass)
  k.ball([0, 1.52, 0], [0.13, 0.08, 0.13], oldBrass)
  k.ring([0, 1.76, 0], 0.17, 0.045, brass, [90, 0, 0])
  if (!k.skin) return
  snowCap(k, [0, 1.36, 0], [0.42, 0.16, 0.4])
  snowCap(k, [0.02, 1.27, 0.02], [0.56, 0.08, 0.52])
  for (const [x, z, length] of [[-0.5, 0.48, 0.3], [-0.26, 0.5, 0.18], [0.24, 0.5, 0.24], [0.5, 0.48, 0.34], [0.54, 0.16, 0.2], [0.54, -0.2, 0.28]] as const) icicle(k, [x, 1.14, z], length)
}
// Nobody is home. Look at the window, though
const atTheWindow = (k: Rig) => {
  k.both(() => {
    k.ball([0.15, 0.84, 0.38], [0.14, 0.16, 0.06], cream)
    k.eye([0.15, 0.84, 0.45], [0.05, 0, 1], [0.11, 0.135], { style: 'bold', iris: '#3f7f8c', look: [0.5, -0.1] })
  })
  k.ball([0, 0.56, 0.36], [0.3, 0.14, 0.05], coral)
  k.at({ pos: [-0.24, 0.42, 0.4], rot: [-84, 0, 24], scale: 0.5 }, () => pincer(k, 22, coral, cream))
  for (const [x, z] of [[-0.46, 0.44], [0.46, 0.44]] as const) k.ball([x, 0.0, z], [0.12, 0.06, 0.12], oldBrass)
}

const sand = paint('#f4d6a6')
const shell = paint('#b8453a', { gloss: 0.3 }, ([x, y, z]) => (y < -0.4 ? sand : Math.hypot((Math.abs(x) - 0.45) * 1.4, z - 0.2) < 0.2 && y > 0.3 ? sand : null))
const limbRed = paint('#b8453a', { gloss: 0.3 })
const lens = paint('#fff0a8', { glow: true }, ([, y]) => (Math.abs((y * 3 + 9) % 1) < 0.22 ? ember : null))
const lensLow = paint('#a88a52', { contrast: 0.8 }, ([, y]) => (Math.abs((y * 3 + 9) % 1) < 0.22 ? oldBrass : null))
const frostLens = paint('#eaf5ff', { glow: true }, ([, y]) => (Math.abs(y - 0.5) < 0.3 ? redGlow : Math.abs(y - 0.5) < 0.5 ? redHaze : null))
const frostLensLow = paint('#b9cbe0', {}, ([, y]) => (Math.abs(y - 0.5) < 0.24 ? emberLow : null))
const lensOf = (k: Rig, low: boolean) => (k.skin ? (low ? frostLensLow : frostLens) : low ? lensLow : lens)
const iron = paint('#435377', { gloss: 0.35 })

// Broad crab bearing a ship's lamp, one claw grown into a shield
const lampincer: Creature = ownBow({
  id: 'lampincer', size: 0.92, head: { at: [0, 1.02, 0.8], r: 0.8 },
  build(k, p) {
    const [dimmed, directing] = beats(p)
    const nap = p.sleep + p.rest * 0.7
    const settle = nap * 0.24 + dimmed * 0.08 + p.sad * 0.06 - directing * 0.2
    const crouch = p.wind * 0.08 + p.hurt * 0.12 + settle
    const guard = wave(p, 0.03, 0.2)
    const rise = p.cast * 0.3 + p.strike * 0.04
    k.at({ pos: [0, 0.78 - crouch, -0.34], rot: [-12 + p.strike * 6 + directing * 8, 0, p.joy * wave(p, 5)] }, () => shipLamp(k, p))
    k.soft(0.12, () => {
      k.ball([0, 0.62 - crouch, 0.2], [0.86, 0.36, 0.62], shell)
      k.ball([0, 0.68 - crouch, 0.5], [0.54, 0.28, 0.42], shell)
    })
    const droop = p.sad * 0.12 + p.sleep * 0.08
    k.wear([0, 1.16 - crouch - droop, 0.78], [0.52, 0.34, 0.34])
    k.both((side) => {
      for (const [i, z] of [0.2, -0.16, -0.5].entries()) {
        const lift = side === -1 ? p.strike * 0.14 : p.wind * 0.12
        k.tube([[0.6, 0.5 - crouch, z], [1.02 - directing * 0.1, 0.72 + lift - crouch, z - i * 0.08], [1.18 - directing * 0.16 - p.sleep * 0.08 - p.walk * 0.14, 0.05, z + 0.04 - i * 0.14]], 0.15, 0.06, limbRed)
      }
      k.limb([0.2, 0.86 - crouch, 0.72], [0.26, 1.14 - crouch - droop, 0.84], 0.09, 0.08, limbRed)
      k.ball([0.27, 1.22 - crouch - droop, 0.85], [0.18, 0.17, 0.16], sand)
      k.eye([0.29, 1.23 - crouch - droop, 0.99], [0.28, 0, 1], [0.14, 0.14], { style: p.sad || p.rest ? 'sleepy' : p.joy || p.eat ? 'calm' : dimmed ? 'sly' : 'angry', iris: '#2f7f8f', look: [0, p.sad * -0.6] })
      k.limb([0.1, 0.52 - crouch, 0.9], [0.14, 0.34 - crouch, 0.96], 0.08, 0.05, sand)
    })
    const smallHome: V3 = [0.82, 0.42 + rise * 0.7 + guard, 0.96]
    const small = toward(smallHome, [nap, [0.7, 0.26, 0.98]], [p.eat, [0.34, 0.56, 1.12]], [p.joy, [1.0, 1.2, 0.72]], [directing, [1.22, 1.06, 0.62]], [p.sad, [0.7, 0.24, 0.98]])
    k.tube([[0.7, 0.5 - settle * 0.6, 0.44], toward([1.0, 0.46, 0.68], [nap, [0.98, 0.26, 0.66]], [p.joy, [1.12, 0.8, 0.6]], [directing, [1.06, 0.8, 0.54]]), follow([0.86, 0.42, 0.9], smallHome, small)], 0.14, 0.12, limbRed)
    k.at({ pos: small, rot: [-12 - p.cast * 30 - p.joy * 66 - directing * 8, -30 + directing * 116 - p.eat * 24, 0], scale: 0.84 }, () => pincer(k, 16 + p.wind * 10 + p.cast * 10 + p.joy * (8 + wave(p, 14)) - directing * 15, limbRed, sand))
    if (p.eat) kelpSnack(k, [0.06, 0.62 - crouch, 1.26], p.eat === 1 ? 0.5 : 1)
    const shieldHome: V3 = [-0.94, 0.98 - guard + rise, 0.94 + p.strike * 0.34]
    const shield = toward(shieldHome, [nap, [-0.62, 0.5, 1.0]], [dimmed, [-0.92, 0.42, 1.02]], [p.sad, [-0.94, 0.4, 0.96]], [p.joy, [-1.08, 1.42 + wave(p, 0.1), 0.7]], [directing, [-0.98, 1.72, 0.7]])
    k.tube([[-0.7, 0.62 - settle * 0.6, 0.44], toward([-1.08, 0.64, 0.62], [Math.max(p.joy, directing), [-1.16, 1.0, 0.56]], [nap, [-1.02, 0.36, 0.66]]), follow([-0.98, 0.8 - guard, 0.88], shieldHome, shield)], 0.18, 0.2, limbRed)
    k.at({ pos: shield, rot: [-62 + p.strike * 44 - p.cast * 8 + dimmed * 44 + p.sad * 48 + nap * 4 - directing * 24 - p.joy * 20, 14 + nap * 24, directing * wave(p, 4) + directing * -6], scale: 1.7 }, () => {
      pincer(k, 13 + p.wind * 20 + p.cast * 12 - p.strike * 12 + p.joy * 10 - directing * 8, limbRed, sand)
      for (const [x, y] of [[0.12, 0.1], [-0.1, 0.02], [0.06, -0.14]] as const) k.cone([x, y, 0.32], [x * 1.3, y * 1.3, 0.43], 0.06, brass)
    })
  },
})
function shipLamp(k: Rig, p: Pose) {
  const [dimmed, directing] = beats(p)
  const glow = p.cast * 0.03 + directing * 0.03
  k.box([0, 0.12, 0], [0.62, 0.14, 0.58], 0.12, iron)
  k.limb([0, 0.5, 0], [0, 0.78, 0], 0.46 + glow, 0.46 + glow, lensOf(k, dimmed + p.sleep + p.sad > 0))
  for (const y of [0.3, 0.98]) k.ring([0, y, 0], 0.5, 0.055, iron)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.05
    k.limb([Math.sin(a) * 0.51, 0.24, Math.cos(a) * 0.51], [Math.sin(a) * 0.51, 1.0, Math.cos(a) * 0.51], 0.035, 0.035, iron)
  }
  k.limb([0, 1.02, 0], [0, 1.3, 0], 0.5, 0.2, brass)
  k.limb([0, 1.36, 0], [0, 1.48, 0], 0.15, 0.15, iron)
  k.limb([0, 1.54, 0], [0, 1.6, 0], 0.25, 0.12, brass)
  // Three short flashes: come in
  if (directing) k.both(() => {
    for (const turn of [-24, 4, 32]) k.at({ pos: [0, 0.66, 0], rot: [0, 0, turn] }, () => k.limb([0.82, 0, 0], [1.02, 0, 0], 0.045, 0.06, k.skin ? redGlow : flame))
  })
  k.both(() => k.tube([[0.56, 0.9, 0], [0.64, 1.3, 0], [0.5, 1.64, 0], [0.26, 1.86, 0], [0, 1.92, 0]], 0.04, 0.04, brass))
  if (!k.skin) return
  snowCap(k, [0, 1.24, 0], [0.4, 0.17, 0.4])
  snowCap(k, [0, 1.1, 0], [0.54, 0.09, 0.54])
  snowCap(k, [0, 1.68, 0], [0.22, 0.09, 0.22])
  around(8, (h, i) => icicle(k, spin(h, [0.52, 1.04, 0.52], [0, 0, 0]), 0.2 + (i % 3) * 0.09), 14)
}

const chalk = paint('#f1e6d2', {}, ([x, y, z]) => (Math.abs(((Math.atan2(x, z) / (Math.PI * 2) + y * 1.7 + 4) % 1) - 0.5) < 0.17 ? navy : null))
const navy = paint('#2f6f86')
const reef = paint('#8f8790', { grain: 0.14 }, ([x, y, z]) => (y > 0.5 + Math.sin(x * 7 + z * 5) * 0.16 ? weed : null))
const weed = paint('#5f9a78', { grain: 0.1 })
const crust = paint('#a08f8e', { grain: 0.12 })
const rust = paint('#a4413f', { gloss: 0.2, grain: 0.05 }, ([, y, z]) => (y < -0.45 && z > -0.5 ? sand : null))
const door = paint('#4a2f3c')
const PANES = [[0.33, 1.28, 0.33], [-0.06, 1.62, 0.4], [-0.22, 1.2, -0.43]] as const
const beam = paint('#fffbe0', { glow: true })
const paleBeam = paint('#ffe48a', { glow: true })
const frostBeam = paint('#ff9d90', { glow: true })

// Too small for the winter, and up far too late
const lodger = (k: Rig, pos: V3, turn: number, p: Pose) => k.at({ pos, rot: [0, turn, wave(p, 6, turn / 100)], scale: 0.3 }, () => {
  k.box([0, 0.1, 0], [0.5, 0.1, 0.5], 0.06, brass)
  k.box([0, 0.6, 0], [0.42, 0.42, 0.42], 0.08, k.skin ? frosted : flame)
  k.cone([0, 1.04, 0], [0, 1.56, 0], 0.58, brass)
  k.both((side) => {
    k.ball([0.22, 0.62, 0.42], [0.2, 0.24, 0.14], cream)
    k.eye([0.22, 0.62, 0.57], [0.1, 0, 1], [0.13, 0.17], { style: 'dot', dark: '#2b2140' })
    k.tube([[0.44, 0.3, 0.3], [0.8, 0.5, 0.36], [0.86, side === 1 ? 1.0 : 0.56, 0.36]], 0.12, 0.2, coral)
  })
})
const beams = (k: Rig) => {
  const [light, haze] = k.skin ? [frostBeam, redHaze] : [beam, paleBeam]
  for (const [turn, reach] of [[34, 1.22], [214, 2.0]] as const) k.at({ pos: [0, 2.63, 0], rot: [0, turn, 0] }, () => {
    k.plate([[0.4, 0.1], [reach, 0.1 + reach * 0.24], [reach, -0.1 - reach * 0.24], [0.4, -0.1]], 0.04, haze)
    k.plate([[0.4, 0.05], [reach - 0.02, reach * 0.12], [reach - 0.02, reach * -0.12], [0.4, -0.05]], 0.09, light)
  })
}

// Ancient hermit crab, lighthouse for a shell, claws like harbour gates
const pharoclaw: Creature = ownBow({
  id: 'pharoclaw', size: 1, head: { at: [0, 1.12, 0.85], r: 0.88 },
  build(k, p) {
    const [dark, sweeping] = beats(p)
    const nap = p.sleep + p.rest * 0.7
    const settle = nap * 0.22 + dark * 0.14 + p.sad * 0.08
    const crouch = p.wind * 0.06 + p.hurt * 0.1 + settle
    const guard = wave(p, 0.03, 0.2)
    k.at({ pos: [0, 0.7 - crouch, -0.42], rot: [-5 + p.strike * 5, 0, -2 + p.joy * wave(p, 3)] }, () => {
      k.box([0, 0.2, 0], [0.86, 0.3, 0.74], 0.24, reef, [0, 18, 4])
      k.box([0.12, 0.46, 0.04], [0.62, 0.2, 0.58], 0.18, reef, [0, -14, -4])
      lighthouse(k, p)
    })
    k.soft(0.12, () => {
      k.ball([0, 0.6 - crouch, 0.24], [0.94, 0.38, 0.64], rust)
      k.ball([0, 0.68 - crouch, 0.6], [0.58, 0.3, 0.42], rust)
    })
    const droop = p.sad * 0.1 + p.sleep * 0.06
    k.wear([0, 1.18 - crouch - droop, 0.9], [0.62, 0.42, 0.38])
    k.both((side) => {
      for (const [i, z] of [0.24, -0.2, -0.6].entries()) {
        const lift = side === -1 ? p.strike * 0.12 : p.wind * 0.1
        k.limb([0.66, 0.5 - crouch, z], [1.16, 0.78 + lift - crouch, z - i * 0.08], 0.19, 0.17, rust)
        k.limb([1.16, 0.78 + lift - crouch, z - i * 0.08], [1.34 - p.walk * 0.09, 0.06, z + 0.04 - i * 0.14], 0.17, 0.07, crust)
      }
      k.limb([0.22, 0.86 - crouch, 0.84], [0.28, 1.12 - crouch - droop, 0.96], 0.11, 0.1, rust)
      k.ball([0.3, 1.2 - crouch - droop, 0.97], [0.21, 0.2, 0.18], sand)
      k.eye([0.32, 1.18 - crouch - droop, 1.13], [0.28, -0.02, 1], [0.16, 0.16], { style: p.sad || p.rest ? 'sleepy' : 'calm', iris: '#d98a2b', look: [0, p.sad * -0.6] })
      k.box([0.3, 1.39 - crouch - droop + (p.joy + sweeping) * 0.05, 0.98], [0.23, 0.07, 0.19], 0.05, crust, [16, 10, -12 + p.sad * 26])
      for (const [x, drop] of [[0.08, 0.3], [0.24, 0.22]] as const) k.tube([[x, 0.56 - crouch, 0.96], [x * 1.1, 0.4 - crouch, 1.04], [x * 1.2 + wave(p, 0.02, x), 0.4 - drop - crouch, 1.0]], 0.08, 0.04, sand)
      if (k.skin) for (const [x, length] of [[0.12, 0.16], [0.3, 0.24], [0.46, 0.14]] as const) icicle(k, [x, 1.36 - crouch - droop, 1.14], length)
    })
    k.both((side) => {
      const lead = side === -1
      const swing = lead ? p.strike : -p.strike * 0.2
      const raise = p.cast * 0.3 + (lead ? -guard : guard)
      const gate = toward([1.4 - swing * 0.2, 1.0 + raise, 0.66 + swing * 0.5], [dark, [0.62, 0.66, 1.16]], [nap, [0.78, 0.44, 1.02]], [p.sad, [1.3, 0.46, 0.76]], [p.joy, [1.42, 1.34 + wave(p, 0.1, side * 0.25), 0.56]], [p.eat * (lead ? 0 : 1), [0.6, 0.72, 1.14]], [sweeping, [1.44, 1.3, 0.5]])
      const wrist = toward([1.42, 0.82 + raise * 0.6, 0.56], [dark, [0.86, 0.56, 0.94]], [nap, [0.98, 0.38, 0.86]], [p.sad, [1.36, 0.46, 0.6]], [p.joy, [1.44, 1.1, 0.5]], [p.eat * (lead ? 0 : 1), [0.86, 0.6, 0.96]], [sweeping, [1.46, 1.06, 0.44]])
      k.tube([[0.78, 0.6 - settle * 0.8, 0.3], toward([1.3, 0.58, 0.34], [dark, [1.16, 0.5, 0.56]], [nap, [1.2, 0.34, 0.46]]), wrist], 0.23, 0.24, rust)
      k.at({ pos: gate, rot: [-66 + swing * 50 - p.cast * 8 + p.wind * 6 + dark * 14 + nap * 40 + p.sad * 50 - sweeping * 12 + (lead ? 0 : p.eat * 30), 12 - dark * 34 - nap * 26 - (lead ? 0 : p.eat * 40), sweeping * -10], scale: lead ? 2 : 1.75 }, () => {
        pincer(k, 13 + p.wind * 18 + p.cast * 14 - swing * 11 - (dark + nap) * 10 + sweeping * 14 + p.joy * (10 + wave(p, 12, side * 0.25)), crust, sand)
        k.ball([0, 0.04, 0.02], [0.3, 0.28, 0.25], rust)
        for (const [x, y, r] of [[0.14, 0.12, 0.07], [-0.08, -0.04, 0.06], [0.08, -0.16, 0.05]] as const) k.cone([x, y, 0.26], [x * 1.4, y * 1.4, 0.42], r, sand)
      })
    })
    if (p.eat) kelpSnack(k, [0.08, 0.6 - crouch, 1.4], p.eat === 1 ? 0.5 : 1)
  },
})
function lighthouse(k: Rig, p: Pose) {
  const [dark, sweeping] = beats(p)
  const night = p.sleep + dark + p.sad > 0
  k.limb([0, 0.6, 0], [0, 1.9, 0], 0.58, 0.39, chalk)
  k.box([0.13, 0.8, 0.5], [0.13, 0.22, 0.08], 0.05, door, [-6, 14, 0])
  // Somebody small is still reading
  for (const [i, [x, y, z]] of PANES.entries()) k.box([x, y, z], [0.06, 0.09, 0.06], 0.02, night && i !== 0 ? door : flame, [0, (Math.atan2(x, z) * 180) / Math.PI, 0])
  k.box([0, 2.2, 0], [0.54, 0.06, 0.54], 0.05, iron, [0, 22, 0])
  k.ring([0, 2.42, 0], 0.5, 0.03, iron)
  k.limb([0, 2.46, 0], [0, 2.8, 0], 0.34 + p.cast * 0.05 + wave(p, 0.012) + sweeping * 0.04, 0.34 + p.cast * 0.05 + sweeping * 0.04, lensOf(k, dark + p.sad > 0))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.1
    k.limb([Math.sin(a) * 0.38, 2.24, Math.cos(a) * 0.38], [Math.sin(a) * 0.38, 2.94, Math.cos(a) * 0.38], 0.026, 0.026, iron)
  }
  k.limb([0, 3.0, 0], [0, 3.16, 0], 0.42, 0.18, brass)
  k.cone([0, 3.24, 0], [0, 3.58, 0], 0.09, brass)
  if (sweeping) {
    beams(k)
    for (const [x, z, turn] of [[-0.3, 0.5, -24], [0.18, 0.56, 12], [0.56, 0.18, 62]] as const) lodger(k, [x, 2.26, z], turn, p)
  }
  if (!k.skin) return
  snowCap(k, [0, 3.14, 0], [0.38, 0.13, 0.38])
  snowCap(k, [0, 2.27, 0], [0.58, 0.05, 0.58])
  snowCap(k, [0.1, 0.66, 0.1], [0.72, 0.1, 0.66])
  around(9, (h, i) => icicle(k, spin(h, [0.54, 2.16, 0.54], [0, 0, 0]), 0.18 + (i % 3) * 0.1), 8)
  around(7, (h, i) => icicle(k, spin(h, [0.42, 3.0, 0.42], [0, 0, 0]), 0.12 + (i % 2) * 0.08), 20)
}

const spectrum = ['#f2788c', '#f7a94f', '#f5dc6a', '#5cc7a0', '#4f9fe0', '#9a78e0']
const fin = (color: string) => {
  const [ring, pupil] = [paint('#fff6df'), paint('#33264f')]
  return paint(color, { gloss: 0.15 }, ([x, y]) => {
    const spot = Math.hypot(x, (y - 0.42) * 0.9)
    return spot < 0.055 ? pupil : spot < 0.1 ? ring : null
  })
}
const pearl = paint('#fbeee0', { gloss: 0.3 })
const prawn = paint('#f9ab8e', { gloss: 0.3 }, ([, y, z]) => (y < -0.4 ? pearl : z < -0.45 ? rosy : null))
const rosy = paint('#ec7f74')
const tailPrawn = paint('#f9ab8e', { gloss: 0.3 }, ([, , z]) => (z < -0.45 ? rosy : null))
const blush = paint('#f5b8a4')
const bead = paint('#2f2a63', { gloss: 0.5 }, ([x, y]) => (y < -0.25 - x * 0.3 ? sheen : null))
const sheen = paint('#5a6fc0')
const glove = paint('#ee6f6a', { gloss: 0.4 })

const nameless = paint('#8a4fd6', { gloss: 0.45 })
const namelessGreen = paint('#3fd07a', { gloss: 0.45 })
const paleViolet = paint('#e6d6ff', { gloss: 0.3 })
const paleGreen = paint('#d3ffdd', { gloss: 0.3 })
const seaGlass = paint('#46b8c4', { gloss: 0.45 })
const clearGlass = paint('#dff5ff', { gloss: 0.95 }, ([x, y]) => (Math.abs(x + y * 0.7 + 0.2) < 0.13 ? glint : Math.abs(x + y * 0.7 - 0.24) < 0.06 ? glint : Math.hypot(x, y) > 0.86 ? glassEdge : null))
const glint = paint('#ffffff', { glow: true })
const glassEdge = paint('#a8d4ec', { gloss: 0.5 })
const moves = (p: Pose) => p.walk + p.wind + p.strike + p.cast + p.joy + (p.special === 1 ? 1 : 0) > 0.3
// Violet, until it moves. At rest a little green runs along it
const shifting = (p: Pose, at: number, belly = -0.35): Material => {
  const [body, under] = moves(p) ? [namelessGreen, paleGreen] : [nameless, paleViolet]
  const gleam = (((p.t - at) % 1) + 1) % 1 < 0.17 && !p.sleep
  return paint(body.color, { gloss: 0.45 }, ([x, y]) => (y < belly ? under : gleam && Math.abs(y - 0.3 + x * 0.2) < 0.34 ? seaGlass : null))
}

const shard = paint('#cfeeff', { gloss: 0.9 }, ([x, y]) => (Math.abs(x - y * 0.4) < 0.045 ? glint : null))
const SHARD: V2[] = [[-0.16, -0.18], [0.08, -0.24], [0.2, 0.02], [0.1, 0.26], [-0.12, 0.16]]
// One particular piece. It checks if you kept it
const pieceOfGlass = (k: Rig, pos: V3, turn: number) => k.at({ pos, rot: [0, -14, turn], scale: 1.15 }, () => k.plate(SHARD, 0.07, shard, { round: 0.02 }))
const smallRainbow = (k: Rig, [x, y, z]: V3) => {
  for (const [i, color] of spectrum.entries()) {
    const bow = Array.from({ length: 11 }, (_, step): V3 => {
      const angle = ((104 - step * 10.4) * Math.PI) / 180
      const inside = i * 0.085 * Math.min(1, 0.2 + step * 0.25)
      return [x + 0.36 + Math.cos(angle) * (1.12 - inside), y - 1.46 + Math.sin(angle) * (1.58 - inside), z - step * 0.016]
    })
    k.tube(bow, 0.035, 0.06, paint(color, { glow: true }))
  }
}

// Bead-eyed shrimp fry with a rainbow it cannot yet control
const prismite: Creature = ownBow({
  id: 'prismite', size: 0.78, head: { at: [0, 0.98, 0.35], r: 0.72 },
  build(k, p) {
    const [found, held] = beats(p)
    const nap = p.sleep + p.rest * 0.6
    const curl = wave(p, 3) + p.strike * 14 - p.wind * 8 + p.sleep * 26 - p.joy * 10
    const fan = p.cast * 7 + wave(p, 1.5) + p.joy * 7 + held * 6 - p.sad * 13 - p.sleep * 15
    const sink = nap * 0.2 + found * 0.12 + p.sad * 0.08 - p.joy * 0.1
    const head = (build: () => void) => bowed(k, 0.62, [p.sleep * 12 + p.sad * 16 + found * 22 + p.eat * 8 - held * 20 - p.joy * 8, 0, p.sleep * 9 - found * 8], sink, build)
    for (const [i, [y, z, r, tip]] of ([[0.62, -0.04, 0.38, 0], [0.54, -0.3, 0.34, 10], [0.48, -0.54, 0.29, 30], [0.56, -0.76, 0.23, 62]] as const).entries()) {
      k.ball([0, y - sink * (1 - i * 0.25), z], [r, r, r * 0.66], k.skin ? shifting(p, 0.3 + i * 0.14, tip > 20 ? -2 : -0.4) : tip > 20 ? tailPrawn : prawn, [tip, 0, 0])
    }
    k.at({ pos: [0, 0.7 - p.sad * 0.08, -0.84], rot: [-14 + curl - p.sad * 40, 0, 0] }, () => {
      for (const [i, color] of spectrum.entries()) k.plate(petal(0.78 - Math.abs(i - 2.5) * 0.05, 0.32), 0.04, fin(color), { pos: [0, 0, -0.02 * i], rot: [0, 0, (2.5 - i) * (24 + fan)] })
      k.ball([0, 0.06, 0.04], [0.15, 0.15, 0.11], rosy)
    })
    head(() => {
      k.soft(0.1, () => {
        const skin = k.skin ? shifting(p, 0.12) : prawn
        k.ball([0, 0.78, 0.22], [0.42, 0.42, 0.4], skin)
        k.ball([0, 0.76, 0.48], [0.31, 0.27, 0.24], skin)
      })
      k.cone([0, 1.04, 0.42], [0, 1.22, 0.78], 0.13, rosy)
      k.wear([0, 0.8, 0.24], [0.43, 0.43, 0.42])
    })
    k.both((side) => {
      const jab = side === 1 ? p.strike : p.strike * 0.3
      for (const z of [0.2, 0, -0.22]) k.tube([[0.2, 0.36 - sink * 0.8, z], [0.34 + nap * 0.06, 0.2 - nap * 0.08, z + 0.03], [0.34 + nap * 0.1, 0.03, z + 0.08]], 0.06, 0.035, blush)
      head(() => {
        k.limb([0.22, 0.96, 0.44], [0.29, 1.16, 0.54], 0.08, 0.08, prawn)
        k.ball([0.31, 1.22, 0.57], [0.19, 0.21, 0.18], bead)
        k.eye([0.33, 1.25, 0.735], [0.3, 0.1, 1], [0.12, 0.14], { style: 'dot', dark: '#1d1742' })
      })
      const home: V3 = [0.18, 0.48 + jab * 0.16 + wave(p, 0.02) + p.cast * 0.1, 0.74 + jab * 0.3]
      const near = side === 1 ? 1 : 0
      const fist = toward(home, [nap, [0.16, 0.24, 0.72]], [p.eat, [0.15, 0.56 + p.eat * 0.04, 0.82]], [p.sad, [0.24, 0.22, 0.62]], [p.joy, [0.56, 1.3 + wave(p, 0.12, side * 0.25), 0.5]], [found, near ? [0.3, 0.24, 0.9] : [0.36, 0.34, 0.66]], [held, near ? [0.2, 1.5, 0.66] : [0.34, 0.86, 0.72]])
      k.limb([0.3, 0.56 - sink, 0.4], follow([0.28, 0.42, 0.62 + jab * 0.2], home, fist), 0.08, 0.07, blush)
      k.ball(fist, [0.15, 0.16, 0.15], k.skin ? clearGlass : glove)
      head(() => k.tube([[0.14, 0.9, 0.64], [0.36, 0.98, 0.82], [0.66, 0.92 + wave(p, 0.03) - (p.sad + p.sleep) * 0.26, 0.7], [0.92, 0.72 + wave(p, 0.05, 0.1) - (p.sad + p.sleep) * 0.3 + p.joy * 0.4, 0.44]], 0.035, 0.022, rosy))
    })
    const glad = (p.joy + held + found) * 0.025 - p.sad * 0.05
    head(() => {
      if (held || p.joy === 1) k.ball([0.01, 0.75, 0.7], [0.09, 0.07, 0.05], maw)
      else k.line([[-0.1, 0.8 + glad, 0.72], [-0.03, 0.75 - glad, 0.74], [0.05, 0.75 - glad, 0.74], [0.12, 0.8 + glad, 0.72]], dusk)
    })
    if (found) pieceOfGlass(k, [0.4, 0.4, 0.94], -38)
    if (held) {
      pieceOfGlass(k, [0.22, 1.78, 0.68], 12)
      smallRainbow(k, [0.2, 1.8, 0.62])
    }
    if (p.eat) kelpSnack(k, [0.0, 0.6, 0.94], p.eat === 1 ? 0.5 : 1)
  },
})
const maw = paint('#6a2c3c')

const plate = (color: string, belly = -0.35) => paint(color, { gloss: 0.3 }, ([, y, z]) => (y < belly ? pearl : z < -0.62 ? gold : null))
const gold = paint('#f2c55a', { gloss: 0.3 })
const tide = ['#3fb8a4', '#3fa0d0', '#5f7fe0', '#8f6fe0', '#c76fc8']
const chest = paint('#fbeee0', { gloss: 0.3 }, ([, y]) => (Math.abs((y * 3 + 9) % 1) < 0.2 ? blush : null))
const helm = paint('#2fa595', { gloss: 0.35 }, ([, y, z]) => (y < -0.25 && z > 0 ? pearl : null))
const punch = paint('#e2504f', { gloss: 0.45 })
const shoulder = paint('#3fa0d0', { gloss: 0.35 }, ([, y]) => (y < -0.3 ? gold : null))
const crest: V2[] = [[-0.42, -0.06], [-0.5, 0.3], [-0.26, 0.2], [-0.16, 0.4], [0.04, 0.22], [0.2, 0.32], [0.4, 0.02], [0.3, -0.1]]
const banded = paint('#fff6df', {}, ([, y]) => (y > 0.62 ? punch : null))
const lidded = paint('#e2504f', {}, ([, y]) => (y < -0.3 ? pearl : null))
const clearLid = paint('#46b8c4', {}, ([, y]) => (y < -0.3 ? paleViolet : null))
const clearBand = paint('#f2f7ff', {}, ([, y]) => (y > 0.62 ? seaGlass : null))
// Where the fourth blow has just been
const TRAIL: [spot: V3, color: string, size: number][] = [[[-0.34, 1.0, 1.22], '#f7c9b8', 0.72], [[-0.3, 1.36, 1.3], '#f39c8c', 0.84], [[-0.24, 1.78, 1.24], '#ec7468', 0.94]]
const GLASS_TRAIL = ['#c9b6f4', '#a8d8f0', '#b8f4d8']
const UPPERCUT: V3 = [0.2, 2.34, 0.98]

// Mantis shrimp risen into a boxer's guard, colour over its whole back
const prismantis: Creature = ownBow({
  id: 'prismantis', size: 0.93, head: { at: [0, 1.95, 0.5], r: 0.78 },
  build(k, p) {
    const [bowing, fourth] = beats(p)
    const bob = wave(p, 0.04)
    const curl = wave(p, 3) + p.strike * 10 - p.wind * 6 - p.joy * 8
    const fan = p.cast * 5 + wave(p, 1.2) + (fourth + p.joy) * 7 - (p.sad + p.sleep) * 15 - bowing * 8
    for (const [i, [y, z, r]] of ([[0.62, 0.06, 0.4], [0.48, -0.26, 0.4], [0.44, -0.56, 0.37], [0.5, -0.86, 0.33], [0.66, -1.1, 0.28]] as const).entries()) k.ball([0, y, z], [r * 1.05, r, 0.27], k.skin ? shifting(p, 0.36 + i * 0.12, i < 3 ? -0.35 : -2) : plate(tide[i]!, i < 3 ? -0.35 : -2), [i * 6 - 6, 0, 0])
    k.at({ pos: [0, 0.76, -1.2], rot: [-16 + curl - (p.sad + p.sleep) * 34, 0, 0] }, () => {
      for (const [i, color] of [...spectrum, '#ee6fb0'].entries()) k.plate(petal(1.12 - Math.abs(i - 3) * 0.07, 0.42), 0.05, fin(color), { pos: [0, 0, -0.02 * i], rot: [0, 0, (3 - i) * (24 + fan)] })
      k.ball([0, 0.08, 0.05], [0.18, 0.18, 0.12], gold)
    })
    k.both((side) => {
      for (const [i, z] of [0.16, -0.12, -0.4, -0.68].entries()) k.tube([[0.3, 0.4, z], [0.56, 0.36, z + 0.04], [0.6, 0.04 + p.walk * 0.04, z + 0.1 - p.walk * 0.06 + (i % 2 ? 1 : -1) * side * p.strike * 0.08]], 0.09, 0.04, blush)
    })
    const lean = p.sleep * 34 + p.rest * 5 + p.sad * 15 + p.eat * 7 + bowing * 36 - p.joy * 5 - fourth * 7
    k.at({ pos: [0, bob - 0.08 - p.sleep * 0.12 - p.rest * 0.12 + fourth * 0.06, p.strike * 0.12] }, () => bowed(k, 0.72, [lean, 0, p.sleep * 6 + fourth * 5], 0, () => {
      k.tube([[0, 0.72, 0.1], [0, 1.1, 0.22], [0, 1.5, 0.26]], 0.38, 0.3, chest)
      k.ball([0, 1.26, -0.02], [0.44, 0.56, 0.3], k.skin ? shifting(p, 0.2) : plate('#2fa595'), [14, 0, 0])
      k.both(() => k.ball([0.42, 1.46, 0.16], [0.24, 0.22, 0.26], k.skin ? shifting(p, 0.1, -0.3) : shoulder, [0, 0, -24]))
      mantisHead(k, p)
      if (fourth) for (const [i, [pos, color, size]] of TRAIL.entries()) k.ball(pos, 0.27 * size, k.skin ? paint(GLASS_TRAIL[i]!, { gloss: 0.6 }) : paint(color))
      if (p.eat) kelpSnack(k, [0.02, 1.42, 1.02], p.eat === 1 ? 0.5 : 1)
    }))
  },
})
function mantisHead(k: Rig, p: Pose) {
  const [bowing, fourth] = beats(p)
  const helmet = k.skin ? shifting(p, 0, -0.3) : helm
  const [openEye, shutEye] = k.skin ? [clearBand, clearLid] : [banded, lidded]
  k.soft(0.1, () => {
    k.ball([0, 1.86, 0.28], [0.32, 0.3, 0.36], helmet)
    k.ball([0, 1.74, 0.58], [0.21, 0.19, 0.24], helmet)
  })
  k.plate(crest, 0.06, gold, { pos: [0, 2.12, 0.22], rot: [0, -90, 0] })
  k.wear([0, 1.94, 0.27], [0.33, 0.3, 0.38])
  k.both(() => k.tube([[0.07, 1.62, 0.76], [0.09, 1.5, 0.82], [0.07 + wave(p, 0.01), 1.4, 0.78]], 0.05, 0.035, blush))
  k.both((side) => {
    k.limb([0.18, 1.96, 0.46], [0.3, 2.14, 0.6], 0.08, 0.08, helmet)
    k.ball([0.33, 2.2, 0.62], [0.18, 0.21, 0.18], p.sleep ? shutEye : openEye, [8, 0, -14])
    k.eye([0.35, 2.17, 0.79], [0.16, 0, 1], [0.14, 0.15], { style: bowing || p.sad ? 'sleepy' : p.joy || p.rest || p.eat ? 'calm' : 'angry', iris: k.skin ? '#7a3fd0' : '#3f8fd0', look: [0, p.sad * -0.6] })
    k.plate(petal(0.44, 0.24), 0.05, gold, { pos: [0.18, 1.72, 0.56], rot: [-10, 30, -104 + wave(p, 4) - p.hurt * 16 - p.sad * 30 + (p.joy + fourth) * 26] })
    const trail = (p.sad + p.sleep) * 0.5
    k.tube([[0.1, 2.1, 0.5], [0.16, 2.42 - trail * 0.3, 0.34], [0.26, 2.54 - trail * 0.6, 0], [0.4 + wave(p, 0.03), 2.4 + wave(p, 0.04) - trail, -0.34]], 0.034, 0.022, punch)
    const jab = side === -1 ? p.strike : -p.strike * 0.3
    const pull = side === -1 ? p.wind : p.wind * 0.4
    const guard: V3 = side === 1 ? [0.56, 1.24, 0.84] : [0.52, 1.52, 0.94]
    const lead = side === -1 ? 1 : 0
    const fist = toward([guard[0], guard[1] + p.cast * 0.4 + wave(p, 0.02, side * 0.2), guard[2] + jab * 0.42 - pull * 0.26],
      [bowing, lead ? [0.02, 1.2, 0.72] : [0.02, 1.02, 0.68]], [p.sleep, [0.26, 1.3, 0.74]], [p.rest, [0.5, 1.02, 0.66]], [p.sad, [0.54, 0.82, 0.5]], [p.joy, lead ? [0.76, 2.22, 0.62] : [0.74, 1.7, 0.7]], [p.eat * (1 - lead), [0.2, 1.36 + p.eat * 0.06, 0.96]], [fourth, lead ? UPPERCUT : [0.5, 1.12, 0.62]])
    const elbow = toward([0.74, 1.04 + p.cast * 0.2, 0.42 + jab * 0.2], [fourth * lead, [0.6, 1.7, 0.78]], [p.joy, [0.84, 1.62, 0.36]], [bowing, [0.72, 1.06, 0.44]])
    k.limb([0.44, 1.4, 0.22], elbow, 0.13, 0.12, k.skin ? paleViolet : pearl)
    k.limb(elbow, fist, 0.12, 0.15, k.skin ? paleViolet : pearl)
    k.at({ pos: fist, rot: [-40 - (fourth * lead + p.joy) * 46, 0, 0] }, () => {
      k.ball([0, 0, 0.06], [0.27, 0.27, 0.29], k.skin ? clearGlass : punch)
      k.ball([-0.18, 0.08, 0.1], [0.12, 0.12, 0.17], k.skin ? clearGlass : punch)
      k.ring([0, 0, -0.16], 0.18, 0.06, gold, [90, 0, 0])
    })
  })
}

const azure = paint('#2f86c4', { gloss: 0.12 }, ([x, y, z]) => (y > 0.2 && Math.hypot(((x * 3 + 9) % 1) - 0.5, ((z * 3 + 9) % 1) - 0.5) < 0.2 ? sky : null))
const sky = paint('#8fd8ec')
const snow = paint('#fffaf0')
const apricot = paint('#f29a52', {}, ([, y, z]) => (y > 0.42 && z > 0 ? snow : null))
const sunray = paint('#ffd45e', { glow: true })
const sunfeather = paint('#ffc23d', { glow: true }, ([, y]) => (y > 0.3 ? ember : null))
const dullfeather = paint('#d79a3a', { contrast: 0.8 })
const ray = (length: number): V2[] => [[-0.1, 0], [-0.08, length * 0.45], [0, length], [0.08, length * 0.45], [0.1, 0]]
const flight = paint('#2f86c4', {}, ([x, y]) => {
  const reach = Math.hypot(x, y)
  if (reach < 0.42) return sky
  return Math.abs((Math.atan2(y, x) * 4.6 + 9) % 1) < 0.16 ? deep : reach > 1.02 ? snow : null
})
const deep = paint('#235a98')
// Bare gold shaft that ends in one small vane
const streamer = (length: number): V2[] => smooth([[-0.035, 0], [-0.035, length * 0.5], [-0.035, length - 0.42], [-0.13, length - 0.2], [0, length], [0.13, length - 0.2], [0.035, length - 0.42], [0.035, length * 0.5], [0.035, 0]], 3)
const vane = (length: number) => paint('#f6bd45', { gloss: 0.2 }, ([x, y]) => {
  const spot = Math.hypot(x, y - length + 0.2)
  return spot < 0.05 ? azure : spot < 0.095 ? snow : null
})
const train = ([[0, 1.72], [15, 1.42], [31, 1.06]] as const).map(([turn, length]) => ({ turn, outline: streamer(length), skin: vane(length) }))
const beak = paint('#3a3550', { gloss: 0.4 })
const beakLow = paint('#e8683f', { gloss: 0.3 })

const arc = (from: number, to: number, radius: number, cx: number): V2[] => Array.from({ length: 13 }, (_, i): V2 => {
  const turn = ((from + ((to - from) * i) / 12) * Math.PI) / 180
  return [cx + Math.cos(turn) * radius, Math.sin(turn) * radius]
})
const CRESCENT: V2[] = [...arc(48, 312, 0.7, 0), ...arc(294, 66, 0.57, 0.18)]
const STAR: V2[] = Array.from({ length: 8 }, (_, i): V2 => [Math.sin((i / 4) * Math.PI) * (i % 2 ? 0.045 : 0.15), Math.cos((i / 4) * Math.PI) * (i % 2 ? 0.045 : 0.15)])
const moonlight = paint('#f3f0ff', { glow: true })
const moonDull = paint('#a9adcf')
const nightHalo = (k: Rig, p: Pose, low: boolean) => {
  const [, singing] = beats(p)
  const light = low ? moonDull : moonlight
  k.at({ pos: [0, 0, -0.14], rot: [0, 0, -52], scale: 1 + singing * 0.14 + p.cast * 0.08 }, () => k.plate(CRESCENT, 0.09, light, { round: 0.03 }))
  for (const [turn, far, size] of [[-74, 0.94, 0.9], [-34, 0.96, 1], [8, 0.94, 0.8], [44, 0.98, 1.1]] as const) {
    k.at({ pos: [Math.sin((turn / 180) * Math.PI) * far, Math.cos((turn / 180) * Math.PI) * far, 0], scale: size * (1 + singing * 0.6) + wave(p, 0.14, turn / 90) }, () => k.plate(STAR, 0.05, light))
  }
}
const sunHalo = (k: Rig, p: Pose, low: boolean) => {
  const [tucked, singing] = beats(p)
  const [fold, reach] = [1 - tucked * 0.55 - p.sleep * 0.5 - p.sad * 0.3, 1 + singing * 0.34 + p.joy * 0.06]
  k.ring([0, 0, 0], 0.5 + p.cast * 0.05, 0.05, low ? dullfeather : sunray, [90, 0, 0])
  for (let i = 0; i < 16; i++) k.at({ rot: [0, 0, i * 22.5] }, () => k.plate(ray((i % 2 ? 0.26 : 0.46) * fold * reach), 0.03, low ? dullfeather : sunfeather, { pos: [0, 0.56 + p.cast * 0.06, 0] }))
}
const NOTES = [0.2, 0.42, 0.66].map((radius) => arc(-44, 44, radius, 0).map(([x, y]): V3 => [x, y, 0]))

// Kingfisher crowned by a halo of sun feathers, gold tail streaming
const halcyora: Creature = ownBow({
  id: 'halcyora', size: 0.98, gait: 'drift', head: { at: [0, 2.0, 0.35], r: 0.95 },
  build(k, p) {
    const [tucked, singing] = beats(p)
    const low = p.sleep + p.sad + tucked > 0
    const perch = p.sleep * 0.42 + p.rest * 0.4 + p.sad * 0.32 + p.eat * 0.36
    const lift = wave(p, 0.05) - perch - p.joy * 0.12 - p.walk * 0.07 + p.walk * wave(p, 0.08, 0.3)
    const closed = p.sleep + p.rest * 0.9 + p.sad * 0.8 + p.eat * 0.6 + tucked
    const beat = wave(p, 14, 0.1) + p.wind * 26 - p.strike * 30 + p.cast * 24 - p.hurt * 20 + singing * 44 + p.walk * wave(p, 26) + p.joy * (24 + wave(p, 22)) - closed * 58
    k.at({ pos: [0, 0.62 + lift, 0], rot: [p.strike * 12 - p.cast * 8 + p.walk * 12 - singing * 6 + p.sad * 6, 0, p.walk * wave(p, 3)] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.78, 0], [0.38, 0.5, 0.38], azure, [16, 0, 0])
        k.limb([0, 0.44, -0.14], [0, 0.22, -0.34], 0.24, 0.12, azure)
      })
      k.ball([0, 0.76, 0.14], [0.33, 0.46, 0.3], apricot, [12, 0, 0])
      k.both(() => {
        k.plate(smooth([[0, -0.1], [0.04, 0.16], [0.5, 0.54], [1.06, 0.66], [1.26, 0.4], [1.1, 0.26], [1.12, 0.04], [0.88, 0.0], [0.82, -0.22], [0.56, -0.18], [0.4, -0.34]]), 0.05, flight, { pos: [0.28, 0.98, -0.1], rot: [0, 34 - p.strike * 10 + closed * 34, beat - 14] })
        k.tube([[0.14, 0.36, 0.12], [0.15, 0.2, 0.22], [0.15, 0.12, 0.34]], 0.06, 0.04, beakLow)
        for (const [i, { turn, outline, skin }] of train.entries()) k.plate(outline, 0.05, skin, { pos: [0, 0.34, -0.36 - i * 0.02], rot: [24 + wave(p, 3, i * 0.1) + perch * 96 + p.walk * 22, 0, 180 + turn * (1 + p.cast * 0.35 + singing * 0.5 + p.joy * 0.3) + wave(p, 4, 0.1 * i)] })
      })
      k.plate(petal(0.62, 0.3), 0.05, flight, { pos: [0, 0.34, -0.32], rot: [30 + perch * 80, 0, 180] })
      k.at({ pos: [0, 1.42 - p.sad * 0.12 - p.sleep * 0.1, 0.02 - p.sad * 0.1], rot: [-6 - p.sad * 26 - p.sleep * 16 - tucked * 14, 0, wave(p, 4) + p.cast * 15 + p.joy * wave(p, 16) + p.sad * 14] }, () => (k.skin ? nightHalo : sunHalo)(k, p, low))
      const cock = tucked * 34 + p.sleep * 78 + p.rest * wave(p, 12)
      k.at({ pos: [0, 1.4 - tucked * 0.1 - p.sleep * 0.16 - p.sad * 0.08, 0.16], rot: [-8 + p.strike * 6 - p.cast * 16 + p.hurt * 10 + p.sleep * 16 + p.sad * 20 + (p.eat === 1 ? 26 : p.eat * 10) + tucked * 24 - singing * 10 - p.joy * 14, -16 + cock, 0] }, () => fisherHead(k, p))
    })
  },
})
function fisherHead(k: Rig, p: Pose) {
  const [, singing] = beats(p)
  const open = singing * 0.24 + (p.joy + (p.eat && p.eat < 1 ? 1 : 0)) * 0.12
  k.ball([0, 0.02, 0.06], [0.38, 0.36, 0.38], azure)
  k.wear([0, 0.04, 0.06], [0.38, 0.36, 0.38])
  for (const [x, tilt] of [[0, 0], [0.14, -22], [-0.14, 22]] as const) k.plate(petal(0.34, 0.16), 0.04, azure, { pos: [x, 0.3, -0.06], rot: [-34 - (p.sad + p.sleep) * 26 + (singing + p.joy) * 24, 0, tilt] })
  k.ball([0, -0.12, 0.18], [0.3, 0.22, 0.28], snow)
  k.both(() => {
    k.ball([0.22, -0.02, 0.2], [0.17, 0.12, 0.18], apricot)
    if (singing || p.joy === 1) k.line([[0.24, 0.08, 0.4], [0.3, 0.15, 0.35], [0.36, 0.09, 0.27]], '#1b1330', [0.8, 0, 1], 2)
    else k.eye([0.2, 0.1, 0.38], [0.6, 0.06, 1], [0.12, 0.14], { style: p.sad || p.rest ? 'calm' : 'round', iris: '#2c2350', dark: '#1b1330' })
  })
  k.at({ rot: [open * -60, 0, 0] }, () => k.cone([0, 0.0, 0.34], [0, 0.02, 1.26], 0.14, beak))
  k.cone([0, -0.08, 0.34], [0, -0.04 - p.cast * 0.14 - open, 1.12], 0.11, beakLow)
  if (p.eat) k.limb([-0.16, -0.02, 1.0], [0.18, 0.02, 0.98], 0.09, 0.05, root)
  // Three, and the sky starts again
  if (singing) k.at({ pos: [0, 0.06, 1.12], rot: [0, 214, 0] }, () => {
    for (const note of NOTES) k.tube(note, 0.05, 0.05, k.skin ? moonlight : sunray)
  })
}
const root = paint('#f2a76a', { grain: 0.1 })

export const LUMEN: Creature[] = [lampinch, lampincer, pharoclaw, prismite, prismantis, halcyora]
