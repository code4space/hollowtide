import type { V2, V3 } from '../kit/math.ts'
import { paint, tint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { steady } from './stone.ts'

const char = paint('#4b4960')
const soot = paint('#2f2c42')
const ash = paint('#d8c6b4')
const copper = paint('#cf7038', { gloss: 0.4 })
const brass = paint('#f0b33e', { gloss: 0.45 })
const charge = paint('#ffe95e', { glow: true })
const ink = '#1d1830'

const eyeRing = ([x, y, z]: V3) => (Math.hypot(Math.abs(x) - 0.7, y - 0.2, z - 0.66) < 0.56 ? ash : null)
const hareHead = paint('#4b4960', {}, eyeRing)
const wire = paint('#cf7038', { gloss: 0.3 }, ([x, y, z]) => (Math.sin(y * 16 + Math.atan2(x, z) * 2) > 0.35 ? soot : null))
const flicker = (p: Pose, delay = 0) => 0.85 + Math.abs(wave(p, 0.3, delay)) + p.cast * 0.7 + p.wind * 0.25 - p.hurt * 0.5 - p.sleep * 0.5 - p.sad * 0.1 + p.joy * 0.2

const spark = (k: Rig, pos: V3, size: number, turn = 0) => k.at({ pos, rot: [0, 34, turn], scale: size }, () => {
  const star: V2[] = [[0, 1], [0.2, 0.2], [1, 0], [0.2, -0.2], [0, -1], [-0.2, -0.2], [-1, 0], [-0.2, 0.2]]
  k.plate(star, 0.12, charge, { round: 0.04 })
  k.ball([0, 0, 0], 0.36, charge)
})
const earShape: V2[] = [[-0.07, 0], [0.07, 0], [0.13, 0.34], [0.08, 0.68], [0, 0.82], [-0.09, 0.66], [-0.12, 0.32]]
const ear = (k: Rig, length: number, fur: Material, inner: Material) => {
  k.plate(earShape.map(([x, y]): V2 => [x, y * length]), 0.06, fur, { round: 0.03 })
  k.plate(earShape.map(([x, y]): V2 => [x * 0.55, (0.08 + y * 0.8) * length]), 0.04, inner, { pos: [0, 0, 0.045], round: 0.01 })
}

const cometCore = paint('#ffffff', { glow: true })
const cometTrail = paint('#8cc6ff', { glow: true })
const cometDust = paint('#ffe9a8', { glow: true })
// A tail for a hare that runs at night
export function comet(k: Rig, p: Pose, pos: V3, size = 1, lift = 24) {
  k.at({ pos, rot: [lift, 0, wave(p, 5)], scale: size }, () => {
    k.cone([0, 0, 0], [0, 0, -1], 0.17, cometTrail)
    for (const [x, y, long] of [[0.09, 0.05, 0.72], [-0.09, 0.03, 0.6], [0, -0.09, 0.52]] as const) k.cone([x, y, -0.05], [x * 2.4, y * 2.4, -long], 0.07, cometDust)
    k.ball([0, 0, 0.02], 0.2, cometCore)
  })
}

const leveret = paint('#4b4960', {}, ([x, y, z]) => (z < -0.2 && Math.abs(x + Math.sin(y * 9) * 0.1) < 0.13 ? copper : null))

// Where it has just been, all the way round
function sparkRing(k: Rig, p: Pose, radius: number) {
  for (let i = 0; i < 10; i++) {
    const turn = ((i + p.t) / 10) * Math.PI * 2
    spark(k, [Math.sin(turn) * radius, 0.22 + (i % 3) * 0.08, Math.cos(turn) * radius], 0.17 + (i % 3) * 0.05, i * 40)
  }
}

// Hare leveret, one ear a lit fuse
const hopfuse: Creature = {
  id: 'hopfuse', size: 0.9, gait: 'hop', head: { at: [0.06, 1.46, 0.2], r: 0.62 },
  build(k, p) {
    const running = p.special === 0.5
    const stopped = p.special === 1
    const leap = p.strike + (running ? 1 : 0)
    const low = p.sleep + p.rest * 0.25
    if (stopped) sparkRing(k, p, 0.88)
    if (running) for (const [x, y, z, size] of [[0.2, 0.3, -1.0, 0.2], [-0.24, 0.42, -0.86, 0.14], [0.1, 0.12, -0.7, 0.12]] as const) spark(k, [x, y, z], size, x * 90)
    k.at({ pos: [0, leap * 0.35 + p.joy * 0.24 + p.walk * 0.1 - (running ? 0.12 : 0) + (stopped ? 0.1 : 0), leap * 0.2 - p.wind * 0.1], rot: [leap * 10 + (running ? 38 : stopped ? -13 : 0), 0, 0] }, () => {
      k.soft(0.12, () => {
        k.limb([0, 0.42, -0.14], [0, 0.95 - p.wind * 0.08 - low * 0.42, 0.1 + low * 0.28], 0.3, 0.19, leveret)
        k.both(() => k.ball([0.21, 0.36, -0.1], [0.17, 0.28, 0.3], leveret))
      })
      k.ball([0, 0.72 - low * 0.3, 0.14 + low * 0.14], [0.17, 0.26, 0.17], ash)
      k.ball([0, 0.34, -0.48], [0.15, 0.16, 0.15], ash)
      k.both((side) => {
        k.tube([[0.27, 0.14 - leap * 0.05, -0.18 - leap * 0.3], [0.29, 0.08 - leap * 0.12, 0.12 - leap * 0.45], [0.3, 0.08 - leap * 0.2, 0.42 - leap * 0.65]], 0.1, 0.075, char)
        k.ball([0.3, 0.08 - leap * 0.2, 0.45 - leap * 0.65], [0.085, 0.07, 0.1], copper)
        const reach = leap * 0.35 + wave(p, 0.02, side * 0.2) + p.joy * 0.24 + (stopped && side === 1 ? 0.5 : 0) + p.eat * 0.12 - low * 0.2
        const wide = stopped || p.joy ? 0.14 : 0
        k.limb([0.15, 0.82 - low * 0.4, 0.18 + low * 0.26], [0.17 + wide, 0.56 + reach * 0.5 - low * 0.2, 0.32 + reach * 0.4 + low * 0.3], 0.085, 0.06, char)
        k.limb([0.17 + wide, 0.56 + reach * 0.5 - low * 0.2, 0.32 + reach * 0.4 + low * 0.3], [0.11 + wide * 1.6, 0.42 + reach - low * 0.12, 0.42 + reach + low * 0.44], 0.06, 0.065, copper)
      })
      const face: { pos: V3; rot: V3 } = {
        pos: [0, 1.2 - p.wind * 0.1 - low * 0.66 + (running ? 0.02 : 0), 0.18 + low * 0.4 + (running ? 0.1 : 0)],
        rot: [wave(p, 2) - p.wind * 8 + p.hurt * 6 - (running ? 34 : stopped ? -8 : 0) + p.sleep * 6, 0, wave(p, 3, 0.2) + p.sleep * 10 - p.rest * 8],
      }
      k.at({ ...face, scale: 1.16 }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.29, 0.28, 0.32], hareHead)
          k.limb([0, -0.05, 0.18], [0, -0.1, 0.4], 0.17, 0.11, ash)
        })
        k.ball([0, -0.03, 0.5], [0.05, 0.04, 0.04], copper)
        k.line([[-0.06, -0.15, 0.48], [0, -0.13, 0.51], [0.06, -0.15, 0.48]], ink)
        k.both(() => k.eye([0.21, 0.06, 0.2], [0.8, 0.05, 1], [0.13, 0.15], { style: p.rest ? 'calm' : 'bold', iris: k.skin ? '#7fc4ff' : '#f09a35', look: [0, p.sad * -0.5] }))
        if (stopped || p.joy) k.ball([0, -0.19, 0.4], [0.06, 0.05, 0.05], soot)
        k.at({ pos: [-0.14, 0.22, -0.06], rot: [-20 - p.strike * 40 - p.hurt * 20 - p.sleep * 34 - (running ? 60 : 0), 0, 58 + wave(p, 7, 0.3) - p.wind * 20 + p.hurt * 26 + p.sad * 30 - p.joy * 34 - (stopped ? 36 : 0)] }, () => ear(k, 0.72, char, copper))
        k.at({ pos: [0.14, 0.2, -0.06], rot: [-6 - p.strike * 34 - p.wind * 16 - p.hurt * 22 - p.sleep * 52 - (running ? 62 : 0), 0, wave(p, 5) - p.hurt * 24 - p.sad * 52 - p.sleep * 20] }, () => {
          k.plate([[-0.08, 0], [0.08, 0], [0.13, 0.26], [0.06, 0.5], [-0.06, 0.5], [-0.12, 0.26]], 0.06, char, { round: 0.03 })
          k.plate([[-0.03, 0.06], [0.03, 0.06], [0.07, 0.26], [0, 0.4], [-0.07, 0.26]], 0.04, copper, { pos: [0, 0, 0.045], round: 0.01 })
          k.tube([[0, 0.42, 0], [-0.02, 0.68, -0.02], [0.22, 0.76, -0.04], [0.24, 0.98, -0.02], [0.5, 0.94, 0], [0.62, 0.76, 0.02]], 0.07, 0.055, wire)
          spark(k, [0.66, 0.66, 0.03], 0.24 * flicker(p), p.t * 90)
        })
        k.wear([0, 0.03, 0], [0.31, 0.29, 0.32])
      })
      if (k.skin) comet(k, p, [0, 0.36, -0.5], 0.72)
    })
  },
}

const runner = paint('#4b4960', {}, ([x, y, z]) => (y < -0.5 ? ash : Math.abs(y - 0.1 - Math.abs(((z * 2.4) % 1) - 0.5) * 0.4) < 0.09 && Math.abs(x) > 0.4 ? copper : null))

const chalk = paint('#f6f2e6')
const oldPost = paint('#8a6248', { grain: 0.16 }, ([x, y]) => (Math.abs(Math.sin(x * 7 + y * 2)) < 0.16 ? postGrain : null))
const postGrain = paint('#6b4838', { grain: 0.16 })
// Its own notches, and the smaller ones
function racePost(k: Rig) {
  k.box([0, 0.56, 0], [0.19, 0.56, 0.17], 0.05, oldPost)
  k.box([0, 1.13, 0], [0.23, 0.05, 0.21], 0.03, postGrain)
  for (const y of [0.94, 0.8, 0.66, 0.52, 0.38]) k.box([0.2, y, 0.05], [0.03, 0.028, 0.13], 0.01, chalk)
  for (const y of [0.9, 0.74]) k.box([0.2, y, -0.12], [0.03, 0.02, 0.05], 0.01, chalk)
}

// Jackalope with plug prong antlers, coiled to run
const jackafuse: Creature = {
  id: 'jackafuse', size: 0.92, head: { at: [0, 1.28, 0.85], r: 0.72 },
  build(k, p) {
    const toeing = p.special === 0.5
    const notching = p.special === 1
    const dash = p.strike
    const coil = p.wind + (toeing ? 1 : 0)
    const low = p.sleep * 0.32 + p.rest * 0.28
    const whole = (build: () => void) => steady(k, p, jackafuse.head, build)
    // Up on its hind legs, everything above the hip
    const rear = (build: () => void) => (notching ? k.at({ pos: [0, 0.55, -0.52], rot: [-24, 0, 0] }, () => k.at({ pos: [0, -0.55, 0.52] }, build)) : build())
    if (toeing) k.box([-0.02, 0.05, 1.04], [0.56, 0.015, 0.045], 0.01, chalk, [0, 4, 0])
    if (notching) k.at({ pos: [0, 0, 1.0] }, () => racePost(k))
    k.at({ pos: [0, dash * 0.22 - low + (p.walk + p.eat) * 0.1 + (toeing ? 0.11 : 0), dash * 0.25 - coil * 0.12 - (notching ? 0.3 : 0)], rot: [-dash * 8 + coil * 4, 0, 0] }, () => {
      whole(() => rear(() => k.soft(0.16, () => {
        k.ball([0, 0.82 + coil * 0.06, -0.52], [0.33, 0.36, 0.42], runner)
        k.ball([0, 0.74, 0], [0.26, 0.27, 0.44], runner)
        k.ball([0, 0.6 - coil * 0.08, 0.42], [0.28, 0.29, 0.34], runner)
        k.limb([0, 0.68 - coil * 0.08, 0.55], [0, 0.96 - coil * 0.1, 0.8], 0.21, 0.17, char)
      })))
      whole(() => k.both((side) => {
        const kick = dash * 0.6
        if (low) {
          k.ball([0.29, 0.62, -0.46], [0.17, 0.32, 0.36], char)
          k.limb([0.34, low + 0.09, -0.6], [0.36, low + 0.08, -0.14], 0.085, 0.075, copper)
          k.limb([0.2, 0.58, 0.5], [0.24, low + 0.12, 0.66], 0.11, 0.075, char)
          return k.limb([0.24, low + 0.1, 0.66], [0.2, low + 0.08, 1.04], 0.07, 0.075, copper)
        }
        k.ball([0.29, 0.62, -0.52 - kick * 0.2], [0.16, 0.34, 0.33], char, [dash * 30, 0, 0])
        k.limb([0.32, 0.42, -0.32 - kick * 0.7], [0.34, 0.24 + dash * 0.05, -0.86 - kick * 0.6], 0.13, 0.08, char)
        k.limb([0.34, 0.24 + dash * 0.05, -0.86 - kick * 0.6], [0.35, 0.07, -0.42 - kick * 1.5], 0.075, 0.075, copper)
        if (notching) {
          k.limb([0.2, 0.86, 0.5], [0.23, 1.02, 0.9], 0.11, 0.07, char)
          return k.limb([0.23, 1.02, 0.9], [0.14, 1.23, 1.2], 0.065, 0.075, copper)
        }
        const front = side * 0.1
        k.limb([0.2, 0.58 - coil * 0.08, 0.5], [0.23, 0.32, 0.48 + front + dash * 0.3], 0.11, 0.07, char)
        k.limb([0.23, 0.32, 0.48 + front + dash * 0.3], [0.23, 0.07 + dash * 0.1, 0.78 + front + dash * 0.35], 0.065, 0.075, copper)
      }))
      const wag = (0.03 + p.joy * 0.05) * (1 - p.sleep)
      const sag = p.sleep * 0.24 + p.sad * 0.24 + p.rest * 0.08
      const tail = [0, 1, 2, 3, 4].map((i): V3 => [Math.sin(i * 1.3) * 0.1 + wave(p, wag * i, i * 0.1) + p.sleep * i * 0.05, 1.02 + i * 0.13 - dash * i * 0.08 - sag * i, -0.86 - i * 0.13 + p.sleep * i * 0.12 - (notching ? 0.02 : 0)])
      whole(() => {
        k.tube(tail, 0.055, 0.045, wire)
        spark(k, tail[4]!, 0.16 * flicker(p), p.t * 90)
        if (k.skin) comet(k, p, tail[4]!, 0.44, -6)
      })
      const sunk = p.sleep * 0.26 + p.rest * 0.04
      const face: { pos: V3; rot: V3 } = {
        pos: [0, 1.06 - coil * 0.12 - sunk, 0.88 + p.sleep * 0.08],
        rot: [4 + coil * 6 - dash * 4 + wave(p, 2) + (notching ? 52 : 0) + (toeing ? -8 : 0), 0, p.sleep * 8 - p.rest * 7],
      }
      rear(() => k.at(face, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.26, 0.25, 0.32], hareHead)
          k.limb([0, -0.05, 0.16], [0, -0.11, 0.46], 0.16, 0.1, ash)
        })
        k.ball([0, -0.05, 0.55], [0.05, 0.04, 0.04], soot)
        k.line([[-0.07, -0.17, 0.5], [0, -0.15, 0.54], [0.07, -0.17, 0.5]], ink)
        k.both(() => {
          k.eye([0.19, 0.06, 0.2], [0.8, 0.05, 1], [0.12, 0.12], { style: p.sad || p.rest ? 'calm' : 'angry', iris: k.skin ? '#7fc4ff' : '#f6a63a', look: [0, p.sad * -0.5] })
          k.at({ pos: [0.15, 0.16, -0.14], rot: [-68 + wave(p, 4, 0.1) - dash * 14 + coil * 10 - p.sleep * 16 + p.joy * 34, 0, -14 - p.hurt * 20 - p.sad * 44 - p.sleep * 12] }, () => ear(k, 1.05, char, copper))
          k.at({ pos: [0.12, 0.2, 0.02], rot: [-6 + dash * 26, 0, -32] }, () => {
            k.limb([0, 0, 0], [0, 0.32, 0], 0.055, 0.05, copper)
            k.limb([-0.12, 0.34, 0], [0.12, 0.34, 0], 0.06, 0.06, soot)
            for (const x of [-0.13, 0.13]) k.box([x, 0.6, 0], [0.035, 0.24, 0.06], 0.02, copper)
            if (coil || p.cast || notching) spark(k, [0, 0.82, 0], 0.17 * flicker(p), 20)
          })
        })
        k.wear([0, 0.03, 0], [0.28, 0.27, 0.31])
      }))
    })
  },
}

const stormcoat = paint('#565a7a', {}, ([x, y, z]) => (z < -0.3 && Math.abs(x + Math.sin(y * 8) * 0.14) < 0.15 ? copper : null))
const ruff = paint('#dfe3ea', { shade: '#4a5aa8' })
const scarf = paint('#ffe95e', { glow: true }, ([, y]) => (Math.abs((y * 3) % 1) < 0.16 ? scarfDeep : null))
const scarfDeep = paint('#ffb13d', { glow: true })

const jag = (steps: number, width: number, sway: (i: number) => number): V2[] => {
  const line = Array.from({ length: steps + 1 }, (_, i): V2 => [(i % 2 ? 0.1 : -0.06) + sway(i), -i * 0.2])
  return [...line.map(([x, y], i): V2 => [x - width * (1 - i / steps), y]), ...line.reverse().map(([x, y], i): V2 => [x + width * (i / steps), y])]
}

const littleCloud = paint('#8d92b8', { shade: '#2f3570' }, ([, y]) => (y < -0.25 ? cloudBase : null))
const cloudBase = paint('#5f648f', { shade: '#2f3570' })
const cloudlet = (k: Rig, p: Pose, y: number, size: number) => k.at({ pos: [0, y + wave(p, 0.03), 0.1], scale: size }, () => k.soft(0.06, () => {
  for (const [x, up, z, r] of [[0, 0.05, 0, 0.26], [0.28, -0.02, 0.02, 0.2], [-0.28, -0.03, 0, 0.21], [0.12, 0.16, -0.06, 0.18], [-0.13, 0.13, 0.05, 0.17], [0.48, -0.06, 0, 0.12], [-0.48, -0.07, 0, 0.12]] as const) k.ball([x, up, z], r, littleCloud)
}))
// Lightning that has come in to sit down
function perched(k: Rig, p: Pose) {
  const line: V3[] = [[-0.68, 0.94, 0], [-0.46, 1.1, 0.03], [-0.36, 0.9, 0], [-0.12, 1.12, 0.03], [0.02, 0.86, 0], [0.2, 1.12, 0.03], [0.36, 0.9, 0], [0.5, 1.08, 0.03], [0.68, 0.94, 0]]
  k.tube(line.map(([x, y, z], i): V3 => [x, y + wave(p, 0.03, i * 0.2), z]), 0.055, 0.055, charge)
  for (const [x, y, size] of [[-0.46, 1.16, 0.13], [0.02, 0.8, 0.12], [0.5, 1.14, 0.13]] as const) spark(k, [x, y, 0.05], size, x * 60)
}

// Tall boxing hare crowned with lightning rods
const thunderjack: Creature = {
  id: 'thunderjack', size: 1, head: { at: [0, 2.6, 0.24], r: 0.92 },
  build(k, p) {
    const waiting = p.special === 0.5
    const host = p.special === 1
    const sit = p.sleep * 0.6 + p.rest * 0.56 + (p.special ? 0.6 : 0)
    const crouch = p.wind * 0.14 + p.hurt * 0.05 + sit + p.joy * 0.17
    k.both((side) => {
      const lunge = p.strike * 0.34 * side
      k.limb([0.22, 1.0 - crouch, -0.08], [0.42, 0.7 - crouch * 0.5, 0.22 + lunge], 0.27, 0.15, stormcoat)
      k.limb([0.42, 0.7 - crouch * 0.5, 0.22 + lunge], [0.43, 0.32, -0.24 + lunge], 0.13, 0.08, stormcoat)
      k.limb([0.43, 0.32, -0.24 + lunge], [0.45, 0.08, 0.02 + lunge], 0.08, 0.09, copper)
      k.limb([0.45, 0.08, 0.02 + lunge], [0.48, 0.07, 0.42 + lunge], 0.095, 0.075, copper)
    })
    k.at({ pos: [0, -crouch, 0], rot: [p.strike * 4, p.wind * 18 - p.strike * 24, 0] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 1.04, -0.08], [0.31, 0.28, 0.29], stormcoat)
        k.limb([0, 1.1, -0.05], [0, 1.62, 0.04], 0.24, 0.38, stormcoat)
        k.limb([0, 1.8, 0.05], [0, 2.08, 0.14], 0.24, 0.2, stormcoat)
      })
      k.ball([0, 1.0, -0.42], [0.15, 0.17, 0.16], ruff)
      k.soft(0.05, () => {
        k.ball([0, 1.58, 0.32], [0.22, 0.22, 0.14], ruff)
        k.ball([0, 1.32, 0.24], [0.15, 0.22, 0.1], ruff)
        k.both(() => k.ball([0.18, 1.68, 0.27], [0.15, 0.14, 0.12], ruff))
      })
      k.both((side) => {
        const punch = side === 1 ? p.strike : -p.strike * 0.3
        const guard = p.cast * 0.5 + wave(p, 0.03, side * 0.25) + p.joy * 0.18
        // Fists down: it is off duty
        const ease = Math.min(1, p.sleep + p.rest + p.sad + p.walk * 0.8 + (p.special ? 1 : 0))
        const open = host ? 0.34 : 0
        const elbow: V3 = [0.62 + open * 0.3, 1.38 + punch * 0.4 + guard * 0.6 - ease * 0.08, 0.2 + punch * 0.3 - p.wind * 0.2 - ease * 0.04]
        const fist: V3 = [0.42 - punch * 0.1 + guard * 0.4 + ease * 0.12 + open, 1.7 + guard + punch * 0.25 - ease * 0.68, 0.54 + punch * 0.62 - p.wind * 0.14 + p.walk * wave(p, 0.16) * side]
        k.ball([0.4, 1.7, 0.02], [0.2, 0.21, 0.22], stormcoat)
        k.limb([0.43, 1.68, 0.02], elbow, 0.14, 0.1, stormcoat)
        k.limb(elbow, fist, 0.1, 0.11, copper)
        k.ball(fist, [0.17, 0.17, 0.18], copper)
        if (p.cast || punch > 0.5) spark(k, [fist[0], fist[1] + 0.05, fist[2] + 0.2], 0.34, 20)
      })
      k.ring([0, 1.93, 0.1], 0.27, 0.12, scarf, [14, 0, 0])
      for (const [length, back, lift, delay] of [[7, 12, 58, 0], [5, 30, 26, 0.4]] as const) {
        k.plate(jag(length, 0.17, (i) => wave(p, 0.025 * i, i * 0.12 + delay)), 0.04, scarf, {
          pos: [0.16, 1.92, -0.14], rot: [back, 0, lift + wave(p, 5, delay) + p.strike * 26 - p.wind * 16 - (p.sleep + p.sad) * (lift - 8) - sit * 26 + p.joy * 14], round: 0.015,
        })
      }
      if (k.skin) comet(k, p, [0, 1.0, -0.44], 0.8, 20)
      // Nods by itself, since it may be sitting below the kit's neck
      const bow = p.sleep * 22 + p.eat * 20 + p.sad * 18 - p.joy * 8 - (host ? 6 : waiting ? 10 : 0)
      steady(k, p, thunderjack.head, () => k.at({ pos: [0, 2.3 - p.sleep * 0.06, 0.22 + p.sleep * 0.05], rot: [p.strike * 4 - p.wind * 6 - p.cast * 14 + wave(p, 1.5) + bow, p.strike * 18 - p.wind * 14, p.rest * 8], scale: 1.24 }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.25, 0.26, 0.29], stormcoat)
          k.limb([0, -0.05, 0.14], [0, -0.13, 0.42], 0.16, 0.1, ruff)
        })
        k.ball([0, -0.07, 0.51], [0.05, 0.04, 0.04], soot)
        k.line([[-0.08, -0.19, 0.46], [0, -0.17, 0.5], [0.08, -0.19, 0.46]], ink)
        k.both(() => {
          k.eye([0.19, 0.05, 0.19], [0.75, 0, 1], [0.13, 0.12], { style: p.sad || p.rest || p.special ? 'calm' : 'angry', iris: k.skin ? '#8fd0ff' : '#ffd23f', look: [0, p.sad * -0.5 + (p.special ? 0.5 : 0)] })
          k.at({ pos: [0.13, 0.16, -0.12], rot: [-62 + wave(p, 4, 0.15) - p.strike * 12 - p.sleep * 18, 0, -20 - p.hurt * 16 - p.sad * 40 + p.joy * 10] }, () => ear(k, 0.95, stormcoat, copper))
          k.at({ pos: [0.12, 0.2, 0.04], rot: [-6, 0, 0] }, () => {
            const trunk: V3[] = [[0, 0, 0], [0.18, 0.24, -0.02], [0.44, 0.38, -0.04], [0.56, 0.68, -0.04]]
            const tines: [V3, V3][] = [[trunk[1]!, [0.1, 0.54, 0.1]], [trunk[2]!, [0.78, 0.42, 0.04]], [[0.5, 0.52, -0.04], [0.32, 0.78, 0]]]
            k.tube(trunk, 0.07, 0.045, copper)
            const lit = p.cast || host
            k.ball(trunk[3]!, 0.075, lit ? charge : brass)
            for (const [from, to] of tines) {
              k.limb(from, to, 0.05, 0.035, copper)
              k.ball(to, 0.07, lit ? charge : brass)
            }
          })
        })
        if (p.cast || p.wind) spark(k, [0, 0.78, 0], 0.26, 0)
        if (host) perched(k, p)
        k.wear([0, 0.03, -0.02], [0.28, 0.28, 0.3])
      }))
      if (waiting) cloudlet(k, p, 3.42, 1.05)
    })
  },
}

const cream = paint('#f7ead0')
const filament = paint('#f07a24', { glow: true })
const glassDim = paint('#cdbf95', { gloss: 0.5 })
const towardViewer = (x: number, z: number) => x * 0.83 - z * 0.56
const glassMark = (dim: boolean) => ([x, y, z]: V3) => {
  const across = towardViewer(x, z)
  const coil = 0.05 + (Math.abs(((across * 2.5 + 8) % 1) - 0.5) - 0.25) * 0.9
  if (Math.abs(across) < 0.42 && Math.abs(y - coil) < 0.13) return filament
  if (Math.abs(Math.abs(across) - 0.42) < 0.06 && y > 0) return filament
  return dim ? glassDim : null
}
const glass = (p: Pose) => paint(p.cast || p.special === 1 ? '#fff6c4' : '#ffe58a', { glow: true }, glassMark(p.hurt > 0))
const ruby = '#d92844'
const cobalt = '#2f62d8'
const leading = paint('#2c2a44', { gloss: 0.3 })
const whiteThread = paint('#ffffff', { glow: true })
// Panes of an old church window, set all round
const oldWindow = (p: Pose, low: boolean, thread: Material['mark'] = () => null) => {
  const dark = (color: string) => tint(color, '#241a40', 0.45)
  const [red, blue] = [ruby, cobalt].map((color) => paint(low ? dark(color) : p.cast || p.special === 1 ? tint(color, '#fff2e0', 0.25) : color, { glow: !low, gloss: 0.4 }))
  return paint('#d92844', { gloss: 0.4 }, (u) => {
    const lit = thread(u)
    if (lit) return lit
    const [column, row] = [(Math.atan2(u[0], u[2]) / Math.PI) * 4 + 8, u[1] * 1.7 + 8]
    const edge = Math.min(Math.abs((column % 1) - 0.5), Math.abs((row % 1) - 0.5))
    if (edge > 0.42 || Math.abs((column % 1) - 0.5) > 0.43 || Math.abs((row % 1) - 0.5) > 0.43) return leading
    return (Math.floor(column) + Math.floor(row)) % 2 ? blue! : red!
  })
}
const threadOnly: Material['mark'] = (u) => (glassMark(false)(u) ? whiteThread : null)
const emberGlass = paint('#d9a94e', { gloss: 0.5 }, (u) => (glassMark(false)(u) ? dyingThread : null))
const dyingThread = paint('#c8602a', { glow: true })
const steel = paint('#aab2c8', { gloss: 0.4 })
const fuzz = paint('#d99238', { shade: '#5a1f4c' }, ([, y, z]) => (z < 0.2 && Math.abs(y + 0.05) < 0.22 ? cocoa : null))
const beeFace = paint('#4a3044', { gloss: 0.1 }, ([x, y, z]) => (z > 0.3 && y < 0.42 - Math.abs(Math.abs(x) - 0.45) * 0.9 ? cream : null))
const cocoa = paint('#4a3044', { gloss: 0.1 })
const membrane = paint('#d6ecf2', { shade: '#5f7fc0' }, ([x, y]) => (Math.abs(x) < 0.03 || Math.abs(Math.abs(x) - y * 0.35) < 0.025 ? vein : null))
const vein = paint('#8fb4cc')
const wing: V2[] = [[-0.05, 0], [0.05, 0], [0.24, 0.42], [0.26, 0.74], [0.08, 0.94], [-0.14, 0.86], [-0.22, 0.5]]

// What it looks like to be told that you did well
function rays(k: Rig, p: Pose) {
  for (let i = -4; i <= 4; i++) k.at({ pos: [0, 0.84, -0.1], rot: [0, 34, i * 27 + wave(p, 5)] }, () => {
    const far = i % 2 ? 1.12 : 1.4
    k.plate([[-0.075, 0.78], [0.075, 0.78], [0, far]], 0.06, charge, { round: 0.02 })
  })
}

// Fat bee whose abdomen is a lit light bulb
const filabee: Creature = {
  id: 'filabee', size: 0.86, gait: 'drift', head: { at: [0, 2.08, 0.3], r: 0.62 },
  build(k, p) {
    const out = p.special === 0.5
    const up = p.special === 1
    const dark = p.sleep > 0 || p.sad > 0 || out
    const buzz = Math.cos(p.t * Math.PI * 6) * (1 - p.sleep)
    // Wings folded down its back
    const folded = p.sleep * 34 + p.rest * 18 + p.sad * 14
    const bulb = k.skin ? oldWindow(p, dark, threadOnly) : dark ? emberGlass : glass(p)
    const full = up ? 1.1 : p.joy ? 1.05 : 1
    if (up) rays(k, p)
    const lift = 0.32 + wave(p, 0.07) * (1 - p.sleep * 0.8) - p.sleep * 0.16 - p.rest * 0.14 - p.sad * 0.1
    const tilt = p.sleep * 12 + p.rest * 9 + p.walk * wave(p, 7) - p.sad * 6
    k.at({ pos: [0, lift + p.wind * 0.1 + p.strike * 0.25, p.strike * 0.3], rot: [-8 - p.strike * 46 + p.wind * 22 + p.walk * 12 + (up ? -10 : 0), 0, wave(p, 3, 0.25) + tilt] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.5, -0.04], [0.56 * full, 0.52 * full, 0.56 * full], bulb)
        k.limb([0, 0.76, -0.02], [0, 1.0, 0], 0.36, 0.27, bulb)
      })
      for (const [y, size] of [[1.0, 0.27], [1.1, 0.29], [1.2, 0.27]] as const) k.ring([0, y, 0], size - 0.02, 0.06, steel, [0, 0, 6])
      k.limb([0, 0.95, 0], [0, 1.2, 0], 0.24, 0.24, soot)
      k.cone([0, 0.02, -0.06], [0, -0.18, -0.08], 0.07, steel)
      k.ball([0, 1.48, -0.04], [0.5, 0.38, 0.47], fuzz)
      k.soft(0.05, () => {
        for (const angle of [-76, -38, 0, 38, 76]) k.at({ rot: [0, angle, 0] }, () => k.ball([0, 1.5, 0.36], [0.17, 0.15, 0.14], cream))
      })
      k.at({ pos: [0, 1.74, 0.34], rot: [wave(p, 3, 0.1) + p.strike * 26 + p.hurt * 10 + (out ? 16 : up ? -14 : 0), 0, p.sleep * 6 - p.rest * 8] }, () => {
        k.ball([0, 0, 0], [0.38, 0.33, 0.32], beeFace)
        if (up || p.joy) k.ball([0, -0.17, 0.27], [0.1, 0.07, 0.05], gladMouth)
        else k.line([[-0.08, -0.14, 0.3], [-0.03, -0.19, 0.3], [0.03, -0.19, 0.3], [0.08, -0.14, 0.3]], ink)
        k.both(() => {
          k.eye([0.2, 0.03, 0.27], [0.55, 0.05, 1], [0.14, 0.17], { style: p.rest ? 'calm' : 'bold', iris: '#9a5a2c', look: [0, (p.sad || out ? -0.5 : 0) + (up ? 0.4 : 0)] })
          const wilt = (p.sleep + p.sad) * 0.22 + (out ? 0.24 : 0)
          k.tube([[0.1, 0.26, 0.08], [0.17, 0.46 - wilt * 0.3, 0.16 + wilt * 0.3], [0.28 + wave(p, 0.03), 0.54 - wilt, 0.28 + wilt * 0.5]], 0.035, 0.03, cocoa)
          k.ball([0.28 + wave(p, 0.03), 0.54 - wilt, 0.3 + wilt * 0.5], 0.07, dark ? dyingThread : charge)
        })
        k.wear([0, 0.07, -0.02], [0.4, 0.35, 0.36])
      })
      k.both(() => {
        k.limb([0.36, 1.34, 0.2], [0.48, 1.12, 0.34], 0.065, 0.05, cocoa)
        k.limb([0.48, 1.12, 0.34], up ? [0.62, 1.34, 0.44] : [0.33 - (out ? 0.2 : 0), 0.96 + p.eat * 0.14, 0.46], 0.05, 0.055, cocoa)
        k.at({ pos: [0.16, 1.72, -0.3], rot: [-24 - folded, -20, -48 + buzz * 16 - p.cast * 10 - folded * 2.4 + (up ? 12 : 0)] }, () => k.plate(wing, 0.025, membrane, { round: 0.015 }))
        k.at({ pos: [0.18, 1.58, -0.32], rot: [-20 - folded, -16, -92 + buzz * 14 - folded * 1.4], scale: 0.7 }, () => k.plate(wing, 0.03, membrane, { round: 0.015 }))
      })
    })
  },
}

const gladMouth = paint('#8a2f3e')

const velvet = paint('#6a3560', { shade: '#241048' }, ([, y]) => (Math.abs(y + 0.3) < 0.09 ? brass : null))
const mask = paint('#6a3560', { shade: '#241048' }, ([x, y, z]) => (z > 0.2 && y < 0.5 - Math.abs(Math.abs(x) - 0.4) * 1.1 ? cream : null))
const ribbed = ([x, y, z]: V3) => Math.abs(y - 0.42) < 0.05 || Math.abs(((Math.atan2(x, z) * 4) / Math.PI + 8) % 1 - 0.5) > 0.44
const gown = (p: Pose) => paint(p.cast || p.special === 1 ? '#fff6c4' : '#ffdf8a', { glow: true }, (u) => (ribbed(u) ? brass : p.hurt ? glassDim : null))
const lowGown = paint('#c99a52', { gloss: 0.5 }, (u) => (ribbed(u) ? brass : null))
const lowFlame = paint('#d9a94e', { gloss: 0.5 })
const paneFlame = (color: string) => paint(color, { glow: true }, ([x, y, z]) => (Math.abs(towardViewer(x, z)) < 0.16 && y < 0.35 ? whiteThread : null))
const crystal = paint('#bfeaf2', { gloss: 0.6 })
const flame = (p: Pose) => paint(p.cast ? '#fff6c4' : '#ffe58a', { glow: true }, ([x, y, z]) => (Math.abs(towardViewer(x, z)) < 0.16 && y < 0.35 ? filament : p.hurt ? glassDim : null))
const queenWing = paint('#f6e2b0', { shade: '#a05a80' }, ([x, y]) => (Math.abs(x) < 0.025 || Math.abs(Math.abs(x) - y * 0.3) < 0.022 || Math.abs(y - 0.55) < 0.02 ? brass : null))

// The hive leans in
function littleBees(k: Rig, p: Pose) {
  for (let i = 0; i < 7; i++) {
    const turn = ((i + p.t) / 7) * Math.PI * 2
    k.at({ pos: [Math.sin(turn) * 1.42, 1.5 + Math.sin(turn * 2 + 1) * 0.62, Math.cos(turn) * 1.2 + 0.1], rot: [-20, (turn * 180) / Math.PI + 90, 0], scale: 1.55 }, () => {
      k.ball([0, 0, -0.08], [0.09, 0.09, 0.11], charge)
      k.ball([0, 0.02, 0.06], 0.07, fuzz)
      k.both(() => k.plate([[0, 0], [0.12, 0.13], [0.04, 0.17]], 0.02, membrane, { pos: [0.02, 0.06, 0], rot: [-20, 0, 0] }))
    })
  }
}

// Queen bee worn as a chandelier, three bulbs lit
const regalamp: Creature = {
  id: 'regalamp', size: 0.96, gait: 'drift', head: { at: [0, 2.5, 0.2], r: 0.72 },
  build(k, p) {
    const curtsy = p.special === 0.5
    const pointing = p.special === 1
    const low = p.sleep > 0 || p.sad > 0 || curtsy
    const buzz = Math.cos(p.t * Math.PI * 6) * (1 - p.sleep)
    const lift = 0.36 + wave(p, 0.06) * (1 - p.sleep * 0.7) + p.wind * 0.08 - p.sleep * 0.15 - p.rest * 0.1 - p.sad * 0.08 - (curtsy ? 0.14 : 0) - p.joy * 0.12
    const dress = k.skin ? oldWindow(p, low) : low ? lowGown : gown(p)
    const furled = p.sleep * 26 + p.sad * 12 + p.rest * 8
    if (pointing) littleBees(k, p)
    k.at({ pos: [0, lift, p.strike * 0.2], rot: [p.wind * 8 - p.strike * 20 + p.walk * 7 + (curtsy ? 15 : 0), curtsy ? 14 : 0, wave(p, 2, 0.25) + p.walk * wave(p, 5) + p.rest * 5] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.62, 0], [0.44, 0.5, 0.44], dress)
        k.limb([0, 0.9, 0], [0, 1.24, 0], 0.3, 0.17, dress)
      })
      k.cone([0, 0.16, 0], [0, -0.2, 0], 0.13, brass)
      k.ring([0, 1.26, 0], 0.19, 0.06, brass)
      k.limb([0, 1.24, 0], [0, 1.62, 0.02], 0.15, 0.27, velvet)
      k.soft(0.05, () => {
        for (let i = 0; i < 8; i++) k.at({ rot: [0, i * 45, 0] }, () => k.ball([0, 1.82, 0.24], [0.15, 0.13, 0.13], cream))
      })
      k.both((side) => {
        const swing = wave(p, 0.03, side * 0.2) + p.strike * 0.1 + p.cast * 0.14 + p.joy * 0.08 - p.sad * 0.12 - p.sleep * 0.06 + (curtsy ? 0.12 : 0)
        // One of the three burns for whoever is late home
        const kept = p.sleep > 0 && side === 1
        const light = low && !kept ? lowFlame : k.skin ? paneFlame(side === 1 ? cobalt : ruby) : flame(p)
        k.tube([[0.14, 1.3, 0.04], [0.42, 1.06, 0.1], [0.78, 0.98 + swing * 0.5, 0.12], [0.98, 1.16 + swing, 0.12]], 0.06, 0.05, brass)
        k.limb([0.98, 1.16 + swing, 0.12], [0.98, 1.24 + swing, 0.12], 0.16, 0.1, brass)
        k.soft(0.1, () => {
          k.ball([0.98, 1.46 + swing, 0.12], [0.18, 0.21, 0.18], light)
          k.cone([0.98, 1.56 + swing, 0.12], [0.98, 1.86 + swing, 0.12], 0.12, light)
        })
        for (const [x, y, drop] of [[0.44, 1.0, 0.2], [0.72, 0.92, 0.26], [0.98, 1.08 + swing, 0.24]] as const) k.at({ pos: [x, y - 0.05, 0.12], rot: [0, 0, wave(p, 10, x)] }, () =>
          k.plate([[0, 0], [0.07, -drop * 0.6], [0, -drop], [-0.07, -drop * 0.6]], 0.06, crystal))
        const elbow: V3 = pointing && side === 1 ? [0.5, 1.66, 0.3] : [0.36 + (curtsy ? 0.1 : 0), 1.36, 0.3]
        const hand: V3 = pointing && side === 1 ? [0.74, 1.94, 0.42] : curtsy ? [0.5, 1.08, 0.34] : [0.1, 1.38 + p.cast * 0.5, 0.42]
        k.limb([0.24, 1.6, 0.12], elbow, 0.055, 0.045, cocoa)
        k.limb(elbow, hand, 0.045, 0.05, cocoa)
        k.at({ pos: [0.14, 1.78, -0.26], rot: [-20 - furled, -16, -34 + buzz * 9 - p.cast * 8 - furled * 3.4], scale: [1.05, 1.4, 1] }, () => k.plate(wing, 0.025, queenWing, { round: 0.015 }))
        k.at({ pos: [0.16, 1.62, -0.28], rot: [-18 - furled, -14, -76 + buzz * 8 - furled * 2.4], scale: [0.9, 1.05, 1] }, () => k.plate(wing, 0.03, queenWing, { round: 0.015 }))
      })
      k.at({ pos: [0, 2.12, 0.1], rot: [wave(p, 2, 0.1) + p.strike * 10 + p.hurt * 10 - p.cast * 12 + (curtsy ? 20 : pointing ? -6 : 0), 0, p.sleep * 7 - p.rest * 6] }, () => {
        k.ball([0, 0, 0], [0.33, 0.35, 0.31], mask)
        k.line([[-0.06, -0.19, 0.27], [0, -0.21, 0.28], [0.06, -0.19, 0.27]], '#a03a4c')
        k.both(() => {
          k.eye([0.16, 0.02, 0.27], [0.5, 0, 1], [0.12, 0.13], { style: 'calm', iris: '#c98a2a', look: [0, p.sad || curtsy ? -0.5 : 0] })
          k.tube([[0.16, 0.24, 0.12], [0.34, 0.42, 0.16], [0.48 + wave(p, 0.02), 0.36, 0.2]], 0.035, 0.025, cocoa)
          k.ball([0.5 + wave(p, 0.02), 0.34, 0.21], 0.06, brass)
        })
        k.ring([0, 0.27, -0.02], 0.22, 0.055, brass, [-6, 0, 0])
        for (let i = 0; i < 7; i++) k.at({ pos: [0, 0.27, -0.02], rot: [-6, i * (360 / 7), 0] }, () => {
          k.cone([0, 0, 0.22], [0, i ? 0.3 : 0.42, 0.3], 0.07, brass)
          k.ball([0, i ? 0.32 : 0.45, 0.31], i ? 0.045 : 0.065, i ? brass : charge)
        })
        k.wear([0, 0.13, -0.01], [0.36, 0.4, 0.34])
      })
    })
  },
}

const statue = paint('#978b84', { grain: 0.07 }, ([x, y, z]) => (Math.abs(y + 0.1 + Math.sin(x * 5 + z * 3) * 0.16) < 0.035 ? crack : null))
const crack = paint('#57506a', { grain: 0.1 })
const basalt = paint('#625c70', { grain: 0.07 })
const magnet = paint('#d6453d', { gloss: 0.35 })
const pole = paint('#dfe5ee', { gloss: 0.4 })
const live = paint('#ffe95e', { glow: true })
const moltenCopper = paint('#ff9f3d', { glow: true })

const winding = (k: Rig, from: V3, to: V3, radius: number, turns: number, material: Material) => {
  const along: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const [x, y, z] = along.map((c) => c / Math.hypot(...along)) as V3
  const degrees = 180 / Math.PI
  for (let i = 0; i < turns; i++) {
    const t = turns === 1 ? 0.5 : i / (turns - 1)
    const swell = radius * (1 + Math.sin(t * Math.PI) * 0.08)
    k.ring([from[0] + along[0] * t, from[1] + along[1] * t, from[2] + along[2] * t], swell, 0.055, material, [Math.atan2(z, y) * degrees, 0, -Math.asin(x) * degrees])
  }
}

const tin = paint('#c3cbd8', { gloss: 0.6 })
const enamel = paint('#5a97c4', { gloss: 0.5 })
export const spoon = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.limb([0, 0, 0], [0, 0.34, 0], 0.03, 0.035, tin)
  k.ball([0, 0.42, 0], [0.09, 0.12, 0.04], tin)
})
const key = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.limb([0, 0, 0], [0, 0.26, 0], 0.03, 0.03, brass)
  k.ring([0, 0.35, 0], 0.075, 0.03, brass, [90, 0, 0])
  for (const y of [0.02, 0.09]) k.box([0.06, y, 0], [0.05, 0.022, 0.02], 0.01, brass)
})
const saucepan = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  k.limb([0, -0.08, 0], [0, 0.1, 0], 0.17, 0.19, enamel)
  k.ring([0, 0.12, 0], 0.19, 0.028, tin)
  k.limb([0.18, 0.06, 0], [0.5, 0.12, 0], 0.035, 0.045, soot)
})
// Everything in the kitchen that is not nailed down
function drawn(k: Rig, side: 1 | -1) {
  if (side === 1) {
    saucepan(k, [0.06, -0.62, 0.02], [0, 30, 172])
    spoon(k, [0.36, -0.4, 0.06], [0, 0, -106])
    key(k, [-0.32, -0.46, 0.1], [0, 0, 128])
  } else {
    key(k, [0.24, -0.5, 0.12], [0, 0, 164])
    spoon(k, [-0.02, -0.52, 0.12], [20, 0, 170])
    spoon(k, [-0.34, -0.44, 0.02], [0, 30, 118])
  }
}
const ivy = paint('#3f8f4c', { grain: 0.08 })
const ivyLight = paint('#76bd58', { grain: 0.08 })
// It has got as far as one shoulder
const IVY: V3[] = [[0.62, 0.1, -0.08], [0.66, 0.5, -0.06], [0.72, 0.96, 0.02], [0.66, 1.3, 0.26], [0.84, 1.62, 0.36], [0.92, 1.96, 0.16], [0.74, 2.04, -0.08]]
function ivyClimb(k: Rig, p: Pose) {
  k.tube(IVY, 0.04, 0.025, ivy)
  IVY.slice(1).forEach(([x, y, z], i) => [-1, 0, 1].forEach((side) => k.plate([[0, -0.02], [0.12, 0.05], [0.08, 0.18], [0, 0.26], [-0.08, 0.18], [-0.12, 0.05]], 0.04, (i + side) % 2 ? ivy : ivyLight, {
    pos: [x + side * 0.05 + 0.04, y - 0.06 + Math.abs(side) * 0.08, z + 0.06 - side * 0.06], rot: [-20, 34, side * 70 + i * 24 + wave(p, 4, i * 0.1)],
  })))
}

// Stone ape wound in copper coils, magnets for fists
const coilossus: Creature = {
  id: 'coilossus', size: 1, head: { at: [0, 2.0, 0.6], r: 0.64 },
  build(k, p) {
    const reaching = p.special === 0.5
    const holding = p.special === 1
    const hum = wave(p, 0.02) * (1 - p.sleep * 0.5)
    const hot = p.cast || p.special ? moltenCopper : copper
    // Sits back between its own feet
    const sit = p.sleep * 0.34 + p.rest * 0.3
    const lamp = p.sleep ? pole : live
    k.both(() => {
      k.box([0.36 + sit * 0.3, 0.2, -0.3 + sit * 1.3], [0.21, 0.2, 0.3], 0.12, basalt)
      k.box([0.36 + sit * 0.3, 0.52 - sit * 0.6, -0.36 + sit * 0.7], [0.22, 0.26, 0.26], 0.14, statue)
    })
    steady(k, p, coilossus.head, () => {
      k.at({ pos: [0, hum - p.wind * 0.05 - sit + p.walk * 0.12, -sit * 0.34 - (p.special ? 0.16 : 0)], rot: [-p.wind * 10 + p.sleep * 7 - p.joy * 5, p.strike * 14 - p.wind * 10, p.walk * wave(p, 3)] }, () => {
        k.limb([0, 0.62, -0.32], [0, 1.1, -0.18], 0.36, 0.36, soot)
        winding(k, [0, 0.68, -0.31], [0, 1.08, -0.19], 0.42, 5, hot)
        k.soft(0.12, () => {
          k.box([0, 1.52, 0], [0.66, 0.44, 0.44], 0.3, statue, [14, 0, 0])
          k.both(() => k.ball([0.3, 1.46, 0.36], [0.3, 0.24, 0.16], statue))
        })
        k.limb([-0.46, 1.62, -0.6], [0.46, 1.62, -0.6], 0.26, 0.26, soot)
        winding(k, [-0.38, 1.62, -0.6], [0.38, 1.62, -0.6], 0.3, 7, hot)
        k.both(() => {
          k.ball([0.52, 1.62, -0.6], [0.1, 0.36, 0.36], basalt)
          k.limb([0.28, 1.9, -0.62], [0.32, 2.2, -0.7], 0.08, 0.06, pole)
          k.ball([0.33, 2.26, -0.72], 0.1, lamp)
        })
        k.both((side) => {
          const swing = side === -1 ? p.strike : 0
          const stride = p.walk * wave(p, 9, side * 0.25)
          const raise = p.cast * 34 + swing * 74 - p.strike * 10 - p.wind * (side === -1 ? 34 : 0) + stride + sit * 132 + p.joy * 30 + p.eat * (side === 1 ? 26 : 0) + (reaching ? 46 : holding ? 40 : 0)
          const spread = p.joy * 16 + (reaching ? -12 : holding ? 3 : 0) - sit * 20
          k.at({ pos: [0.78, 1.72, 0.04], rot: [-raise, 0, wave(p, 1.5, 0.2) + p.cast * 14 + spread] }, () => {
            k.box([0.04, 0.02, 0], [0.3, 0.3, 0.32], 0.18, statue)
            k.limb([0.08, -0.1, 0.02], [0.18, -0.52, 0.12], 0.19, 0.17, basalt)
            k.limb([0.18, -0.52, 0.12], [0.2, -1.0, 0.36], 0.21, 0.2, soot)
            winding(k, [0.18, -0.52, 0.13], [0.2, -0.92, 0.32], 0.25, 5, hot)
            k.at({ pos: [0.2, -1.04, 0.38], rot: [-18, 8, 0] }, () => {
              const bend: V3[] = [[-0.23, -0.3, 0], [-0.23, -0.12, 0], [-0.15, 0.04, 0], [0, 0.1, 0], [0.15, 0.04, 0], [0.23, -0.12, 0], [0.23, -0.3, 0]]
              k.tube(bend, 0.15, 0.15, magnet)
              for (const x of [-0.23, 0.23]) k.limb([x, -0.34, 0], [x, -0.47, 0], 0.16, 0.16, pole)
              if (holding) drawn(k, side)
              const beat = Math.round(p.t * 6) + (side === 1 ? 0 : 1)
              if (p.sleep) return
              if (p.cast || p.special || p.wind || swing || beat % 3 === 0) k.tube([[-0.2, -0.36, 0.14], [-0.07, -0.28, 0.17], [0.05, -0.42, 0.17], [0.2, -0.34, 0.14]], 0.035, 0.035, live)
            })
          })
        })
        const bow = p.sleep * 20 + p.eat * 20 + p.sad * 18 - p.joy * 6 - (reaching ? 4 : 0) + (holding ? 8 : 0)
        k.at({ pos: [0, 1.86, 0.48], rot: [wave(p, 2, 0.15) - p.strike * 14 - p.cast * 16 + p.hurt * 12 + bow, holding ? 12 : 0, p.rest * 7 + p.sleep * 5] }, () => {
          k.soft(0.08, () => {
            k.box([0, 0.06, 0], [0.31, 0.3, 0.28], 0.16, statue)
            k.box([0, 0.16, 0.2], [0.33, 0.09, 0.14], 0.07, basalt)
            k.box([0, -0.16, 0.2], [0.24, 0.16, 0.18], 0.11, basalt)
          })
          k.limb([0, 0.3, -0.06], [0, 0.42, -0.1], 0.2, 0.14, soot)
          winding(k, [0, 0.33, -0.07], [0, 0.45, -0.11], 0.18, 2, hot)
          k.line([[-0.16, -0.16, 0.39], [-0.08, -0.13, 0.4], [0.08, -0.13, 0.4], [0.16, -0.16, 0.39]], ink)
          const wide = holding ? 1.5 : 1
          k.both(() => k.eye([0.14, 0.04, 0.33], [0.25, 0, 1], [0.085 * wide, 0.07 * wide], { style: 'glow', iris: '#ffb52e', white: '#fff6b8', tilt: p.sad * -16 }))
          k.wear([0, 0.06, 0.02], [0.33, 0.32, 0.31])
        })
        if (k.skin) k.at({ pos: [0, sit, 0] }, () => ivyClimb(k, p))
      })
    })
  },
}

export const SPARK: Creature[] = [hopfuse, jackafuse, thunderjack, filabee, regalamp, coilossus]
