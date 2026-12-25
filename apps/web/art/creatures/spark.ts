import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'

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
const flicker = (p: Pose, delay = 0) => 0.85 + Math.abs(wave(p, 0.3, delay)) + p.cast * 0.7 + p.wind * 0.25 - p.hurt * 0.5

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

const leveret = paint('#4b4960', {}, ([x, y, z]) => (z < -0.2 && Math.abs(x + Math.sin(y * 9) * 0.1) < 0.13 ? copper : null))

// Hare leveret, one ear a lit fuse
const hopfuse: Creature = {
  id: 'hopfuse', size: 0.9, head: { at: [0.06, 1.46, 0.2], r: 0.62 },
  build(k, p) {
    const leap = p.strike
    k.at({ pos: [0, leap * 0.35, leap * 0.2 - p.wind * 0.1], rot: [leap * 10, 0, 0] }, () => {
      k.soft(0.12, () => {
        k.limb([0, 0.42, -0.14], [0, 0.95 - p.wind * 0.08, 0.1], 0.3, 0.19, leveret)
        k.both(() => k.ball([0.21, 0.36, -0.1], [0.17, 0.28, 0.3], leveret))
      })
      k.ball([0, 0.72, 0.14], [0.17, 0.26, 0.17], ash)
      k.ball([0, 0.34, -0.48], [0.15, 0.16, 0.15], ash)
      k.both((side) => {
        k.tube([[0.27, 0.14 - leap * 0.05, -0.18 - leap * 0.3], [0.29, 0.08 - leap * 0.12, 0.12 - leap * 0.45], [0.3, 0.08 - leap * 0.2, 0.42 - leap * 0.65]], 0.1, 0.075, char)
        k.ball([0.3, 0.08 - leap * 0.2, 0.45 - leap * 0.65], [0.085, 0.07, 0.1], copper)
        const reach = leap * 0.35 + wave(p, 0.02, side * 0.2)
        k.limb([0.15, 0.82, 0.18], [0.17, 0.56 + reach * 0.5, 0.32 + reach * 0.4], 0.085, 0.06, char)
        k.limb([0.17, 0.56 + reach * 0.5, 0.32 + reach * 0.4], [0.11, 0.42 + reach, 0.42 + reach], 0.06, 0.065, copper)
      })
      k.at({ pos: [0, 1.2 - p.wind * 0.1, 0.18], rot: [wave(p, 2) - p.wind * 8 + p.hurt * 6, 0, wave(p, 3, 0.2)], scale: 1.16 }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.29, 0.28, 0.32], hareHead)
          k.limb([0, -0.05, 0.18], [0, -0.1, 0.4], 0.17, 0.11, ash)
        })
        k.ball([0, -0.03, 0.5], [0.05, 0.04, 0.04], copper)
        k.line([[-0.06, -0.15, 0.48], [0, -0.13, 0.51], [0.06, -0.15, 0.48]], ink)
        k.both(() => k.eye([0.21, 0.06, 0.2], [0.8, 0.05, 1], [0.13, 0.15], { style: 'bold', iris: '#f09a35' }))
        k.at({ pos: [-0.14, 0.22, -0.06], rot: [-20 - p.strike * 40 - p.hurt * 20, 0, 58 + wave(p, 7, 0.3) - p.wind * 20 + p.hurt * 26] }, () => ear(k, 0.72, char, copper))
        k.at({ pos: [0.14, 0.2, -0.06], rot: [-6 - p.strike * 34 - p.wind * 16 - p.hurt * 22, 0, wave(p, 5) - p.hurt * 24] }, () => {
          k.plate([[-0.08, 0], [0.08, 0], [0.13, 0.26], [0.06, 0.5], [-0.06, 0.5], [-0.12, 0.26]], 0.06, char, { round: 0.03 })
          k.plate([[-0.03, 0.06], [0.03, 0.06], [0.07, 0.26], [0, 0.4], [-0.07, 0.26]], 0.04, copper, { pos: [0, 0, 0.045], round: 0.01 })
          k.tube([[0, 0.42, 0], [-0.02, 0.68, -0.02], [0.22, 0.76, -0.04], [0.24, 0.98, -0.02], [0.5, 0.94, 0], [0.62, 0.76, 0.02]], 0.07, 0.055, wire)
          spark(k, [0.66, 0.66, 0.03], 0.24 * flicker(p), p.t * 90)
        })
      })
    })
  },
}

const runner = paint('#4b4960', {}, ([x, y, z]) => (y < -0.5 ? ash : Math.abs(y - 0.1 - Math.abs(((z * 2.4) % 1) - 0.5) * 0.4) < 0.09 && Math.abs(x) > 0.4 ? copper : null))

// Jackalope with plug prong antlers, coiled to run
const jackafuse: Creature = {
  id: 'jackafuse', size: 0.92, head: { at: [0, 1.28, 0.85], r: 0.72 },
  build(k, p) {
    const dash = p.strike
    const coil = p.wind
    k.at({ pos: [0, dash * 0.22, dash * 0.25 - coil * 0.12], rot: [-dash * 8 + coil * 4, 0, 0] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.82 + coil * 0.06, -0.52], [0.33, 0.36, 0.42], runner)
        k.ball([0, 0.74, 0], [0.26, 0.27, 0.44], runner)
        k.ball([0, 0.6 - coil * 0.08, 0.42], [0.28, 0.29, 0.34], runner)
        k.limb([0, 0.68 - coil * 0.08, 0.55], [0, 0.96 - coil * 0.1, 0.8], 0.21, 0.17, char)
      })
      k.both((side) => {
        const kick = dash * 0.6
        k.ball([0.29, 0.62, -0.52 - kick * 0.2], [0.16, 0.34, 0.33], char, [dash * 30, 0, 0])
        k.limb([0.32, 0.42, -0.32 - kick * 0.7], [0.34, 0.24 + dash * 0.05, -0.86 - kick * 0.6], 0.13, 0.08, char)
        k.limb([0.34, 0.24 + dash * 0.05, -0.86 - kick * 0.6], [0.35, 0.07, -0.42 - kick * 1.5], 0.075, 0.075, copper)
        const front = side * 0.1
        k.limb([0.2, 0.58 - coil * 0.08, 0.5], [0.23, 0.32, 0.48 + front + dash * 0.3], 0.11, 0.07, char)
        k.limb([0.23, 0.32, 0.48 + front + dash * 0.3], [0.23, 0.07 + dash * 0.1, 0.78 + front + dash * 0.35], 0.065, 0.075, copper)
      })
      const tail = [0, 1, 2, 3, 4].map((i): V3 => [Math.sin(i * 1.3) * 0.1 + wave(p, 0.03 * i, i * 0.1), 1.02 + i * 0.13 - dash * i * 0.08, -0.86 - i * 0.13])
      k.tube(tail, 0.055, 0.045, wire)
      spark(k, tail[4]!, 0.16 * flicker(p), p.t * 90)
      k.at({ pos: [0, 1.06 - coil * 0.12, 0.88], rot: [4 + coil * 6 - dash * 4 + wave(p, 2), 0, 0] }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.26, 0.25, 0.32], hareHead)
          k.limb([0, -0.05, 0.16], [0, -0.11, 0.46], 0.16, 0.1, ash)
        })
        k.ball([0, -0.05, 0.55], [0.05, 0.04, 0.04], soot)
        k.line([[-0.07, -0.17, 0.5], [0, -0.15, 0.54], [0.07, -0.17, 0.5]], ink)
        k.both(() => {
          k.eye([0.19, 0.06, 0.2], [0.8, 0.05, 1], [0.12, 0.12], { style: 'angry', iris: '#f6a63a' })
          k.at({ pos: [0.15, 0.16, -0.14], rot: [-68 + wave(p, 4, 0.1) - dash * 14 + coil * 10, 0, -14 - p.hurt * 20] }, () => ear(k, 1.05, char, copper))
          k.at({ pos: [0.12, 0.2, 0.02], rot: [-6 + dash * 26, 0, -32] }, () => {
            k.limb([0, 0, 0], [0, 0.32, 0], 0.055, 0.05, copper)
            k.limb([-0.12, 0.34, 0], [0.12, 0.34, 0], 0.06, 0.06, soot)
            for (const x of [-0.13, 0.13]) k.box([x, 0.6, 0], [0.035, 0.24, 0.06], 0.02, copper)
            if (coil || p.cast) spark(k, [0, 0.82, 0], 0.17 * flicker(p), 20)
          })
        })
      })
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

// Tall boxing hare crowned with lightning rods
const thunderjack: Creature = {
  id: 'thunderjack', size: 1, head: { at: [0, 2.6, 0.24], r: 0.92 },
  build(k, p) {
    const crouch = p.wind * 0.14 + p.hurt * 0.05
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
        const guard = p.cast * 0.5 + wave(p, 0.03, side * 0.25)
        const elbow: V3 = [0.62, 1.38 + punch * 0.4 + guard * 0.6, 0.2 + punch * 0.3 - p.wind * 0.2]
        const fist: V3 = [0.42 - punch * 0.1 + guard * 0.4, 1.7 + guard + punch * 0.25, 0.54 + punch * 0.62 - p.wind * 0.14]
        k.ball([0.4, 1.7, 0.02], [0.2, 0.21, 0.22], stormcoat)
        k.limb([0.43, 1.68, 0.02], elbow, 0.14, 0.1, stormcoat)
        k.limb(elbow, fist, 0.1, 0.11, copper)
        k.ball(fist, [0.17, 0.17, 0.18], copper)
        if (p.cast || punch > 0.5) spark(k, [fist[0], fist[1] + 0.05, fist[2] + 0.2], 0.34, 20)
      })
      k.ring([0, 1.93, 0.1], 0.27, 0.12, scarf, [14, 0, 0])
      for (const [length, back, lift, delay] of [[7, 12, 58, 0], [5, 30, 26, 0.4]] as const) {
        k.plate(jag(length, 0.17, (i) => wave(p, 0.025 * i, i * 0.12 + delay)), 0.04, scarf, {
          pos: [0.16, 1.92, -0.14], rot: [back, 0, lift + wave(p, 5, delay) + p.strike * 26 - p.wind * 16], round: 0.015,
        })
      }
      k.at({ pos: [0, 2.3, 0.22], rot: [p.strike * 4 - p.wind * 6 - p.cast * 14 + wave(p, 1.5), p.strike * 18 - p.wind * 14, 0], scale: 1.24 }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.25, 0.26, 0.29], stormcoat)
          k.limb([0, -0.05, 0.14], [0, -0.13, 0.42], 0.16, 0.1, ruff)
        })
        k.ball([0, -0.07, 0.51], [0.05, 0.04, 0.04], soot)
        k.line([[-0.08, -0.19, 0.46], [0, -0.17, 0.5], [0.08, -0.19, 0.46]], ink)
        k.both(() => {
          k.eye([0.19, 0.05, 0.19], [0.75, 0, 1], [0.13, 0.12], { style: 'angry', iris: '#ffd23f' })
          k.at({ pos: [0.13, 0.16, -0.12], rot: [-62 + wave(p, 4, 0.15) - p.strike * 12, 0, -20 - p.hurt * 16] }, () => ear(k, 0.95, stormcoat, copper))
          k.at({ pos: [0.12, 0.2, 0.04], rot: [-6, 0, 0] }, () => {
            const trunk: V3[] = [[0, 0, 0], [0.18, 0.24, -0.02], [0.44, 0.38, -0.04], [0.56, 0.68, -0.04]]
            const tines: [V3, V3][] = [[trunk[1]!, [0.1, 0.54, 0.1]], [trunk[2]!, [0.78, 0.42, 0.04]], [[0.5, 0.52, -0.04], [0.32, 0.78, 0]]]
            k.tube(trunk, 0.07, 0.045, copper)
            k.ball(trunk[3]!, 0.075, p.cast ? charge : brass)
            for (const [from, to] of tines) {
              k.limb(from, to, 0.05, 0.035, copper)
              k.ball(to, 0.07, p.cast ? charge : brass)
            }
          })
        })
        if (p.cast || p.wind) spark(k, [0, 0.78, 0], 0.26, 0)
      })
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
const glass = (p: Pose) => paint(p.cast ? '#fff6c4' : '#ffe58a', { glow: true }, glassMark(p.hurt > 0))
const steel = paint('#aab2c8', { gloss: 0.4 })
const fuzz = paint('#d99238', { shade: '#5a1f4c' }, ([, y, z]) => (z < 0.2 && Math.abs(y + 0.05) < 0.22 ? cocoa : null))
const beeFace = paint('#4a3044', { gloss: 0.1 }, ([x, y, z]) => (z > 0.3 && y < 0.42 - Math.abs(Math.abs(x) - 0.45) * 0.9 ? cream : null))
const cocoa = paint('#4a3044', { gloss: 0.1 })
const membrane = paint('#d6ecf2', { shade: '#5f7fc0' }, ([x, y]) => (Math.abs(x) < 0.03 || Math.abs(Math.abs(x) - y * 0.35) < 0.025 ? vein : null))
const vein = paint('#8fb4cc')
const wing: V2[] = [[-0.05, 0], [0.05, 0], [0.24, 0.42], [0.26, 0.74], [0.08, 0.94], [-0.14, 0.86], [-0.22, 0.5]]

// Fat bee whose abdomen is a lit light bulb
const filabee: Creature = {
  id: 'filabee', size: 0.86, head: { at: [0, 2.08, 0.3], r: 0.62 },
  build(k, p) {
    const buzz = Math.cos(p.t * Math.PI * 6)
    k.at({ pos: [0, 0.32 + wave(p, 0.07) + p.wind * 0.1 + p.strike * 0.25, p.strike * 0.3], rot: [-8 - p.strike * 46 + p.wind * 22, 0, wave(p, 3, 0.25)] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.5, -0.04], [0.56, 0.52, 0.56], glass(p))
        k.limb([0, 0.76, -0.02], [0, 1.0, 0], 0.36, 0.27, glass(p))
      })
      for (const [y, size] of [[1.0, 0.27], [1.1, 0.29], [1.2, 0.27]] as const) k.ring([0, y, 0], size - 0.02, 0.06, steel, [0, 0, 6])
      k.limb([0, 0.95, 0], [0, 1.2, 0], 0.24, 0.24, soot)
      k.cone([0, 0.02, -0.06], [0, -0.18, -0.08], 0.07, steel)
      k.ball([0, 1.48, -0.04], [0.5, 0.38, 0.47], fuzz)
      k.soft(0.05, () => {
        for (const angle of [-76, -38, 0, 38, 76]) k.at({ rot: [0, angle, 0] }, () => k.ball([0, 1.5, 0.36], [0.17, 0.15, 0.14], cream))
      })
      k.at({ pos: [0, 1.74, 0.34], rot: [wave(p, 3, 0.1) + p.strike * 26 + p.hurt * 10, 0, 0] }, () => {
        k.ball([0, 0, 0], [0.38, 0.33, 0.32], beeFace)
        k.line([[-0.08, -0.14, 0.3], [-0.03, -0.19, 0.3], [0.03, -0.19, 0.3], [0.08, -0.14, 0.3]], ink)
        k.both(() => {
          k.eye([0.2, 0.03, 0.27], [0.55, 0.05, 1], [0.14, 0.17], { style: 'bold', iris: '#9a5a2c' })
          k.tube([[0.1, 0.26, 0.08], [0.17, 0.46, 0.16], [0.28 + wave(p, 0.03), 0.54, 0.28]], 0.035, 0.03, cocoa)
          k.ball([0.28 + wave(p, 0.03), 0.54, 0.3], 0.07, charge)
        })
      })
      k.both(() => {
        k.limb([0.36, 1.34, 0.2], [0.48, 1.12, 0.34], 0.065, 0.05, cocoa)
        k.limb([0.48, 1.12, 0.34], [0.33, 0.96, 0.46], 0.05, 0.055, cocoa)
        k.at({ pos: [0.16, 1.72, -0.3], rot: [-24, -20, -48 + buzz * 16 - p.cast * 10] }, () => k.plate(wing, 0.025, membrane, { round: 0.015 }))
        k.at({ pos: [0.18, 1.58, -0.32], rot: [-20, -16, -92 + buzz * 14], scale: 0.7 }, () => k.plate(wing, 0.03, membrane, { round: 0.015 }))
      })
    })
  },
}

const velvet = paint('#6a3560', { shade: '#241048' }, ([, y]) => (Math.abs(y + 0.3) < 0.09 ? brass : null))
const mask = paint('#6a3560', { shade: '#241048' }, ([x, y, z]) => (z > 0.2 && y < 0.5 - Math.abs(Math.abs(x) - 0.4) * 1.1 ? cream : null))
const gown = (p: Pose) => paint(p.cast ? '#fff6c4' : '#ffdf8a', { glow: true }, (u) => {
  const angle = Math.atan2(u[0], u[2])
  if (Math.abs(u[1] - 0.42) < 0.05) return brass
  return Math.abs(((angle * 4) / Math.PI + 8) % 1 - 0.5) > 0.44 ? brass : p.hurt ? glassDim : null
})
const crystal = paint('#bfeaf2', { gloss: 0.6 })
const flame = (p: Pose) => paint(p.cast ? '#fff6c4' : '#ffe58a', { glow: true }, ([x, y, z]) => (Math.abs(towardViewer(x, z)) < 0.16 && y < 0.35 ? filament : p.hurt ? glassDim : null))
const queenWing = paint('#f6e2b0', { shade: '#a05a80' }, ([x, y]) => (Math.abs(x) < 0.025 || Math.abs(Math.abs(x) - y * 0.3) < 0.022 || Math.abs(y - 0.55) < 0.02 ? brass : null))

// Queen bee worn as a chandelier, three bulbs lit
const regalamp: Creature = {
  id: 'regalamp', size: 0.96, head: { at: [0, 2.5, 0.2], r: 0.72 },
  build(k, p) {
    const buzz = Math.cos(p.t * Math.PI * 6)
    const lift = 0.36 + wave(p, 0.06) + p.wind * 0.08
    k.at({ pos: [0, lift, p.strike * 0.2], rot: [p.wind * 8 - p.strike * 20, 0, wave(p, 2, 0.25)] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.62, 0], [0.44, 0.5, 0.44], gown(p))
        k.limb([0, 0.9, 0], [0, 1.24, 0], 0.3, 0.17, gown(p))
      })
      k.cone([0, 0.16, 0], [0, -0.2, 0], 0.13, brass)
      k.ring([0, 1.26, 0], 0.19, 0.06, brass)
      k.limb([0, 1.24, 0], [0, 1.62, 0.02], 0.15, 0.27, velvet)
      k.soft(0.05, () => {
        for (let i = 0; i < 8; i++) k.at({ rot: [0, i * 45, 0] }, () => k.ball([0, 1.82, 0.24], [0.15, 0.13, 0.13], cream))
      })
      k.both((side) => {
        const swing = wave(p, 0.03, side * 0.2) + p.strike * 0.1 + p.cast * 0.14
        k.tube([[0.14, 1.3, 0.04], [0.42, 1.06, 0.1], [0.78, 0.98 + swing * 0.5, 0.12], [0.98, 1.16 + swing, 0.12]], 0.06, 0.05, brass)
        k.limb([0.98, 1.16 + swing, 0.12], [0.98, 1.24 + swing, 0.12], 0.16, 0.1, brass)
        k.soft(0.1, () => {
          k.ball([0.98, 1.46 + swing, 0.12], [0.18, 0.21, 0.18], flame(p))
          k.cone([0.98, 1.56 + swing, 0.12], [0.98, 1.86 + swing, 0.12], 0.12, flame(p))
        })
        for (const [x, y, drop] of [[0.44, 1.0, 0.2], [0.72, 0.92, 0.26], [0.98, 1.08 + swing, 0.24]] as const) k.at({ pos: [x, y - 0.05, 0.12], rot: [0, 0, wave(p, 10, x)] }, () =>
          k.plate([[0, 0], [0.07, -drop * 0.6], [0, -drop], [-0.07, -drop * 0.6]], 0.06, crystal))
        k.limb([0.24, 1.6, 0.12], [0.36, 1.36, 0.3], 0.055, 0.045, cocoa)
        k.limb([0.36, 1.36, 0.3], [0.1, 1.38 + p.cast * 0.5, 0.42], 0.045, 0.05, cocoa)
        k.at({ pos: [0.14, 1.78, -0.26], rot: [-20, -16, -34 + buzz * 9 - p.cast * 8], scale: [1.05, 1.4, 1] }, () => k.plate(wing, 0.025, queenWing, { round: 0.015 }))
        k.at({ pos: [0.16, 1.62, -0.28], rot: [-18, -14, -76 + buzz * 8], scale: [0.9, 1.05, 1] }, () => k.plate(wing, 0.03, queenWing, { round: 0.015 }))
      })
      k.at({ pos: [0, 2.12, 0.1], rot: [wave(p, 2, 0.1) + p.strike * 10 + p.hurt * 10 - p.cast * 12, 0, 0] }, () => {
        k.ball([0, 0, 0], [0.33, 0.35, 0.31], mask)
        k.line([[-0.06, -0.19, 0.27], [0, -0.21, 0.28], [0.06, -0.19, 0.27]], '#a03a4c')
        k.both(() => {
          k.eye([0.16, 0.02, 0.27], [0.5, 0, 1], [0.12, 0.13], { style: 'calm', iris: '#c98a2a' })
          k.tube([[0.16, 0.24, 0.12], [0.34, 0.42, 0.16], [0.48 + wave(p, 0.02), 0.36, 0.2]], 0.035, 0.025, cocoa)
          k.ball([0.5 + wave(p, 0.02), 0.34, 0.21], 0.06, brass)
        })
        k.ring([0, 0.27, -0.02], 0.22, 0.055, brass, [-6, 0, 0])
        for (let i = 0; i < 7; i++) k.at({ pos: [0, 0.27, -0.02], rot: [-6, i * (360 / 7), 0] }, () => {
          k.cone([0, 0, 0.22], [0, i ? 0.3 : 0.42, 0.3], 0.07, brass)
          k.ball([0, i ? 0.32 : 0.45, 0.31], i ? 0.045 : 0.065, i ? brass : charge)
        })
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

// Stone ape wound in copper coils, magnets for fists
const coilossus: Creature = {
  id: 'coilossus', size: 1, head: { at: [0, 2.0, 0.6], r: 0.64 },
  build(k, p) {
    const hum = wave(p, 0.02)
    const hot = p.cast ? moltenCopper : copper
    k.both(() => {
      k.box([0.36, 0.2, -0.3], [0.21, 0.2, 0.3], 0.12, basalt)
      k.box([0.36, 0.52, -0.36], [0.22, 0.26, 0.26], 0.14, statue)
    })
    k.at({ pos: [0, hum - p.wind * 0.05, 0], rot: [-p.wind * 10, p.strike * 14 - p.wind * 10, 0] }, () => {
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
        k.ball([0.33, 2.26, -0.72], 0.1, live)
      })
      k.both((side) => {
        const swing = side === -1 ? p.strike : 0
        const raise = p.cast * 34 + swing * 74 - p.strike * 10 - p.wind * (side === -1 ? 34 : 0)
        k.at({ pos: [0.78, 1.72, 0.04], rot: [-raise, 0, wave(p, 1.5, 0.2) + p.cast * 14] }, () => {
          k.box([0.04, 0.02, 0], [0.3, 0.3, 0.32], 0.18, statue)
          k.limb([0.08, -0.1, 0.02], [0.18, -0.52, 0.12], 0.19, 0.17, basalt)
          k.limb([0.18, -0.52, 0.12], [0.2, -1.0, 0.36], 0.21, 0.2, soot)
          winding(k, [0.18, -0.52, 0.13], [0.2, -0.92, 0.32], 0.25, 5, hot)
          k.at({ pos: [0.2, -1.04, 0.38], rot: [-18, 8, 0] }, () => {
            const bend: V3[] = [[-0.23, -0.3, 0], [-0.23, -0.12, 0], [-0.15, 0.04, 0], [0, 0.1, 0], [0.15, 0.04, 0], [0.23, -0.12, 0], [0.23, -0.3, 0]]
            k.tube(bend, 0.15, 0.15, magnet)
            for (const x of [-0.23, 0.23]) k.limb([x, -0.34, 0], [x, -0.47, 0], 0.16, 0.16, pole)
            const beat = Math.round(p.t * 6) + (side === 1 ? 0 : 1)
            if (p.cast || p.wind || swing || beat % 3 === 0) k.tube([[-0.2, -0.36, 0.14], [-0.07, -0.28, 0.17], [0.05, -0.42, 0.17], [0.2, -0.34, 0.14]], 0.035, 0.035, live)
          })
        })
      })
      k.at({ pos: [0, 1.86, 0.48], rot: [wave(p, 2, 0.15) - p.strike * 14 - p.cast * 16 + p.hurt * 12, 0, 0] }, () => {
        k.soft(0.08, () => {
          k.box([0, 0.06, 0], [0.31, 0.3, 0.28], 0.16, statue)
          k.box([0, 0.16, 0.2], [0.33, 0.09, 0.14], 0.07, basalt)
          k.box([0, -0.16, 0.2], [0.24, 0.16, 0.18], 0.11, basalt)
        })
        k.limb([0, 0.3, -0.06], [0, 0.42, -0.1], 0.2, 0.14, soot)
        winding(k, [0, 0.33, -0.07], [0, 0.45, -0.11], 0.18, 2, hot)
        k.line([[-0.16, -0.16, 0.39], [-0.08, -0.13, 0.4], [0.08, -0.13, 0.4], [0.16, -0.16, 0.39]], ink)
        k.both(() => k.eye([0.14, 0.04, 0.33], [0.25, 0, 1], [0.085, 0.07], { style: 'glow', iris: '#ffb52e', white: '#fff6b8' }))
      })
    })
  },
}

export const SPARK: Creature[] = [hopfuse, jackafuse, thunderjack, filabee, regalamp, coilossus]
