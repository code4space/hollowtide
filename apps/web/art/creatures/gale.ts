import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { steady } from './stone.ts'

const cream = paint('#f5e6bd')
const gold = paint('#f0b94d')
const coral = paint('#e4574f')
const ink = '#2c3350'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
// Part of a circle that faces the viewer, from its lowest point
const arcPath = ([x, y, z]: V3, radius: number, from: number, sweep: number, count = 16) => steps(count).map((t): V3 => {
  const turn = ((from + t * sweep) * TAU) / 360
  return [x + Math.sin(turn) * radius, y - Math.cos(turn) * radius, z]
})
// An eye shut with pleasure
const smiling = (k: Rig, [x, y, z]: V3, wide: number, tint = ink) => k.line([[x - wide, y - wide * 0.3, z], [x - wide * 0.4, y + wide * 0.35, z], [x + wide * 0.4, y + wide * 0.35, z], [x + wide, y - wide * 0.3, z]], tint, [0.35, 0.1, 1])

type Puff = [x: number, y: number, z: number, size: number]

const ribbon = (k: Rig, line: V2[], width: number, material: Material, place: { pos?: V3; rot?: V3 } = {}) => {
  const last = line.length - 1
  const half = (i: number) => (width / 2) * (1 - (i / last) * 0.55)
  const left = line.map(([x, y], i): V2 => [x - half(i), y])
  const right = line.map(([x, y], i): V2 => [x + half(i), y])
  const [endX, endY] = line[last]!
  k.plate([...left, [endX, endY + width * 0.7], ...right.reverse()], 0.03, material, place)
}

const kiteBack = paint('#3f9f95', {}, ([x, y, z]) => {
  if (Math.abs(x) < 0.05 || Math.abs(y - 0.12) < 0.04) return cream
  if (x + Math.abs(y - 0.1) * 0.95 > 0.9) return gold
  if (z > 0) return y > 0.12 ? kiteLight : null
  const spot = Math.hypot(x - 0.36, y - 0.36)
  return spot < 0.09 ? ink2 : spot < 0.17 ? gold : y < 0.12 ? kiteDark : null
})
const ink2 = paint('#1f4560')
const kiteLight = paint('#7ccdbb')
const kiteDark = paint('#2c7580')
const kiteBelly = paint('#eef4e2')
const paperRed = paint('#d92f34')
const paperCream = paint('#fff3d8')

const FOLDS = [[-0.16, -0.06], [-0.055, 0.055], [0.06, 0.16]] as const
// Festival bow, folded like a small fan
export function paperBow(k: Rig) {
  k.both(() => FOLDS.forEach(([from, to], i) => k.plate([[0, 0], [0.29, from], [0.32, (from + to) / 2], [0.29, to]], 0.05, i % 2 ? paperCream : paperRed, { pos: [0, 0, i % 2 ? 0.02 : 0] })))
  k.ball([0, 0, 0.02], 0.07, gold)
}
function tailBow(k: Rig) {
  if (k.skin) return paperBow(k)
  k.both(() => k.plate([[0, 0], [0.25, 0.14], [0.21, 0], [0.25, -0.14]], 0.05, coral))
  k.ball([0, 0, 0], 0.075, coral)
}

const LOOP: V3 = [0.05, 1.42, -0.2]
// String it is not on: hanging, lying in a heap, or drawn round a loop
function kiteTail(p: Pose, lift: number, pitch: number): V3[] {
  if (p.special === 0.5) return arcPath([0.24, 1.36, -0.1], 0.86, 172, -168, 9)
  if (p.special === 1) return [...arcPath(LOOP, 1.12, 0, 352), [-0.1, 0.12, -0.1]]
  const angle = (pitch * Math.PI) / 180
  const heap = Math.min(1, p.sleep + p.sad + p.rest)
  return Array.from({ length: 8 }, (_, i): V3 => {
    const [x, y, z] = [
      Math.sin(i * 0.95) * 0.17 + wave(p, (0.035 + p.joy * 0.05) * i, i * 0.1), lift - Math.cos(angle) - i * (0.12 - p.joy * 0.07 - p.walk * 0.05), -Math.sin(angle) - i * (0.07 + p.strike * 0.08 + p.walk * 0.11),
    ]
    const fallen = heap * Math.max(0, 0.07 - y)
    const coil = Math.min(0.34, fallen * 1.6)
    return [x + Math.sin(i * 1.5) * coil, y + fallen + (i % 2) * coil * 0.3, z + Math.cos(i * 1.5) * coil]
  })
}

// Young ray shaped like a paper kite, ribbon tail and all
const kitelet: Creature = {
  id: 'kitelet', size: 0.86, gait: 'drift', head: { at: [0, 2.08, 0.1], r: 0.62 },
  build(k, p) {
    const over = p.special === 0.5
    const proud = p.special === 1
    const lift = 1.6 + wave(p, 0.06) + p.wind * 0.1 - p.sleep * 0.52 - p.sad * 0.34 - p.rest * 0.3 - p.eat * 0.12
    const pitch = p.view === 'front' ? -26 + p.strike * 26 - p.wind * 14 + p.hurt * 10 + p.walk * 14 + p.sad * 22 + p.sleep * 10 : -8 + p.strike * 6 + p.wind * 4 + p.hurt * 10
    const flap = 13 + wave(p, 9) - p.strike * 12 + p.wind * 22 - p.cast * 14 + p.sleep * 44 + p.sad * 34 + p.rest * 18 + p.walk * wave(p, 10) - p.joy * 16 - p.special * 10
    const lean = wave(p, 3, 0.2) + p.walk * wave(p, 9) + p.rest * 15 - p.sleep * 9 + p.joy * 9
    const flight: { pos: V3; rot: V3 } = over ? { pos: [-0.36, 1.92, 0], rot: [-12, 0, 142] } : proud ? { pos: [0.05, 1.5, 0], rot: [-8, 0, -7] } : { pos: [0, lift, 0], rot: [pitch, 0, lean] }
    k.at(flight, () => {
      k.both(() => {
        k.at({ rot: [0, flap, 0] }, () => k.plate([[0, 0.98], [0.3, 0.72], [1.02, 0.14], [0.5, -0.3], [0.2, -0.66], [0, -1]], 0.05, kiteBack, { round: 0.03 }))
        if (proud) smiling(k, [0.19, 0.5, 0.33], 0.12)
        else k.eye([0.19, 0.5, 0.3], [0.35, 0.12, 1], 0.135, { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#2f8f8a', look: [0, p.sad * -0.6 + p.rest * 0.5] })
        k.tube([[0.17, 0.76, 0.16], [0.29, 0.92, 0.17], [0.26, 1.04, 0.27]], 0.1, 0.07, gold)
      })
      k.soft(0.16, () => {
        k.ball([0, 0.46, 0.17], [0.41, 0.4, 0.2], kiteBelly)
        k.limb([0, 0.2, 0.14], [0, -0.7, 0.05], 0.18, 0.05, kiteBelly)
      })
      k.line([[-0.1, 0.3, 0.31], [-0.04, 0.26, 0.32], [0.04, 0.26, 0.32], [0.1, 0.3, 0.31]], ink)
      if (p.joy || p.special) k.ball([0, 0.27, 0.35], [0.08, 0.06, 0.04], laugh)
      k.wear([0, 0.5, 0.06], [0.42, 0.36, 0.3])
    })
    const tail = kiteTail(p, lift, pitch)
    k.tube(tail, 0.045, 0.03, cream)
    // One bow for each thing it has outrun
    const bows = proud ? [[3, 0.9], [6, 1], [9, 1], [12, 0.9]] : over ? [[2, 1], [5, 0.9], [8, 0.8]] : [[2, 1], [4, 0.85], [6, 0.7]]
    for (const [i, size] of bows as V2[]) k.at({ pos: tail[i], rot: [0, 0, wave(p, 16, i * 0.1) + (p.special ? 70 - i * 24 : 0)], scale: size }, () => tailBow(k))
  },
}

const laugh = paint('#8f3046')

const dart = paint('#2f8f9c', {}, ([x, y]) => (y < -0.3 ? kiteBelly : Math.abs(x) < 0.16 && y > 0.5 ? cream : null))
const dartDark = paint('#22566f')
const racing = paint('#3ba3a6', {}, ([x, y, z]) => {
  if (z > 0.02) return kiteBelly
  const across = x + y * 0.96
  if (across > 0.62) return dartDark
  return Math.abs(across - 0.42) < 0.09 ? cream : Math.abs(across - 0.18) < 0.07 ? coral : Math.abs(across + 0.02) < 0.05 ? cream : null
})

const lobe = paint('#2f8f9c', {}, ([, y]) => (y > 0.24 ? gold : null))
const sprat = paint('#c9dbe8', { gloss: 0.4 })
const sprayFin = paint('#8fd0e6')
const draught = paint('#e2f6f2', { glow: true })

// Caught in the middle of a boast
const flyingFish = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.ball([0, 0, 0], [0.09, 0.09, 0.22], sprat)
  k.plate([[0, 0.02], [0.13, 0.14], [0.06, 0], [0.13, -0.14], [0, -0.02]], 0.03, sprayFin, { pos: [0, 0, -0.2], rot: [0, 90, 0] })
  k.both(() => k.plate([[0, 0.06], [0.28, 0.14], [0.2, -0.06], [0, -0.06]], 0.03, sprayFin, { pos: [0.06, 0.03, 0.02], rot: [60, 0, 20] }))
})
// The air it leaves behind, wound like a screw
function slipstream(k: Rig) {
  for (const [from, look] of [[0, cream], [120, coral], [240, draught]] as const) k.tube(steps(20).map((t): V3 => {
    const turn = ((from + t * 420) * TAU) / 360
    const wide = 1 - t * 0.62
    return [Math.cos(turn) * wide, Math.sin(turn) * wide, -0.35 - t * 1.7]
    }), 0.07, 0.015, look)
}

// Racing ray, wings swept back like a dart
const gustray: Creature = {
  id: 'gustray', size: 0.92, gait: 'drift', head: { at: [0, 0.98, 0.9], r: 0.58 },
  build(k, p) {
    const away = p.view === 'back'
    const stretching = p.special === 0.5
    const rolling = p.special === 1
    const landed = p.sleep * 0.86 + p.rest * 0.72 + p.sad * 0.26 + (stretching ? 0.34 : 0)
    const flap = 16 + wave(p, 10) + p.wind * 24 - p.strike * 26 + p.cast * 18 + p.walk * wave(p, 22) - p.sleep * 6 - p.sad * 30 - p.rest * 4 + p.joy * 14
    const level = 1 - p.sleep * 0.9 - p.rest * 0.6
    const pitch = ((away ? -40 : 20) + p.strike * (away ? -14 : 6) + p.hurt * (away ? -10 : 22)) * level - p.joy * 8 + (rolling ? (away ? 26 : -14) : 0)
    const roll = ((away ? 14 : -14) * (1 - p.strike * 0.4) + p.hurt * 10) * level + p.walk * wave(p, 10, 0.25) + (rolling ? 118 : 0)
    const droop = p.sleep * 0.24 + p.rest * 0.18 + p.sad * 0.2
    if (rolling) k.at({ pos: [0, 1.15, 0], rot: [pitch, 0, 0] }, () => slipstream(k))
    k.at({ pos: [0, 1.15 + wave(p, 0.06) * level - landed, p.strike * 0.2], rot: [pitch, 0, roll] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.02, 0.3], [0.36, 0.24, 0.62], dart)
        k.ball([0, 0.07, 0.78], [0.4, 0.25, 0.32], dart)
        k.limb([0, 0, 0], [0, 0.04, -0.85], 0.22, 0.07, dart)
      })
      k.both((side) => {
        // One wing up and one across, the way runners do it
        const lift = stretching ? (side === (away ? -1 : 1) ? 74 : -22) : rolling ? 10 : flap
        const tip = p.sleep * -14 - p.rest * 10
        k.at({ pos: [0.08, 0, 0.1], rot: [0, 0, lift] }, () => {
          k.plate([[0, 0.62], [0.72, 0.1], [0.72, -0.5], [0.3, -0.42], [0, -0.75]], 0.06, racing, { rot: [90, 0, 0], round: 0.03 })
          k.at({ pos: [0.7, 0, 0], rot: [0, 0, lift * 0.7 + tip] }, () => k.at({ pos: [-0.7, 0, 0] }, () =>
            k.plate([[0.68, 0.13], [1.05, -0.22], [1.5, -1.0], [1.0, -0.66], [0.68, -0.52]], 0.05, racing, { rot: [90, 0, 0], round: 0.03 })))
        })
        k.eye([0.27, 0.2, 0.96], [0.6, 0.45, 1], [0.15, 0.13], { style: p.sad || p.rest ? 'calm' : 'angry', iris: '#ffcf4a' })
        k.plate([[0, 0], [0.16, 0.05], [0.2, 0.3], [0.1, 0.54], [0, 0.3]], 0.05, lobe, { pos: [0.2, 0.04, 0.94], rot: [72, 0, 0], round: 0.03 })
      })
      k.line([[-0.14, 0.0, 1.08], [0, -0.03, 1.12], [0.14, 0.0, 1.08]], ink)
      if (p.eat) flyingFish(k, p.eat < 1 ? [0, 0.1, 1.42] : [0, 0.02, 1.2], p.eat < 1 ? [0, 24, 30] : [0, 180, 0])
      const whip = [0, 1, 2, 3].map((i): V3 => [wave(p, (0.05 + p.joy * 0.08) * i, i * 0.1), 0.05 + i * i * (0.03 - droop * 0.2) - i * droop * 0.3, -0.8 - i * 0.32])
      k.tube(whip, 0.08, 0.03, dartDark)
      k.at({ pos: whip[3] }, () => k.both(() => k.plate([[0, 0.08], [0.24, -0.16], [0.3, -0.5], [0.04, -0.2]], 0.04, coral, { rot: [70, 0, 0] })))
      if (k.skin) k.at({ pos: whip[2], rot: [76, 0, 0], scale: 0.9 }, () => paperBow(k))
      k.wear([0, 0.09, 0.72], [0.41, 0.29, 0.36], [-6, 0, 0])
    })
  },
}

const night = paint('#27304e', { gloss: 0.12 }, ([x, y, z]) => (z < -0.3 && Math.abs(x) < 0.09 && Math.sin(y * 11) > 0.1 ? teal : null))
const teal = paint('#2fb3a8')
const storm = paint('#5d5f8c')
const stormPuff = paint('#9a9cc4', {}, ([, y]) => (y < -0.1 ? storm : null))
const bolt = paint('#ffe066', { glow: true })
const zigzag = (x: number) => Math.abs(((x * 2.6) % 1) - 0.5) * 0.26
const mantle = paint('#232b48', {}, ([x, y, z]) => {
  const rim = y - (x < 0.8 ? 0.6 + x * 0.1 : 0.68 - (x - 0.8) * 0.42)
  if (rim > -0.09) return teal
  if (z > 0) return y < -0.34 + x * 0.3 ? tealDeep : null
  if (Math.hypot(x - 0.45, (y - 0.42) * 1.6) < 0.17) return teal
  const vein = Math.abs(rim + 0.42 - zigzag(x)) < 0.03 || Math.abs(rim + 0.7 - zigzag(x + 0.2)) < 0.028
  return vein && x > 0.2 ? teal : null
})
const tealDeep = paint('#23606f')
const lobeDark = paint('#27304e', {}, ([, y]) => (y > 0.26 ? teal : null))
const pennant = paint('#e4574f', {}, ([, y]) => (y < -1.1 ? cream : null))

const paperKite = (color: string) => paint(color, {}, ([x, y]) => (Math.abs(x) < 0.025 || Math.abs(y - 0.04) < 0.025 ? cream : null))
const SMALL_KITES = ['#ffd84f', '#7ccdbb', '#f08a5c', '#7ccdbb', '#ffd84f'].map(paperKite)
// Strung from one pennant to the other
function kiteRow(k: Rig, p: Pose, from: V3, to: V3) {
  const hang = steps(6).map((t): V3 => [from[0] + (to[0] - from[0]) * t, from[1] - Math.sin(t * Math.PI) * 0.3 + wave(p, 0.04, t), from[2] + 0.06])
  k.tube(hang, 0.022, 0.022, cream)
  SMALL_KITES.forEach((look, i) => k.at({ pos: hang[i + 1], rot: [0, 0, wave(p, 10, i * 0.17) + (i - 2) * 9] }, () => {
    k.plate([[0, 0.22], [0.19, 0.04], [0, -0.28], [-0.19, 0.04]], 0.04, look)
    k.tube([[0, -0.28, 0], [0.05, -0.4, 0], [-0.03, -0.5, 0]], 0.02, 0.012, coral)
  }))
}

// Vast rearing manta with a thundercloud held to its belly
const stormanta: Creature = {
  id: 'stormanta', size: 1, gait: 'drift', head: { at: [0, 2.2, 0.16], r: 0.72 },
  build(k, p) {
    const dipping = p.special === 0.5
    const leading = p.special === 1
    const still = 1 - p.sleep * 0.7
    const lift = 1.7 + wave(p, 0.05) + p.wind * 0.08 - p.sleep * 0.16 - p.sad * 0.1 - p.rest * 0.08 + (leading ? 0.1 : 0)
    const beat = wave(p, 8) * still + p.wind * 22 - p.strike * 34 - p.cast * 14 + p.walk * wave(p, 16) + p.sleep * 46 + p.sad * 30 + p.rest * 26 - p.joy * 8 - (leading ? 16 : 0)
    // One wing low, to the young one under it
    const bank = 5 + wave(p, 2, 0.25) + p.walk * wave(p, 6, 0.1) - p.rest * 13 + (dipping ? 21 : leading ? -8 : 0)
    k.at({ pos: [0, lift, 0], rot: [p.view === 'front' ? -20 + p.strike * 18 - p.wind * 8 + p.sleep * 12 + p.sad * 10 : -6 + p.wind * 6, 0, bank] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.48, 0.08], [0.62, 0.36, 0.28], night)
        k.ball([0, 0, 0.02], [0.52, 0.72, 0.22], night)
        k.limb([0, -0.5, 0], [0, -1.05, -0.04], 0.18, 0.06, night)
      })
      k.both((side) => {
        k.at({ rot: [0, 6 + beat * 0.4, 0] }, () => {
          k.plate([[0, 0.62], [0.8, 0.7], [0.8, -0.34], [0.4, -0.64], [0, -0.95]], 0.07, mantle, { round: 0.03 })
          k.at({ pos: [0.78, 0, 0], rot: [0, 10 + beat, 0] }, () => k.at({ pos: [-0.78, 0, 0] }, () => {
            k.plate([[0.77, 0.7], [1.3, 0.46], [1.3, 0], [1.05, -0.16], [0.77, -0.36]], 0.06, mantle, { round: 0.03 })
            k.at({ pos: [1.28, 0, 0], rot: [0, 12 + beat, 0] }, () => k.at({ pos: [-1.28, 0, 0] }, () => {
              k.plate([[1.27, 0.47], [1.6, 0.3], [1.9, -0.1], [1.6, 0], [1.27, 0]], 0.05, mantle, { round: 0.03 })
              const flow = Array.from({ length: 10 }, (_, i): V2 => [Math.sin(i * 0.8 - p.t * Math.PI * 2 + (side === 1 ? 0 : 1.4)) * 0.028 * i - i * 0.035, -i * 0.165])
              const pull = leading ? -17 : p.joy * 24 - p.walk * 8
              ribbon(k, flow.map(([x, y]): V2 => [x, y * (dipping ? 0.8 : 1)]), 0.17, pennant, { pos: [1.8, 0, -0.02], rot: [-14 - p.strike * 34 - p.walk * 24, 0, pull] })
            }))
          }))
        })
        k.eye([0.42, 0.52, 0.33], [0.6, 0, 1], [0.155, 0.145], { style: p.sad || p.rest || p.special ? 'calm' : 'angry', iris: '#ffd84f' })
        k.at({ pos: [0.42, 0.68, 0.16], rot: [20 - p.strike * 10 + p.sad * 40 + p.sleep * 34, 0, -14 + wave(p, 5, 0.1) + p.joy * 14] }, () =>
          k.plate([[-0.14, -0.05], [0.12, -0.05], [0.2, 0.2], [0.16, 0.44], [0.02, 0.52], [0.02, 0.24]], 0.08, lobeDark, { round: 0.04 }))
      })
      const whip = Array.from({ length: 5 }, (_, i): V3 => [wave(p, 0.03 * i, i * 0.1), -0.95 - i * 0.2, -0.04 - i * 0.05])
      k.tube(whip, 0.07, 0.025, night)
      k.plate([[0, 0.14], [0.13, -0.04], [0, -0.26], [-0.13, -0.04]], 0.05, teal, { pos: whip[4] })
      k.line([[-0.26, 0.42, 0.36], [-0.12, 0.35, 0.38], [0.12, 0.35, 0.38], [0.26, 0.42, 0.36]], '#8fe0d2')
      k.soft(0.05, () => {
        const puffs: Puff[] = [[0, 0.02, 0.2, 0.29], [0.32, -0.04, 0.15, 0.23], [-0.32, -0.02, 0.15, 0.23], [0.2, -0.3, 0.16, 0.23], [-0.2, -0.28, 0.18, 0.24], [0, -0.48, 0.12, 0.2]]
        puffs.forEach(([x, y, z, size], i) => k.ball([x, y + wave(p, 0.02, i * 0.2), z], size * (1 + p.cast * 0.15 + p.sleep * p.breath * 0.12), stormPuff))
      })
      if (p.sad) for (const [x, y] of [[-0.3, -0.72], [-0.08, -0.98], [0.14, -0.76], [0.32, -0.96], [-0.24, -1.22], [0.2, -1.26]] as const) k.limb([x, y, 0.2], [x, y - 0.13, 0.2], 0.022, 0.045, rain)
      if (leading) kiteRow(k, p, [1.36, -1.34, 0.3], [-1.36, -1.34, 0.3])
      if (k.skin) for (const [i, size] of [[1, 0.95], [2, 0.8], [3, 0.65]] as const) k.at({ pos: whip[i], rot: [0, 0, wave(p, 12, i * 0.15)], scale: size }, () => paperBow(k))
      k.wear([0, 0.52, 0.1], [0.55, 0.34, 0.3])
      // Asleep, the thunder is as well
      if (p.sleep) return
      const flash = 1.1 + p.cast * 0.7 + p.strike * 0.3 - p.sad * 0.45
      const fork = ([[0.02, 0.1], [0.16, 0.1], [0.07, -0.1], [0.17, -0.1], [-0.08, -0.46], [-0.01, -0.2], [-0.1, -0.2]] as V2[]).map(([x, y]): V2 => [x * flash, y * flash])
      k.plate(fork, 0.05, bolt, { pos: [0.18, -0.46, 0.34], round: 0.01 })
      k.plate(fork.map(([x, y]): V2 => [-x * 0.75, y * 0.75]), 0.05, bolt, { pos: [-0.24, -0.44, 0.34], round: 0.01 })
    })
  },
}

const fleece = paint('#f3f4f7', { shade: '#5a6fc0' }, ([, y]) => (y < -0.38 ? fleeceShade : null))
const fleeceShade = paint('#bccdea', { shade: '#5a6fc0' })
const lambskin = paint('#6d7fb5')
const lambEar = paint('#f2b8a6')
const hoof = paint('#3d4675', { gloss: 0.3 })
const brass = paint('#f2b441', { gloss: 0.45 })

const bell = (k: Rig, size: number, swing: number, pos: V3) => k.at({ pos, rot: [0, 0, swing], scale: size }, () => {
  k.limb([0, 0, 0], [0, -0.16, 0], 0.08, 0.14, brass)
  k.ring([0, -0.24, 0], 0.13, 0.045, brass)
  k.ball([0, -0.31, 0], 0.06, hoof)
})

const heavyFleece = paint('#a6b1d2', { shade: '#4a55a8' }, ([, y]) => (y < -0.3 ? heavyShade : null))
const heavyShade = paint('#7f8cbc', { shade: '#4a55a8' })
const sprout = paint('#58b368')
const sproutLight = paint('#a6dc6c')
const RAINBOW = ['#f2726f', '#ffb657', '#ffe37a', '#7fd0a0', '#7aa8f0'].map((color) => paint(color))
// A short piece of it, caught in the wool
function rainbow(k: Rig, radius: number) {
  RAINBOW.forEach((look, i) => k.tube(steps(7).map((t): V3 => {
    const turn = 0.12 + t * 2.7
    return [Math.cos(turn) * (radius - i * 0.075), Math.sin(turn) * (radius - i * 0.075), 0]
    }), 0.045, 0.045, look))
}
// One drop, and what came up where it fell
function hiccup(k: Rig, p: Pose) {
  k.ball([0.1, 0.3, 0.36], [0.1, 0.12, 0.1], rain)
  k.cone([0.1, 0.36, 0.36], [0.1, 0.6, 0.36], 0.085, rain)
  k.at({ pos: [0.44, 0.08, 0.2], rot: [0, 0, wave(p, 4)] }, () => {
    k.tube([[0, 0, 0], [0.02, 0.18, 0], [0, 0.32, 0]], 0.035, 0.03, sprout)
    k.both(() => k.plate([[0, 0], [0.12, 0.13], [0.28, 0.14], [0.2, 0.01]], 0.05, sproutLight, { pos: [0, 0.3, 0] }))
  })
}

// Lamb whose fleece is a small fair-weather cloud
const cumulamb: Creature = {
  id: 'cumulamb', size: 0.84, head: { at: [0, 1.36, 0.82], r: 0.62 },
  build(k, p) {
    const holding = p.special === 0.5
    const proud = p.special === 1
    const lying = p.sleep || p.rest
    const puff = 1 + p.cast * 0.12 + p.breath * 0.03 - p.hurt * 0.08 + p.joy * 0.05 - p.sad * 0.04 + (holding ? 0.2 : proud ? -0.05 : 0)
    const wool = holding || p.sad ? heavyFleece : fleece
    const lift = 0.2 + wave(p, 0.05) * (1 - p.sleep) + p.wind * 0.06 - p.sleep * 0.52 - p.rest * 0.46 + p.joy * 0.14 + (proud ? 0.46 : 0)
    if (proud) hiccup(k, p)
    k.at({ pos: [0, lift, 0], rot: [proud ? -14 : 0, 0, 0] }, () => {
      const cloud: Puff[] = [
        [0, 0.95, 0.18, 0.5], [0.46, 0.8, 0.12, 0.34], [-0.46, 0.8, 0.12, 0.34], [0.52, 0.8, -0.4, 0.36], [-0.52, 0.8, -0.4, 0.36],
        [0, 1.3, -0.2, 0.46], [0.32, 1.2, -0.48, 0.3], [-0.3, 1.16, -0.5, 0.32], [0.06, 1.7, -0.32, 0.29], [-0.2, 1.52, -0.42, 0.24], [0, 0.84, -0.78, 0.38],
      ]
      k.soft(0.05, () => cloud.forEach(([x, y, z, size]) => k.ball([x, y, z], [size * puff, size * puff * 0.9, size * puff], wool)))
      k.ball([0.1, 0.98, -1.32 - wave(p, 0.03)], [0.2, 0.15, 0.2], fleece)
      k.ball([0, 1.14 + wave(p, 0.03, 0.3), -1.66], [0.12, 0.09, 0.12], fleece)
      const face: { pos: V3; rot: V3 } = { pos: [0, 1.22 - p.sad * 0.1 - p.sleep * 0.16, 0.76], rot: [p.strike * 24 - p.wind * 12 + wave(p, 2) - (proud ? 16 : 0), 0, wave(p, 3, 0.2) + p.rest * 10 + p.sleep * 9] }
      k.at(face, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.34, 0.33, 0.31], lambskin)
          k.ball([0, -0.14, 0.24], [0.2, 0.16, 0.18], lambskin)
          if (holding) k.both(() => k.ball([0.2, -0.12, 0.2], [0.17, 0.16, 0.15], lambskin))
        })
        k.soft(0.04, () => {
          k.ball([0, 0.32, 0], [0.22, 0.18, 0.22], fleece)
          k.ball([0.2, 0.24, -0.06], 0.15, fleece)
          k.ball([-0.2, 0.24, -0.06], 0.15, fleece)
        })
        k.both(() => {
          if (proud) smiling(k, [0.17, 0.04, 0.32], 0.09, '#1d2350')
          else k.eye([0.17, 0.03, 0.27], [0.45, 0.05, 1], 0.12, { style: p.rest ? 'calm' : 'round', iris: '#2f4f9f', look: [0, p.sad * -0.5 + (holding ? 0.4 : 0)] })
          k.at({ pos: [0.27, 0.08, -0.02], rot: [10, 10, -28 + wave(p, 8, 0.1) - p.hurt * 30 + p.cast * 30 - p.sad * 24 - p.sleep * 26 + p.joy * 26 + (proud ? 62 : holding ? 20 : 0)] }, () => {
            k.plate([[0, 0.08], [0.24, 0.1], [0.42, -0.02], [0.26, -0.13], [0, -0.08]], 0.07, lambskin, { round: 0.03 })
            k.plate([[0.08, 0.02], [0.24, 0.04], [0.34, -0.02], [0.24, -0.07], [0.08, -0.04]], 0.05, lambEar, { pos: [0, 0, 0.045] })
          })
        })
        k.ball([0, -0.08, 0.41], [0.06, 0.04, 0.04], hoof)
        if (proud) k.ball([0, -0.22, 0.37], [0.07, 0.07, 0.05], laugh)
        else if (!holding) k.line([[-0.07, -0.2, 0.41], [0, -0.23, 0.42], [0.07, -0.2, 0.41]], ink)
      })
      k.ring([0, 0.9, 0.64], 0.21, 0.045, coral, [55, 0, 0])
      bell(k, 1, wave(p, 14) * (1 - p.sleep) + p.strike * 20 + p.joy * 26 + (proud ? 40 : 0), [0, 0.76 + (lying ? 0.1 : 0), 0.88 + (lying ? 0.14 : 0)])
      k.both((side) => {
        const kick = wave(p, 0.05, side * 0.25) + p.strike * 0.18 * side
        if (lying) k.limb([0.26, 0.52, 0.3], [0.28, 0.48, 0.62], 0.09, 0.085, hoof)
        else for (const [z, reach] of [[0.22, kick + (proud ? 0.2 : 0)], [-0.42, -kick - (proud ? 0.2 : 0)]] as const) {
          k.limb([0.24, 0.5, z], [0.24, 0.17, z + 0.1 + reach], 0.1, 0.06, lambskin)
          k.limb([0.24, 0.13, z + 0.11 + reach], [0.24, 0.07, z + 0.13 + reach], 0.065, 0.085, hoof)
        }
      })
      if (k.skin) k.at({ pos: [0.16, 1.14, -0.6], rot: [0, 58, 0] }, () => rainbow(k, 0.68))
      k.at(face, () => k.wear([0, 0.06, -0.02], [0.33, 0.36, 0.32]))
    })
  },
}

const ramskin = paint('#44507f')
const blaze = paint('#d9dfee')
const raincloud = paint('#8e96c4', { shade: '#1f2060' }, ([, y]) => (y < -0.2 ? rainShade : null))
const rainShade = paint('#555c93', { shade: '#1f2060' })
const rain = paint('#7fd4f5', { glow: true })
const spiral = paint('#efe3c8', { gloss: 0.2 }, ([, y]) => (y < 0.3 ? spiralBand : null))
const spiralBand = paint('#5fa7b8', { gloss: 0.2 })

const stormFleece = paint('#5d6496', { shade: '#1f2060' }, ([, y]) => (y < -0.2 ? stormShade : null))
const stormShade = paint('#3a4076', { shade: '#1f2060' })
const rinsed = paint('#c6cfec', { shade: '#5a64a8' }, ([, y]) => (y < -0.35 ? raincloud : null))
const tin = paint('#a9b6c9', { gloss: 0.5 }, ([, y]) => (Math.abs(y - 0.72) < 0.05 ? tinDark : null))
const tinDark = paint('#6a7690', { gloss: 0.4 })
const fullPail = paint('#4fb4dc', { gloss: 0.6 })
// Filled to the line, and not a drop beside it
function pail(k: Rig, pos: V3) {
  k.at({ pos }, () => {
    k.limb([0, 0.08, 0], [0, 0.44, 0], 0.2, 0.26, tin)
    k.ring([0, 0.5, 0], 0.28, 0.035, tinDark)
    k.ball([0, 0.5, 0], [0.27, 0.05, 0.27], fullPail)
    for (const [x, z] of [[0, 0], [0.12, 0.06], [-0.12, 0.05], [0.05, -0.12], [-0.06, 0.13]] as const) k.limb([x, 0.52, z], [x, 1.2, z], 0.03, 0.03, rain)
    k.ball([0, 1.26, -0.04], [0.32, 0.22, 0.3], rinsed)
  })
}

// Calm ram mantled in a raincloud, horns like weather spirals
const nimbaram: Creature = {
  id: 'nimbaram', size: 0.96, head: { at: [0, 2.12, 0.72], r: 0.82 },
  build(k, p) {
    const step = p.strike * 0.22 - p.wind * 0.12
    const gathering = p.special === 0.5
    const pouring = p.special === 1
    const lying = p.sleep || p.rest
    const swell = 1 + p.cast * 0.1 + p.breath * 0.03 - p.hurt * 0.06 + p.joy * 0.04 - p.sad * 0.06 + (gathering ? 0.1 : pouring ? -0.06 : 0)
    const wool = gathering || p.sad ? stormFleece : pouring || p.joy ? rinsed : raincloud
    // Everything but the legs, which fold away under it
    const down: V3 = [0, -p.sleep * 0.7 - p.rest * 0.62, 0]
    k.at({ pos: down }, () => k.soft(0.12, () => {
      k.ball([0, 1.12, -0.15], [0.38, 0.4, 0.66], ramskin)
      k.limb([0, 1.25, 0.32], [0, 1.85, 0.58], 0.3, 0.22, ramskin)
    }))
    const cloud: Puff[] = [
      [0, 1.42, 0.3, 0.44], [0.4, 1.32, 0.12, 0.34], [-0.4, 1.32, 0.12, 0.34], [0.48, 1.24, -0.36, 0.36], [-0.48, 1.24, -0.36, 0.36],
      [0, 1.6, -0.12, 0.42], [0.2, 1.62, -0.55, 0.34], [-0.24, 1.56, -0.6, 0.32], [0.3, 1.18, -0.86, 0.34], [-0.3, 1.18, -0.86, 0.34], [0, 1.28, -1.16, 0.3],
    ]
    steady(k, p, nimbaram.head, () => k.at({ pos: down }, () => k.soft(0.05, () => cloud.forEach(([x, y, z, size], i) => k.ball([x, y + wave(p, 0.015, i * 0.17), z], [size * swell, size * swell * 0.86, size * swell], wool)))))
    if (pouring) pail(k, [0.78, 0, 0.42])
    const drops: V3[] = [[0.52, 0, 0], [-0.52, 0.3, -0.1], [0.46, 0.6, -0.6], [-0.46, 0.75, -0.6], [0.14, 0.4, -1.05], [-0.2, 0.1, -1.15], [0.66, 0.45, -0.3], [0.02, 0.2, 0.5], [-0.42, 0.55, 0.3], [0.5, 0.8, 0.26]]
    if (!lying && !p.special) for (const [x, start, z] of drops) {
      const y = 0.92 - ((start + p.t + p.cast * 0.3) % 1) * 0.72
      k.limb([x, y, z], [x, y - 0.12 - p.cast * 0.12, z], 0.022, 0.048, rain)
    }
    k.both((side) => {
      if (lying) k.tube([[0.26, 0.3, 0.3], [0.3, 0.14, 0.74], [0.28, 0.12, 0.9]], 0.12, 0.1, hoof)
      else for (const [z, reach] of [[0.32, step * side], [-0.62, -step * side]] as const) {
        k.limb([0.23, 0.95, z], [0.23, 0.5, z - 0.05 + reach * 0.5], 0.15, 0.085, ramskin)
        k.limb([0.23, 0.5, z - 0.05 + reach * 0.5], [0.23, 0.14, z + reach], 0.085, 0.07, ramskin)
        k.limb([0.23, 0.12, z + 0.02 + reach], [0.23, 0.04, z + 0.04 + reach], 0.085, 0.115, hoof)
      }
    })
    const face: { pos: V3; rot: V3 } = {
      pos: [0, 1.98 + down[1] - p.sleep * 0.2, 0.66 + p.sleep * 0.06],
      rot: [4 + p.strike * 30 - p.wind * 14 + wave(p, 2) - p.hurt * 8 + (gathering ? 18 : pouring ? 12 : 0), pouring ? 34 : 0, p.rest * 7],
    }
    k.at(face, () => {
      k.soft(0.1, () => {
        k.ball([0, 0, 0], [0.28, 0.27, 0.28], ramskin)
        k.limb([0, -0.04, 0.12], [0, -0.22, 0.42], 0.2, 0.14, blaze)
      })
      k.soft(0.04, () => {
        k.ball([0, 0.24, 0.02], [0.2, 0.15, 0.2], raincloud)
        k.ball([0.13, 0.2, 0.08], 0.12, raincloud)
        k.ball([-0.13, 0.2, 0.08], 0.12, raincloud)
      })
      k.both(() => {
        const horn = Array.from({ length: 15 }, (_, i): V3 => {
          const angle = 2.5 - i * 0.6
          const reach = 0.42 * (1 - i / 17)
          return [0.56 + Math.cos(angle) * reach, 0.1 + Math.sin(angle) * reach, 0.02 + i * 0.012]
        })
        k.at({ rot: [0, 16, 0] }, () => k.tube(horn, 0.13, 0.05, spiral))
        k.eye([0.2, 0.03, 0.23], [0.6, 0, 1], [0.13, 0.13], { style: 'calm', iris: '#4fb4dc', look: [0, p.sad * -0.5] })
      })
      k.ball([0, -0.2, 0.55], [0.08, 0.05, 0.05], hoof)
      k.line([[-0.08, -0.32, 0.52], [0, -0.34, 0.54], [0.08, -0.32, 0.52]], ink)
    })
    k.at({ pos: down }, () => bell(k, 1.15, wave(p, 8) * (1 - p.sleep) + p.strike * 14 + p.joy * 18, [0, 1.36, 0.84]))
    if (k.skin) steady(k, p, nimbaram.head, () => k.at({ pos: [0.1, 1.36 + down[1], -0.5], rot: [0, 58, 4] }, () => rainbow(k, 0.72)))
    k.at(face, () => k.wear([0, 0.06, 0.02], [0.3, 0.3, 0.31]))
  },
}

const hide = paint('#2f6f9f', { gloss: 0.2 }, ([x, y, z]) => (y > 0.45 && Math.sin(x * 8 + 1) * Math.sin(z * 9) > 0.62 ? hidePale : null))
const hidePale = paint('#8fc6d8')
const chin = paint('#2f6f9f', {}, ([, y]) => (y < -0.1 ? hidePale : null))
const pleat = paint('#a9dccb')
const pleatDeep = paint('#4d9aa3')
const wood = paint('#a8623c', { gloss: 0.15 })
const paddle: V2[] = [[0, 2.12], [0.34, 2.04], [0.62, 1.76], [0.7, 1.3], [0.56, 0.78], [0.3, 0.34], [0.14, 0]]
const board = (width: number): V2[] => [...paddle.map(([x, y]): V2 => [x * width, y * (0.5 + width / 2)]), ...paddle.slice(1).reverse().map(([x, y]): V2 => [-x * width, y * (0.5 + width / 2)])]

const straw = paint('#f2d489', { grain: 0.1 })
const knitted = paint('#e4574f', { grain: 0.1 })
const pearl = paint('#fff8ec', { gloss: 0.6 })
function boater(k: Rig, pos: V3, rot: V3) {
  k.at({ pos, rot }, () => {
    k.ball([0, 0, 0], [0.3, 0.035, 0.3], straw)
    k.limb([0, 0.02, 0], [0, 0.1, 0], 0.17, 0.17, straw)
    k.ring([0, 0.07, 0], 0.165, 0.035, coral)
  })
}
const GLOVE: V2[] = [[-0.08, -0.16], [0.08, -0.16], [0.1, 0.02], [0.2, 0.06], [0.18, 0.13], [0.09, 0.12], [0.07, 0.26], [-0.07, 0.26], [-0.1, 0.1]]
const lostGlove = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.plate(GLOVE, 0.07, knitted, { round: 0.04 })
  k.box([0, -0.18, 0], [0.1, 0.045, 0.05], 0.02, straw)
})
const letter = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.box([0, 0, 0], [0.18, 0.12, 0.015], 0.01, pearl)
  k.line([[-0.17, 0.11, 0.03], [0, -0.01, 0.03], [0.17, 0.11, 0.03]], '#8a7a90')
})

// Small flying whale, throat pleated like a pair of bellows
const bellowhale: Creature = {
  id: 'bellowhale', size: 0.94, gait: 'drift', head: { at: [0, 1.48, 0.8], r: 0.86 },
  build(k, p) {
    const inhaling = p.special === 0.5
    const blowing = p.special === 1
    const open = 25 + wave(p, 7) + p.wind * 22 - p.strike * 17 + p.cast * 16 - p.hurt * 8 + p.sleep * wave(p, -9) - p.sad * 13 - p.rest * 6 + p.joy * 10 + (inhaling ? 27 : blowing ? -20 : 0)
    const lift = 1 + wave(p, 0.05, 0.2) - p.sleep * 0.5 - p.rest * 0.46 - p.sad * 0.2 - (blowing ? 0.24 : 0)
    // Takes back the kit's lean, which pushes its nose out of the picture
    const level = p.sleep * -10 - p.eat * 13 - p.sad * 6
    const back = p.eat * 0.24 + (inhaling ? 0.34 : 0) - p.sleep * 0.02
    k.at({ pos: [0, lift, -0.85 - back], rot: [p.strike * 4 - p.wind * 6 - 4 + level, 0, wave(p, 5, 0.1) * p.walk] }, () => {
      const leaf = (share: number, build: () => void) => k.at({ rot: [open * (0.3 - share), 0, 0] }, build)
      leaf(1, () => {
        k.soft(0.18, () => {
          k.ball([0, 0.16, 1.5], [0.66, 0.42, 0.66], hide)
          k.ball([0, 0.2, 0.95], [0.58, 0.44, 0.7], hide)
          k.limb([0, 0.16, 0.6], [0, 0.06, 0], 0.32, 0.2, hide)
        })
        k.plate(board(1.05), 0.04, wood, { rot: [90, 0, 0], round: 0.03 })
        k.both(() => {
          k.eye([0.5, 0.2, 1.93], [0.62, 0.05, 1], [0.15, 0.17], { style: p.sad || p.rest ? 'calm' : blowing ? 'round' : 'bold', iris: '#a8672c', look: [0, p.sad * -0.5] })
          for (const [x, z] of [[0.3, 2.13], [0.62, 1.86], [0.75, 1.4], [0.64, 0.92], [0.42, 0.5]] as const) k.ball([x, 0, z], 0.05, brass)
        })
        k.limb([0, 0.55, 1.05], [0, 0.8, 0.96], 0.15, 0.1, brass)
        k.ring([0, 0.83, 0.95], 0.1, 0.05, brass, [-18, 0, 0])
        if (k.skin) k.both(() => [[0.34, 0.44], [0.52, 0.72], [0.62, 1], [0.67, 1.28], [0.66, 1.56]].forEach(([x, z]) => k.ball([x!, 0.13, z!], 0.062, pearl)))
        k.wear([0, 0.2, 1.52], [0.64, 0.4, 0.62], [-4, 0, 0])
        if (blowing) k.soft(0.05, () => [[0, 1.0, 0.92, 0.17], [0.14, 1.2, 0.86, 0.22], [-0.16, 1.34, 0.8, 0.22], [0.1, 1.56, 0.74, 0.24], [-0.22, 1.66, 0.62, 0.18]].forEach(([x, y, z, size]) => k.ball([x!, y!, z!], size!, fleece)))
        const gust = blowing ? 0 : Math.max(p.strike, p.cast)
        if (gust) k.soft(0.05, () => {
          k.ball([0, 1.02, 0.9], 0.15 * gust, fleece)
          k.ball([0.13, 1.22, 0.84], 0.19 * gust, fleece)
          k.ball([-0.12, 1.36, 0.76], 0.17 * gust, fleece)
        })
      })
      for (const [share, width, skin] of [[0.86, 0.88, pleatDeep], [0.72, 1, pleat], [0.58, 0.88, pleatDeep], [0.44, 1, pleat], [0.3, 0.88, pleatDeep], [0.17, 1, pleat]] as const) {
        leaf(share, () => k.plate(board(width), 0.02, skin, { rot: [90, 0, 0], round: 0.035 }))
      }
      leaf(0, () => {
        k.plate(board(1.05), 0.04, wood, { rot: [90, 0, 0], round: 0.03 })
        k.soft(0.18, () => {
          k.ball([0, -0.04, 1.35], [0.62, 0.24, 0.68], chin)
          k.limb([0, -0.02, 0.9], [0, 0, 0], 0.26, 0.18, chin)
        })
        k.both(() => k.at({ pos: [0.56, -0.04, 1.0], rot: [0, 0, wave(p, 16) * (1 - p.sleep) + 4 + p.wind * 30 - p.strike * 40 + p.sleep * 22 + p.rest * 8] }, () =>
          k.plate([[0, 0.2], [0.44, 0.18], [0.92, -0.34], [0.46, -0.24], [0, -0.22]], 0.07, hide, { rot: [24, 18, -8], round: 0.03 })))
      })
      k.at({ rot: [wave(p, 9, 0.35) + 34 + p.strike * 10 - p.sleep * 18 - p.rest * 30 - p.sad * 40 + p.walk * wave(p, 12) + p.joy * 14, 0, 0] }, () => {
        k.limb([0, 0, 0.12], [0, 0, -0.42], 0.2, 0.13, hide)
        k.at({ pos: [0, 0, -0.42], rot: [26 + wave(p, 9, 0.5), 0, 0] }, () => {
          k.limb([0, 0, 0], [0, 0, -0.34], 0.13, 0.09, hide)
          k.both(() => k.plate([[0, 0.12], [0.34, 0.02], [0.72, -0.42], [0.36, -0.34], [0, -0.16]], 0.07, hide, { pos: [0, 0, -0.34], rot: [90, 0, 14], round: 0.03 }))
        })
      })
    })
    // Everybody's hats: going in, and handed back
    if (inhaling) {
      boater(k, [0.72, 1.62, 1.1], [52, 0, -30])
      lostGlove(k, [0.12, 1.2, 1.3], [0, 0, 60])
      letter(k, [0.95, 1.02, 0.95], [0, 20, 24])
    }
    if (blowing) {
      boater(k, [0.5, 2.44, 0.1], [-24, 0, -22])
      lostGlove(k, [-0.7, 2.2, 0.3], [0, 0, 34])
      letter(k, [0.92, 1.92, 0.2], [0, 16, -20])
    }
  },
}

const seam = paint('#262c46')
const iron = paint('#59648a', { gloss: 0.35 }, ([, y]) => (y < -0.45 ? ironDark : null))
const ironDark = paint('#39415f', { gloss: 0.35 })
const copper = paint('#d2763f', { gloss: 0.4 })
const verdigris = paint('#5fb8a0', { gloss: 0.3 })
const blade = paint('#4a547a', { gloss: 0.3 }, ([x, y]) => (Math.abs(x) < 0.03 ? seam : y < -0.62 ? verdigris : null))
const arc = paint('#ffe066', { glow: true })

// Giant iron weathercock with a tail of copper arrows
const vanegloria: Creature = {
  id: 'vanegloria', size: 1, gait: 'drift', head: { at: [0, 3.06, 0.62], r: 0.7 },
  build(k, p) {
    const gathered = p.special === 0.5
    const pointing = p.special === 1
    const turn = wave(p, 5) - p.wind * 14 + p.strike * 10 + p.walk * wave(p, 16)
    const crouch = p.sleep * 0.3 + p.rest * 0.24 + p.sad * 0.12 + p.joy * 0.2
    // How wide and how high the tail stands
    const fan = 25 + p.wind * 3 - p.hurt * 6 - p.sleep * 16 - p.sad * 14 - p.rest * 9 - (gathered ? 19 : 0)
    const drop = p.sleep * 74 + p.sad * 56 + p.rest * 40 + p.joy * 24 + (gathered ? 34 : 0)
    const talon = (angles: number[], reach: number) => angles.forEach((angle) => k.at({ rot: [0, angle, 0] }, () => k.tube([[0, 0, 0.02], [0, 0.03, reach], [0, -0.16, reach * 1.5]], 0.085, 0.03, copper)))
    k.ball([0, 0.16, 0], [0.22, 0.19, 0.22], ironDark)
    for (const angle of [20, 110, 200, 290]) k.at({ rot: [0, angle + turn * -1.5 + p.cast * 45, 0] }, () => {
      k.limb([0, 0.14, 0], [0, 0.14, 0.64], 0.05, 0.05, ironDark)
      k.plate([[0, 0.34], [0.17, 0], [-0.17, 0]], 0.05, copper, { pos: [0, 0.14, 0.62], rot: [90, 0, 0] })
    })
    k.at({ pos: [0, -crouch, 0], rot: [0, turn, 0] }, () => {
      const knee: V3 = [0.14, 0.78 + crouch * 0.5, 0.08 + crouch * 0.6]
      k.limb([0.22, 1.2, -0.05], knee, 0.27, 0.14, iron)
      k.limb(knee, [0, 0.4 + crouch, 0], 0.1, 0.1, copper)
      k.at({ pos: [0, 0.38 + crouch, 0] }, () => talon([-40, 0, 40, 180], 0.22))
      // For once it puts the second foot down
      const foot = pointing ? 42 : gathered ? -26 : p.sleep * -8
      k.at({ pos: [-0.32, 1.18, 0.16], rot: [-p.strike * 46 + p.wind * 16 + wave(p, 5, 0.3) - p.cast * 10 + foot, -14, 0] }, () => {
        k.limb([0, 0, 0], [-0.12, 0.08, 0.46], 0.27, 0.15, iron)
        k.limb([-0.12, 0.08, 0.46], [-0.18, -0.28, 0.66], 0.1, 0.09, copper)
        k.at({ pos: [-0.18, -0.32, 0.68], rot: [30, 0, 0] }, () => talon([-42, 0, 42, 180], 0.2))
        k.cone([-0.17, -0.14, 0.56], [-0.17, -0.2, 0.28], 0.07, arc)
      })
      k.soft(0.16, () => {
        k.ball([0, 1.56, 0.12], [0.64, 0.58, 0.68], iron)
        k.ball([0, 1.62, -0.42], [0.38, 0.38, 0.42], iron)
        k.limb([0, 1.85, 0.36], [0, 2.62, 0.44], 0.38, 0.21, ironDark)
        k.ball([0, 2.8, 0.5], [0.27, 0.27, 0.3], iron)
      })
      for (const [y, reach, count, size] of [[1.86, 0.5, 4, 0.46], [2.2, 0.35, 4, 0.36], [2.5, 0.26, 3, 0.3]] as const) for (let i = 0; i < count; i++) {
        const yaw = (i - (count - 1) / 2) * 46
        k.at({ pos: [0, y, 0.38], rot: [0, yaw, 0] }, () => {
          k.ball([0, -0.02, reach + 0.07], 0.045, copper)
          k.plate([[-size * 0.4, 0.06], [size * 0.4, 0.06], [size * 0.32, -size * 0.6], [0, -size * 1.1], [-size * 0.32, -size * 0.6]], 0.04, i % 2 ? iron : ironDark, { pos: [0, 0, reach], rot: [-16, 0, 0] })
        })
      }
      const crowing = pointing ? 1 : p.joy
      k.at({ pos: [0, 2.82 - p.sleep * 0.14, 0.52], rot: [p.strike * 10 - p.wind * 16 - p.cast * 18 + wave(p, 2, 0.4) + p.sleep * 10 - (pointing ? 14 : 0), gathered ? 58 : p.sleep * -40 + p.rest * 20, 0] }, () => {
        k.limb([0, 0, 0.2], [0, -0.03, 0.56], 0.15, 0.08, brass)
        k.cone([0, -0.02, 0.54], [0, -0.26, 0.62], 0.08, brass)
        k.limb([0, -0.14, 0.18], [0, -0.18 - p.strike * 0.08 - p.cast * 0.1 - crowing * 0.14, 0.42], 0.09, 0.035, brass)
        k.both(() => {
          k.eye([0.2, 0.05, 0.22], [0.8, 0, 1], [0.12, 0.11], { style: p.sad || p.rest ? 'calm' : 'angry', iris: '#ff9a2e', white: '#ffe066' })
          k.limb([0.07, -0.2, 0.22], [0.09, -0.48, 0.24 + wave(p, 0.03)], 0.06, 0.1, copper)
        })
        k.plate([[-0.36, 0], [-0.5, 0.32], [-0.28, 0.26], [-0.18, 0.6], [0, 0.34], [0.14, 0.68], [0.22, 0.3], [0.44, 0.44], [0.32, 0]], 0.09, copper, { pos: [0, 0.18, 0], rot: [0, 78, 0], round: 0.03 })
        k.wear([0, -0.02, -0.02], [0.28, 0.27, 0.3])
      })
      k.both(() => k.at({ pos: [0.5, 1.88, 0.02], rot: [0, 0, 20 + wave(p, 3) + p.strike * 56 + p.cast * 70 + p.wind * 22 - p.sleep * 12 - p.sad * 14 + p.joy * wave(p, 20) + (pointing ? 34 : 0)] }, () => {
        k.ball([0.02, -0.06, 0.02], [0.18, 0.26, 0.34], iron)
        for (const [i, length] of [0.74, 0.94, 1.08].entries()) k.plate([[-0.15, 0], [0.15, 0], [0.14, -length * 0.76], [0, -length], [-0.14, -length * 0.76]], 0.05, blade, { pos: [0.09 + i * 0.02, -0.1, 0.24 - i * 0.24], rot: [12 + i * 12, 66, 0] })
      }))
      k.at({ pos: [0, 1.66, -0.62], rot: [-20 - p.strike * 14 + p.hurt * 10 - drop, 0, 0] }, () => {
        if (!pointing) k.ring([0, 0, -0.06], 0.92 * (1 - p.sleep * 0.3 - p.sad * 0.3 - (gathered ? 0.3 : 0)), 0.045, brass, [90, 0, 0])
        for (const i of [-3, -2, -1, 0, 1, 2, 3]) k.at(pointing ? { pos: [1.02 - Math.abs(i) * 0.1, i * 0.33 + 0.2, 0], rot: [0, 0, 90 + wave(p, 2, i * 0.12)] } : { pos: [0, 0, -Math.abs(i) * 0.03], rot: [0, 0, i * fan + wave(p, 2.5, i * 0.12)] }, () => {
          const length = pointing ? (i % 2 ? 1.7 : 2.3) : 1.42 - Math.abs(i) * 0.09
          k.limb([0, 0, 0], [0, length, 0], 0.055, 0.05, i % 2 ? verdigris : copper)
          k.plate([[0, 0.5], [0.26, -0.06], [0.06, 0.05], [-0.06, 0.05], [-0.26, -0.06]], 0.07, p.cast || pointing ? arc : i % 2 ? verdigris : copper, { pos: [0, length, 0] })
        })
      })
    })
  },
}

export const GALE: Creature[] = [kitelet, gustray, stormanta, cumulamb, nimbaram, bellowhale, vanegloria]
