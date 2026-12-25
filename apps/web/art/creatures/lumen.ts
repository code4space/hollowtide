import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, wave, type Creature, type Material, type Rig } from '../kit/rig.ts'

// Feather or fin outline growing up from its root
const petal = (length: number, width: number): V2[] => smooth([[-width * 0.18, 0], [-width * 0.5, length * 0.6], [-width * 0.32, length * 0.92], [0, length], [width * 0.32, length * 0.92], [width * 0.5, length * 0.6], [width * 0.18, 0]], 3)

const brass = paint('#d9a441', { gloss: 0.45 })
const oldBrass = paint('#a8762f', { gloss: 0.35 })
const flame = paint('#ffe58a', { glow: true })
const ember = paint('#ffb347', { glow: true })
const cream = paint('#fbe3c2')
const coral = paint('#e8794f', { gloss: 0.2 }, ([, y, z]) => (y < -0.45 && z > -0.6 ? cream : null))
const dusk = '#4a2436'

// Claw that points along z and opens like a beak
function pincer(k: Rig, open: number, skin: Material, tip: Material) {
  k.ball([0, 0, 0.08], [0.27, 0.32, 0.32], skin)
  k.at({ pos: [0, 0.08, 0.22], rot: [-open, 0, 0] }, () => k.tube([[0, 0.1, 0], [0, 0.18, 0.24], [0, 0.06, 0.5]], 0.19, 0.05, tip))
  k.at({ pos: [0, -0.12, 0.22], rot: [open * 0.6, 0, 0] }, () => k.tube([[0, -0.04, 0], [0, -0.08, 0.22], [0, 0.04, 0.42]], 0.14, 0.045, tip))
}

// Hermit crab at home in a small brass lantern
const lampinch: Creature = {
  id: 'lampinch', size: 0.82, head: { at: [0, 1.0, 0.5], r: 0.76 },
  build(k, p) {
    const hide = p.hurt * 0.16 + p.wind * 0.06
    k.at({ pos: [0, 0.5 - hide * 0.5, -0.3], rot: [-14 + wave(p, 1.5) + p.strike * 8, 0, wave(p, 2, 0.1) - 5] }, () => {
      k.box([0, 0.1, 0], [0.56, 0.12, 0.52], 0.08, brass)
      k.box([0, 0.66, 0], [0.4, 0.46, 0.38], 0.06, flame)
      k.both(() => {
        for (const z of [-0.4, 0.4]) k.limb([0.42, 0.2, z], [0.42, 1.12, z], 0.06, 0.06, oldBrass)
      })
      k.box([0, 0.66, 0], [0.46, 0.035, 0.44], 0.02, oldBrass)
      k.box([0, 1.16, 0], [0.54, 0.09, 0.5], 0.07, brass)
      k.cone([0, 1.16, 0], [0, 1.66, 0], 0.42, brass)
      k.ball([0, 1.52, 0], [0.13, 0.08, 0.13], oldBrass)
      k.ring([0, 1.76, 0], 0.17, 0.045, brass, [90, 0, 0])
    })
    k.ball([0, 0.52 - hide * 0.5, 0.36 - hide], [0.48, 0.34, 0.38], coral)
    k.both((side) => {
      const big = side === -1
      for (const [i, z] of [0.24, -0.08, -0.4].entries()) {
        const lift = big ? p.strike * 0.12 : p.wind * 0.1
        k.tube([[0.34, 0.42, z], [0.7, 0.46 + lift, z + 0.02 - i * 0.06], [0.86, 0.05, z + 0.06 - i * 0.1]], 0.1, 0.045, coral)
      }
      k.limb([0.17, 0.72 - hide, 0.5 - hide], [0.24, 1.12 - hide * 1.6, 0.66 - hide], 0.065, 0.06, coral)
      k.ball([0.25, 1.2 - hide * 1.6, 0.68 - hide], [0.18, 0.2, 0.17], cream)
      k.eye([0.27, 1.21 - hide * 1.6, 0.83 - hide], [0.28, 0.02, 1], [0.14, 0.165], { style: 'bold', iris: '#3f7f8c' })
      k.tube([[0.36, 0.44, 0.5], [0.64, 0.38, 0.64], [0.6, 0.42, 0.82]], 0.1, 0.1, coral)
      const reach = big ? p.strike * 0.3 : 0
      k.at({ pos: [big ? 0.6 : 0.56, (big ? 0.6 : 0.36) + p.cast * 0.42 + wave(p, 0.03, big ? 0 : 0.5), 0.84 + reach - hide], rot: [(big ? -38 : -10) - p.cast * 26 + reach * 90, -24, 0], scale: big ? 1.15 : 0.72 }, () => pincer(k, 16 + p.wind * 22 + p.cast * 14 - p.strike * 14, coral, cream))
    })
    k.line([[-0.12, 0.52, 0.74 - hide], [-0.04, 0.47, 0.76 - hide], [0.06, 0.47, 0.76 - hide], [0.14, 0.52, 0.74 - hide]], dusk)
  },
}

const sand = paint('#f4d6a6')
const shell = paint('#b8453a', { gloss: 0.3 }, ([x, y, z]) => (y < -0.4 ? sand : Math.hypot((Math.abs(x) - 0.45) * 1.4, z - 0.2) < 0.2 && y > 0.3 ? sand : null))
const limbRed = paint('#b8453a', { gloss: 0.3 })
const lens = paint('#fff0a8', { glow: true }, ([, y]) => (Math.abs((y * 3 + 9) % 1) < 0.22 ? ember : null))
const iron = paint('#435377', { gloss: 0.35 })

// Broad crab bearing a ship's lamp, one claw grown into a shield
const lampincer: Creature = {
  id: 'lampincer', size: 0.92, head: { at: [0, 1.02, 0.8], r: 0.8 },
  build(k, p) {
    const crouch = p.wind * 0.08 + p.hurt * 0.12
    const guard = wave(p, 0.03, 0.2)
    const rise = p.cast * 0.3 + p.strike * 0.04
    k.at({ pos: [0, 0.78 - crouch, -0.34], rot: [-12 + p.strike * 6, 0, 0] }, () => {
      k.box([0, 0.12, 0], [0.62, 0.14, 0.58], 0.12, iron)
      k.limb([0, 0.5, 0], [0, 0.78, 0], 0.46 + p.cast * 0.03, 0.46 + p.cast * 0.03, lens)
      for (const y of [0.3, 0.98]) k.ring([0, y, 0], 0.5, 0.055, iron)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.05
        k.limb([Math.sin(a) * 0.51, 0.24, Math.cos(a) * 0.51], [Math.sin(a) * 0.51, 1.0, Math.cos(a) * 0.51], 0.035, 0.035, iron)
      }
      k.limb([0, 1.02, 0], [0, 1.3, 0], 0.5, 0.2, brass)
      k.limb([0, 1.36, 0], [0, 1.48, 0], 0.15, 0.15, iron)
      k.limb([0, 1.54, 0], [0, 1.6, 0], 0.25, 0.12, brass)
      k.both(() => k.tube([[0.56, 0.9, 0], [0.64, 1.3, 0], [0.5, 1.64, 0], [0.26, 1.86, 0], [0, 1.92, 0]], 0.04, 0.04, brass))
    })
    k.soft(0.12, () => {
      k.ball([0, 0.62 - crouch, 0.2], [0.86, 0.36, 0.62], shell)
      k.ball([0, 0.68 - crouch, 0.5], [0.54, 0.28, 0.42], shell)
    })
    k.both((side) => {
      for (const [i, z] of [0.2, -0.16, -0.5].entries()) {
        const lift = side === -1 ? p.strike * 0.14 : p.wind * 0.12
        k.tube([[0.6, 0.5 - crouch, z], [1.02, 0.72 + lift - crouch, z - i * 0.08], [1.18, 0.05, z + 0.04 - i * 0.14]], 0.15, 0.06, limbRed)
      }
      k.limb([0.2, 0.86 - crouch, 0.72], [0.26, 1.14 - crouch, 0.84], 0.09, 0.08, limbRed)
      k.ball([0.27, 1.22 - crouch, 0.85], [0.18, 0.17, 0.16], sand)
      k.eye([0.29, 1.23 - crouch, 0.99], [0.28, 0, 1], [0.14, 0.14], { style: 'angry', iris: '#2f7f8f' })
      k.limb([0.1, 0.52 - crouch, 0.9], [0.14, 0.34 - crouch, 0.96], 0.08, 0.05, sand)
    })
    k.tube([[0.7, 0.5, 0.44], [1.0, 0.46, 0.68], [0.86, 0.42, 0.9]], 0.14, 0.12, limbRed)
    k.at({ pos: [0.82, 0.42 + rise * 0.7 + guard, 0.96], rot: [-12 - p.cast * 30, -30, 0], scale: 0.84 }, () => pincer(k, 16 + p.wind * 10 + p.cast * 10, limbRed, sand))
    k.tube([[-0.7, 0.62, 0.44], [-1.08, 0.64, 0.62], [-0.98, 0.8 - guard, 0.88]], 0.18, 0.2, limbRed)
    k.at({ pos: [-0.94, 0.98 - guard + rise, 0.94 + p.strike * 0.34], rot: [-62 + p.strike * 44 - p.cast * 8, 14, 0], scale: 1.7 }, () => {
      pincer(k, 13 + p.wind * 20 + p.cast * 12 - p.strike * 12, limbRed, sand)
      for (const [x, y] of [[0.12, 0.1], [-0.1, 0.02], [0.06, -0.14]] as const) k.cone([x, y, 0.32], [x * 1.3, y * 1.3, 0.43], 0.06, brass)
    })
  },
}

const chalk = paint('#f1e6d2', {}, ([x, y, z]) => (Math.abs(((Math.atan2(x, z) / (Math.PI * 2) + y * 1.7 + 4) % 1) - 0.5) < 0.17 ? navy : null))
const navy = paint('#2f6f86')
const reef = paint('#8f8790', { grain: 0.14 }, ([x, y, z]) => (y > 0.5 + Math.sin(x * 7 + z * 5) * 0.16 ? weed : null))
const weed = paint('#5f9a78', { grain: 0.1 })
const crust = paint('#a08f8e', { grain: 0.12 })
const rust = paint('#a4413f', { gloss: 0.2, grain: 0.05 }, ([, y, z]) => (y < -0.45 && z > -0.5 ? sand : null))
const door = paint('#4a2f3c')

// Ancient hermit crab, lighthouse for a shell, claws like harbour gates
const pharoclaw: Creature = {
  id: 'pharoclaw', size: 1, head: { at: [0, 1.12, 0.85], r: 0.88 },
  build(k, p) {
    const crouch = p.wind * 0.06 + p.hurt * 0.1
    const guard = wave(p, 0.03, 0.2)
    k.at({ pos: [0, 0.7 - crouch, -0.42], rot: [-5 + p.strike * 5, 0, -2] }, () => {
      k.box([0, 0.2, 0], [0.86, 0.3, 0.74], 0.24, reef, [0, 18, 4])
      k.box([0.12, 0.46, 0.04], [0.62, 0.2, 0.58], 0.18, reef, [0, -14, -4])
      k.limb([0, 0.6, 0], [0, 1.9, 0], 0.58, 0.39, chalk)
      k.box([0.13, 0.8, 0.5], [0.13, 0.22, 0.08], 0.05, door, [-6, 14, 0])
      for (const [x, y, z] of [[0.33, 1.28, 0.33], [-0.06, 1.62, 0.4], [-0.22, 1.2, -0.43]] as const) k.box([x, y, z], [0.06, 0.09, 0.06], 0.02, flame, [0, (Math.atan2(x, z) * 180) / Math.PI, 0])
      k.box([0, 2.2, 0], [0.54, 0.06, 0.54], 0.05, iron, [0, 22, 0])
      k.ring([0, 2.42, 0], 0.5, 0.03, iron)
      k.limb([0, 2.46, 0], [0, 2.8, 0], 0.34 + p.cast * 0.05 + wave(p, 0.012), 0.34 + p.cast * 0.05, lens)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.1
        k.limb([Math.sin(a) * 0.38, 2.24, Math.cos(a) * 0.38], [Math.sin(a) * 0.38, 2.94, Math.cos(a) * 0.38], 0.026, 0.026, iron)
      }
      k.limb([0, 3.0, 0], [0, 3.16, 0], 0.42, 0.18, brass)
      k.cone([0, 3.24, 0], [0, 3.58, 0], 0.09, brass)
    })
    k.soft(0.12, () => {
      k.ball([0, 0.6 - crouch, 0.24], [0.94, 0.38, 0.64], rust)
      k.ball([0, 0.68 - crouch, 0.6], [0.58, 0.3, 0.42], rust)
    })
    k.both((side) => {
      for (const [i, z] of [0.24, -0.2, -0.6].entries()) {
        const lift = side === -1 ? p.strike * 0.12 : p.wind * 0.1
        k.limb([0.66, 0.5 - crouch, z], [1.16, 0.78 + lift - crouch, z - i * 0.08], 0.19, 0.17, rust)
        k.limb([1.16, 0.78 + lift - crouch, z - i * 0.08], [1.34, 0.06, z + 0.04 - i * 0.14], 0.17, 0.07, crust)
      }
      k.limb([0.22, 0.86 - crouch, 0.84], [0.28, 1.12 - crouch, 0.96], 0.11, 0.1, rust)
      k.ball([0.3, 1.2 - crouch, 0.97], [0.21, 0.2, 0.18], sand)
      k.eye([0.32, 1.18 - crouch, 1.13], [0.28, -0.02, 1], [0.16, 0.16], { style: 'calm', iris: '#d98a2b' })
      k.box([0.3, 1.39 - crouch, 0.98], [0.23, 0.07, 0.19], 0.05, crust, [16, 10, -12])
      for (const [x, drop] of [[0.08, 0.3], [0.24, 0.22]] as const) k.tube([[x, 0.56 - crouch, 0.96], [x * 1.1, 0.4 - crouch, 1.04], [x * 1.2 + wave(p, 0.02, x), 0.4 - drop - crouch, 1.0]], 0.08, 0.04, sand)
    })
    k.both((side) => {
      const lead = side === -1
      const swing = lead ? p.strike : -p.strike * 0.2
      const raise = p.cast * 0.3 + (lead ? -guard : guard)
      k.tube([[0.78, 0.6, 0.3], [1.3, 0.58, 0.34], [1.42, 0.82 + raise * 0.6, 0.56]], 0.23, 0.24, rust)
      k.at({ pos: [1.4 - swing * 0.2, 1.0 + raise, 0.66 + swing * 0.5], rot: [-66 + swing * 50 - p.cast * 8 + p.wind * 6, 12, 0], scale: lead ? 2 : 1.75 }, () => {
        pincer(k, 13 + p.wind * 18 + p.cast * 14 - swing * 11, crust, sand)
        k.ball([0, 0.04, 0.02], [0.3, 0.28, 0.25], rust)
        for (const [x, y, r] of [[0.14, 0.12, 0.07], [-0.08, -0.04, 0.06], [0.08, -0.16, 0.05]] as const) k.cone([x, y, 0.26], [x * 1.4, y * 1.4, 0.42], r, sand)
      })
    })
  },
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

// Bead-eyed shrimp fry with a rainbow it cannot yet control
const prismite: Creature = {
  id: 'prismite', size: 0.78, head: { at: [0, 0.98, 0.35], r: 0.72 },
  build(k, p) {
    const curl = wave(p, 3) + p.strike * 14 - p.wind * 8
    for (const [y, z, r, tip] of [[0.62, -0.04, 0.38, 0], [0.54, -0.3, 0.34, 10], [0.48, -0.54, 0.29, 30], [0.56, -0.76, 0.23, 62]] as const) k.ball([0, y, z], [r, r, r * 0.66], tip > 20 ? tailPrawn : prawn, [tip, 0, 0])
    k.at({ pos: [0, 0.7, -0.84], rot: [-14 + curl, 0, 0] }, () => {
      for (const [i, color] of spectrum.entries()) {
        const turn = (2.5 - i) * (24 + p.cast * 7 + wave(p, 1.5))
        k.plate(petal(0.78 - Math.abs(i - 2.5) * 0.05, 0.32), 0.04, fin(color), { pos: [0, 0, -0.02 * i], rot: [0, 0, turn] })
      }
      k.ball([0, 0.06, 0.04], [0.15, 0.15, 0.11], rosy)
    })
    k.soft(0.1, () => {
      k.ball([0, 0.78, 0.22], [0.42, 0.42, 0.4], prawn)
      k.ball([0, 0.76, 0.48], [0.31, 0.27, 0.24], prawn)
    })
    k.cone([0, 1.04, 0.42], [0, 1.22, 0.78], 0.13, rosy)
    k.both((side) => {
      const jab = side === 1 ? p.strike : p.strike * 0.3
      for (const z of [0.2, 0, -0.22]) k.tube([[0.2, 0.36, z], [0.34, 0.2, z + 0.03], [0.34, 0.03, z + 0.08]], 0.06, 0.035, blush)
      k.limb([0.22, 0.96, 0.44], [0.29, 1.16, 0.54], 0.08, 0.08, prawn)
      k.ball([0.31, 1.22, 0.57], [0.19, 0.21, 0.18], bead)
      k.eye([0.33, 1.25, 0.735], [0.3, 0.1, 1], [0.12, 0.14], { style: 'dot', dark: '#1d1742' })
      k.limb([0.3, 0.56, 0.4], [0.28, 0.42, 0.62 + jab * 0.2], 0.08, 0.07, blush)
      k.ball([0.18, 0.48 + jab * 0.16 + wave(p, 0.02) + p.cast * 0.1, 0.74 + jab * 0.3], [0.15, 0.16, 0.15], glove)
      k.tube([[0.14, 0.9, 0.64], [0.36, 0.98, 0.82], [0.66, 0.92 + wave(p, 0.03), 0.7], [0.92, 0.72 + wave(p, 0.05, 0.1), 0.44]], 0.035, 0.022, rosy)
    })
    k.line([[-0.1, 0.8, 0.72], [-0.03, 0.75, 0.74], [0.05, 0.75, 0.74], [0.12, 0.8, 0.72]], dusk)
  },
}

const plate = (color: string, belly = -0.35) => paint(color, { gloss: 0.3 }, ([, y, z]) => (y < belly ? pearl : z < -0.62 ? gold : null))
const gold = paint('#f2c55a', { gloss: 0.3 })
const tide = ['#3fb8a4', '#3fa0d0', '#5f7fe0', '#8f6fe0', '#c76fc8']
const chest = paint('#fbeee0', { gloss: 0.3 }, ([, y]) => (Math.abs((y * 3 + 9) % 1) < 0.2 ? blush : null))
const helm = paint('#2fa595', { gloss: 0.35 }, ([, y, z]) => (y < -0.25 && z > 0 ? pearl : null))
const punch = paint('#e2504f', { gloss: 0.45 })
const shoulder = paint('#3fa0d0', { gloss: 0.35 }, ([, y]) => (y < -0.3 ? gold : null))
const crest: V2[] = [[-0.42, -0.06], [-0.5, 0.3], [-0.26, 0.2], [-0.16, 0.4], [0.04, 0.22], [0.2, 0.32], [0.4, 0.02], [0.3, -0.1]]
const banded = paint('#fff6df', {}, ([, y]) => (y > 0.62 ? punch : null))

// Mantis shrimp risen into a boxer's guard, colour over its whole back
const prismantis: Creature = {
  id: 'prismantis', size: 0.93, head: { at: [0, 1.95, 0.5], r: 0.78 },
  build(k, p) {
    const bob = wave(p, 0.04)
    const curl = wave(p, 3) + p.strike * 10 - p.wind * 6
    for (const [i, [y, z, r]] of ([[0.62, 0.06, 0.4], [0.48, -0.26, 0.4], [0.44, -0.56, 0.37], [0.5, -0.86, 0.33], [0.66, -1.1, 0.28]] as const).entries()) k.ball([0, y, z], [r * 1.05, r, 0.27], plate(tide[i]!, i < 3 ? -0.35 : -2), [i * 6 - 6, 0, 0])
    k.at({ pos: [0, 0.76, -1.2], rot: [-16 + curl, 0, 0] }, () => {
      for (const [i, color] of [...spectrum, '#ee6fb0'].entries()) k.plate(petal(1.12 - Math.abs(i - 3) * 0.07, 0.42), 0.05, fin(color), { pos: [0, 0, -0.02 * i], rot: [0, 0, (3 - i) * (24 + p.cast * 5 + wave(p, 1.2))] })
      k.ball([0, 0.08, 0.05], [0.18, 0.18, 0.12], gold)
    })
    k.both((side) => {
      for (const [i, z] of [0.16, -0.12, -0.4, -0.68].entries()) k.tube([[0.3, 0.4, z], [0.56, 0.36, z + 0.04], [0.6, 0.04, z + 0.1 + (i % 2 ? 1 : -1) * side * p.strike * 0.08]], 0.09, 0.04, blush)
    })
    k.at({ pos: [0, bob - 0.08, p.strike * 0.12] }, () => {
      k.tube([[0, 0.72, 0.1], [0, 1.1, 0.22], [0, 1.5, 0.26]], 0.38, 0.3, chest)
      k.ball([0, 1.26, -0.02], [0.44, 0.56, 0.3], plate('#2fa595'), [14, 0, 0])
      k.both(() => k.ball([0.42, 1.46, 0.16], [0.24, 0.22, 0.26], shoulder, [0, 0, -24]))
      k.soft(0.1, () => {
        k.ball([0, 1.86, 0.28], [0.32, 0.3, 0.36], helm)
        k.ball([0, 1.74, 0.58], [0.21, 0.19, 0.24], helm)
      })
      k.plate(crest, 0.06, gold, { pos: [0, 2.12, 0.22], rot: [0, -90, 0] })
      k.both(() => k.tube([[0.07, 1.62, 0.76], [0.09, 1.5, 0.82], [0.07 + wave(p, 0.01), 1.4, 0.78]], 0.05, 0.035, blush))
      k.both((side) => {
        k.limb([0.18, 1.96, 0.46], [0.3, 2.14, 0.6], 0.08, 0.08, helm)
        k.ball([0.33, 2.2, 0.62], [0.18, 0.21, 0.18], banded, [8, 0, -14])
        k.eye([0.35, 2.17, 0.79], [0.16, 0, 1], [0.14, 0.15], { style: 'angry', iris: '#3f8fd0' })
        k.plate(petal(0.44, 0.24), 0.05, gold, { pos: [0.18, 1.72, 0.56], rot: [-10, 30, -104 + wave(p, 4) - p.hurt * 16] })
        k.tube([[0.1, 2.1, 0.5], [0.16, 2.42, 0.34], [0.26, 2.54, 0], [0.4 + wave(p, 0.03), 2.4 + wave(p, 0.04), -0.34]], 0.034, 0.022, punch)
        const jab = side === -1 ? p.strike : -p.strike * 0.3
        const pull = side === -1 ? p.wind : p.wind * 0.4
        const guard: V3 = side === 1 ? [0.56, 1.24, 0.84] : [0.52, 1.52, 0.94]
        const fist: V3 = [guard[0], guard[1] + p.cast * 0.4 + wave(p, 0.02, side * 0.2), guard[2] + jab * 0.42 - pull * 0.26]
        const elbow: V3 = [0.74, 1.04 + p.cast * 0.2, 0.42 + jab * 0.2]
        k.limb([0.44, 1.4, 0.22], elbow, 0.13, 0.12, pearl)
        k.limb(elbow, fist, 0.12, 0.15, pearl)
        k.at({ pos: fist, rot: [-40, 0, 0] }, () => {
          k.ball([0, 0, 0.06], [0.27, 0.27, 0.29], punch)
          k.ball([-0.18, 0.08, 0.1], [0.12, 0.12, 0.17], punch)
          k.ring([0, 0, -0.16], 0.18, 0.06, gold, [90, 0, 0])
        })
      })
    })
  },
}

const azure = paint('#2f86c4', { gloss: 0.12 }, ([x, y, z]) => (y > 0.2 && Math.hypot(((x * 3 + 9) % 1) - 0.5, ((z * 3 + 9) % 1) - 0.5) < 0.2 ? sky : null))
const sky = paint('#8fd8ec')
const snow = paint('#fffaf0')
const apricot = paint('#f29a52', {}, ([, y, z]) => (y > 0.42 && z > 0 ? snow : null))
const sunray = paint('#ffd45e', { glow: true })
const sunfeather = paint('#ffc23d', { glow: true }, ([, y]) => (y > 0.3 ? ember : null))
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

// Kingfisher crowned by a halo of sun feathers, gold tail streaming
const halcyora: Creature = {
  id: 'halcyora', size: 0.98, head: { at: [0, 2.0, 0.35], r: 0.95 },
  build(k, p) {
    const lift = wave(p, 0.05)
    const beat = wave(p, 14, 0.1) + p.wind * 26 - p.strike * 30 + p.cast * 24 - p.hurt * 20
    k.at({ pos: [0, 0.62 + lift, 0], rot: [p.strike * 12 - p.cast * 8, 0, 0] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.78, 0], [0.38, 0.5, 0.38], azure, [16, 0, 0])
        k.limb([0, 0.44, -0.14], [0, 0.22, -0.34], 0.24, 0.12, azure)
      })
      k.ball([0, 0.76, 0.14], [0.33, 0.46, 0.3], apricot, [12, 0, 0])
      k.both(() => {
        k.plate(smooth([[0, -0.1], [0.04, 0.16], [0.5, 0.54], [1.06, 0.66], [1.26, 0.4], [1.1, 0.26], [1.12, 0.04], [0.88, 0.0], [0.82, -0.22], [0.56, -0.18], [0.4, -0.34]]), 0.05, flight, { pos: [0.28, 0.98, -0.1], rot: [0, 34 - p.strike * 10, beat - 14] })
        k.tube([[0.14, 0.36, 0.12], [0.15, 0.2, 0.22], [0.15, 0.12, 0.34]], 0.06, 0.04, beakLow)
        for (const [i, { turn, outline, skin }] of train.entries()) k.plate(outline, 0.05, skin, { pos: [0, 0.34, -0.36 - i * 0.02], rot: [24 + wave(p, 3, i * 0.1), 0, 180 + turn * (1 + p.cast * 0.35) + wave(p, 4, 0.1 * i)] })
      })
      k.plate(petal(0.62, 0.3), 0.05, flight, { pos: [0, 0.34, -0.32], rot: [30, 0, 180] })
      k.at({ pos: [0, 1.42, 0.02], rot: [-6, 0, wave(p, 4) + p.cast * 15] }, () => {
        k.ring([0, 0, 0], 0.5 + p.cast * 0.05, 0.05, sunray, [90, 0, 0])
        for (let i = 0; i < 16; i++) k.at({ rot: [0, 0, i * 22.5] }, () => k.plate(ray(i % 2 ? 0.26 : 0.46), 0.03, sunfeather, { pos: [0, 0.56 + p.cast * 0.06, 0] }))
      })
      k.at({ pos: [0, 1.4, 0.16], rot: [-8 + p.strike * 6 - p.cast * 16 + p.hurt * 10, -16, 0] }, () => {
        k.ball([0, 0.02, 0.06], [0.38, 0.36, 0.38], azure)
        for (const [x, tilt] of [[0, 0], [0.14, -22], [-0.14, 22]] as const) k.plate(petal(0.34, 0.16), 0.04, azure, { pos: [x, 0.3, -0.06], rot: [-34, 0, tilt] })
        k.ball([0, -0.12, 0.18], [0.3, 0.22, 0.28], snow)
        k.both(() => {
          k.ball([0.22, -0.02, 0.2], [0.17, 0.12, 0.18], apricot)
          k.eye([0.2, 0.1, 0.38], [0.6, 0.06, 1], [0.12, 0.14], { style: 'round', iris: '#2c2350', dark: '#1b1330' })
        })
        k.cone([0, 0.0, 0.34], [0, 0.02, 1.26], 0.14, beak)
        k.cone([0, -0.08, 0.34], [0, -0.04 - p.cast * 0.14, 1.12], 0.11, beakLow)
      })
    })
  },
}

export const LUMEN: Creature[] = [lampinch, lampincer, pharoclaw, prismite, prismantis, halcyora]
