import type { V2, V3 } from '../kit/math.ts'
import { paint, tint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { daisy, glassRuff } from '../outfits/ember.ts'
import { drawn, early, late } from './tide.ts'

const hot = paint('#ffd966', { glow: true })
const blaze = paint('#ff7a1f', { glow: true }, ([, y]) => (y < 0.34 ? hot : null))
const coal = paint('#ff8a2a', { glow: true })
const ash = paint('#5b4a5e')
const hoof = paint('#2e2436', { gloss: 0.3 })
const horn = paint('#3a3040', { gloss: 0.35 }, ([, y]) => (y > 0.45 && y < 0.68 ? coal : null))
const rust = paint('#cc5030')
const INK = '#1d1428'

const cellJitter = (x: number, y: number, z: number, salt: number) => {
  const wild = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + salt * 53.3) * 43758.5453
  return wild - Math.floor(wild)
}
function cells([x, y, z]: V3, scale: number): [number, number] {
  const [px, py, pz] = [x * scale, y * scale, z * scale]
  let first = Infinity
  let second = Infinity
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) {
    const [cx, cy, cz] = [Math.floor(px) + i, Math.floor(py) + j, Math.floor(pz) + l]
    const d = Math.hypot(cx + cellJitter(cx, cy, cz, 1) - px, cy + cellJitter(cx, cy, cz, 2) - py, cz + cellJitter(cx, cy, cz, 3) - pz)
    if (d < first) [first, second] = [d, first]
    else if (d < second) second = d
  }
  return [first, second]
}
const nearCell = (u: V3, scale: number) => cells(u, scale)[0]
const onCrack = (u: V3, scale: number, width: number) => {
  const [first, second] = cells(u, scale)
  return second - first < width
}

function flame(k: Rig, p: Pose, [x, y, z]: V3, size: number, delay = 0) {
  const lick = (wave(p, 0.14, delay) + p.cast * 0.1) * size
  const tall = size * (1 + p.cast * 0.35 - p.hurt * 0.3)
  k.soft(0.12 * size, () => {
    k.limb([x, y, z], [x + lick, y + tall, z - 0.12 * size], 0.3 * size, 0.03, blaze)
    k.limb([x, y, z], [x + 0.32 * size + lick, y + 0.6 * tall, z], 0.2 * size, 0.03, blaze)
    k.limb([x, y, z], [x - 0.32 * size + lick, y + 0.55 * tall, z], 0.2 * size, 0.03, blaze)
  })
}

// Fires follow the mood
const mood = (p: Pose) => 1 + p.joy * 0.2 - p.sleep * 0.45 - p.sad * 0.45

const kidFur = paint('#cc5030', {}, ([, y, z]) => (y < -0.5 || z > 0.8 ? ash : null))
const sock = paint('#cc5030', {}, ([, y]) => (y > 0.62 ? ash : null))
const earSkin = paint('#cc5030', {}, ([x, y]) => (x > 0.08 && x < 0.34 && Math.abs(y) < 0.045 ? blush : null))
const blush = paint('#f0a184')

const charred = paint('#4a3440', {}, ([, y]) => (y > 0.86 || y < 0.14 ? hot : null))

const fireHoop = (k: Rig, p: Pose, at: V3, reach: number) => k.at({ pos: at }, () => {
  const count = 18
  const on = (i: number, far: number, turn = 0): V3 => {
    const angle = (i / count + p.t) * Math.PI * 2 + turn
    return [Math.cos(angle) * far, Math.sin(angle) * far, 0]
  }
  for (let i = 0; i < count; i++) {
    k.limb(on(i, reach), on(i + 1, reach), 0.075, 0.075, hot)
    k.cone(on(i, reach + 0.02), on(i, reach + (i % 2 ? 0.2 : 0.32), -0.22), 0.1, blaze)
  }
})

// Goat kid with coal-banded horns
const cinderkid: Creature = {
  id: 'cinderkid', size: 0.8, gait: 'hop', head: { at: [0, 1.5, 0.45], r: 0.72 },
  build(k, p) {
    const [bows, leaps] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const up = leaps * 0.42 + p.joy * 0.2
    const paw = p.wind * 0.28
    const leap = p.strike * 0.22
    const body: V3 = [0, up - lying * 0.4 - bows * 0.12, 0]
    const tuck = Math.max(leaps, p.joy * 0.6)
    k.at({ pos: body, rot: [bows * 14 - leaps * 16, 0, 0] }, () => k.soft(0.14, () => {
      k.ball([0, 0.74, -0.2], [0.35, 0.36, 0.5], kidFur)
      k.limb([0, 0.86, 0.14], [0, 1.14, 0.36], 0.27, 0.24, kidFur)
    }))
    k.both((side) => {
      const lift = side === 1 ? paw : 0
      const leg = (hip: V3, foot: V3, folded: [V3, V3], flying: [V3, V3], bowed: [V3, V3]) => {
        const at = (from: V3, n: 0 | 1) => drawn(from, [lying, folded[n]], [tuck, flying[n]], [bows, bowed[n]])
        const [top, low] = [at(hip, 0), at(foot, 1)]
        k.limb(top, low, hip[2] > 0 ? 0.13 : 0.17, 0.085, sock)
        return low
      }
      const fore = leg([0.2, 0.62, 0.12], [0.22, 0.2 + lift, 0.2 + leap + lift], [[0.2, 0.26, 0.12], [0.26, 0.12, 0.5]], [[0.2, 0.62 + up, 0.16], [0.22, 0.62 + up * 0.9, 0.66]], [[0.2, 0.36, 0.14], [0.26, 0.14, 0.52]])
      const toe = (from: V3, low: V3, moved: V3): V3 => drawn(from, [Math.max(lying, tuck, bows), [low[0] + moved[0], low[1] + moved[1], low[2] + moved[2]]])
      k.limb(toe([0.22, 0.17 + lift, 0.21 + leap + lift], fore, [0, 0, 0.03]), toe([0.22, 0.05 + lift, 0.25 + leap + lift], fore, [0, -0.02, 0.16]), 0.1, 0.12, hoof)
      const hind = leg([0.22, 0.62, -0.48], [0.24, 0.2, -0.54 - leap], [[0.22, 0.24, -0.46], [0.36, 0.13, -0.12]], [[0.22, 0.6 + up * 0.7, -0.5], [0.24, 0.24 + up * 0.9, -0.92]], [[0.22, 0.62, -0.48], [0.24, 0.2, -0.54]])
      k.limb(toe([0.24, 0.17, -0.54 - leap], hind, [0, -0.02, 0]), toe([0.24, 0.05, -0.5 - leap], hind, [0, lying ? -0.02 : -0.15, lying ? 0.16 : -tuck * 0.06]), 0.1, 0.12, hoof)
    })
    k.at({ pos: [0, 1.22 + body[1] - bows * 0.2 + leaps * 0.06, 0.42 + bows * 0.12], rot: [p.strike * 34 - p.wind * 16 + wave(p, 2) + bows * 6 - leaps * 8 + p.sleep * 12, p.view === 'front' ? 10 : -16, p.wind * 8 + bows * 10] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.22, 0.02], [0.41, 0.38, 0.4], rust)
        k.ball([0, 0.08, 0.34], [0.23, 0.19, 0.2], ash)
      })
      k.cone([0, -0.06, 0.34], [0, -0.26, 0.36], 0.09, ash)
      k.both(() => {
        k.tube([[0.17, 0.5, 0], [0.23, 0.7, -0.05], [0.31, 0.84, -0.18], [0.41, 0.87, -0.36]], 0.13, 0.06, horn)
        k.plate([[0, 0.07], [0.16, 0.13], [0.36, 0.08], [0.5, -0.04], [0.32, -0.12], [0.1, -0.11]], 0.05, earSkin, { pos: [0.34, 0.24, -0.04], rot: [0, 22, wave(p, 6) - 26 + p.wind * 22 - p.hurt * 20 - p.sad * 30 + (p.joy + bows + leaps) * 34] })
        k.eye([0.23, 0.26, 0.37], [0.5, 0.06, 1], 0.125, { style: p.sad ? 'calm' : 'bold', iris: '#ffb02e', look: [0, p.sad * -0.6] })
        k.ball([0.08, 0.16, 0.53], [0.03, 0.025, 0.02], hoof)
      })
      k.line([[-0.1, 0.03, 0.5], [0, -0.01, 0.53], [0.12, 0.05, 0.5]], INK)
      flame(k, p, [0, 0.55, 0.12], 0.3 * mood(p), 0.3)
      if (bows || p.eat) {
        k.limb([-0.5 + p.eat * 0.42, -0.02 - p.eat * 0.06, 0.52], [0.52, 0.05 - p.eat * 0.12, 0.5], 0.06, 0.05, charred)
        if (bows) k.both(() => flame(k, p, [0.54, 0.06, 0.5], 0.24, 0.2))
      }
      if (k.skin) k.at({ pos: [0, -0.16, -0.12], rot: [24, 0, 0] }, () => glassRuff(k, p, 0.46))
      k.wear([0, 0.24, 0.02], 0.42)
    })
    k.at({ pos: body, rot: [bows * 14 - leaps * 16, 0, 0] }, () => {
      k.tube([[0, 0.92, -0.6], [0, 1.08 - p.sad * 0.18, -0.78]], 0.1, 0.09, rust)
      flame(k, p, [0, 1.14 - p.sad * 0.2, -0.82], 0.46 * mood(p))
    })
    if (leaps) fireHoop(k, p, [0, 1.3, 0.1], 1.02)
  },
}

const lavaCoat = (width: number, light: Material) => ({
  crust: paint('#4b3a49', { grain: 0.08 }, (u) => (onCrack(u, 0.95, 0.09 * width) ? light : null)),
  thigh: paint('#4b3a49', { grain: 0.08 }, ([x, y, z]) => (onCrack([x * 0.8, y * 1.7, z * 0.8], 0.85, 0.1 * width) ? light : null)),
})
const cooled = paint('#8a4a40')
const [coatCalm, coatCold, coatFurious] = [lavaCoat(1, coal), lavaCoat(1, cooled), lavaCoat(1.7, hot)]
const shin = paint('#4b3a49', { grain: 0.08 })
const paleHoof = paint('#a08d8c', { gloss: 0.2 })
const mane = paint('#cc5030', {}, ([, y]) => (y < 0.2 ? ash : null))

const rosePetal = paint('#ff9dbb', { gloss: 0.8 })
const roseStem = paint('#ffe0a0', { gloss: 0.8 })

// It has never said who the rose is for
const glassRose = (k: Rig, at: V3, rot: V3) => k.at({ pos: at, rot }, () => {
  k.limb([0, 0, 0], [0, 0.42, 0], 0.028, 0.028, roseStem)
  k.ball([0, 0.52, 0], 0.09, roseStem)
  for (let i = 0; i < 6; i++) k.at({ pos: [0, 0.44, 0], rot: [0, i * 60, 0] }, () => k.ball([0, 0.08, 0.1], [0.08, 0.12, 0.04], rosePetal, [28, 0, 0]))
})

// Jagged, from under one hoof
function fissures(k: Rig, [x, z]: V2) {
  for (let i = 0; i < 6; i++) {
    const heading = i * 60 + 18
    k.at({ pos: [x, 0.015, z], rot: [0, heading, 0] }, () => {
      const far = [0.86, 0.7, 1.0, 0.74, 0.9, 0.66][i]!
      k.tube([[0, 0, 0.12], [0.1, 0, far * 0.35], [-0.06, 0, far * 0.62], [0.05, 0, far]], 0.07, 0.02, coal)
      k.cone([-0.06, 0, far * 0.62], [-0.02, 0.34 + (i % 2) * 0.16, far * 0.6], 0.08, blaze)
    })
  }
}

// Lean mountain buck in a cracked lava coat
const slagbuck: Creature = {
  id: 'slagbuck', size: 0.94, head: { at: [0, 2.4, 0.62], r: 0.7 },
  build(k, p) {
    const [seethes, stamps] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const low = lying * 0.88 + p.joy * 0.1
    const rear = p.joy * 11 + seethes * 7
    const lift = 0.16 + p.wind * 0.3 - p.strike * 0.1 + seethes * 0.5 - stamps * 0.16
    const reach = p.strike * 0.35
    const { crust, thigh } = p.sleep || p.sad ? coatCold : seethes || stamps ? coatFurious : coatCalm
    const above = (build: () => void) => k.at({ pos: [0, 1.2 - low, -0.66], rot: [-rear, 0, 0] }, () => k.at({ pos: [0, -1.2, 0.66] }, build))
    k.soft(0.16, () => above(() => {
      k.ball([0, 1.24, 0.22], [0.32, 0.42, 0.36], crust)
      k.ball([0, 1.26, -0.3], [0.27, 0.29, 0.5], crust)
      k.ball([0, 1.26, -0.66], [0.29, 0.32, 0.27], crust)
    }))
    const hoist = Math.sin((rear * Math.PI) / 180)
    k.both((side) => {
      const up = side === 1 ? lift : 0
      const fold = (at: V3, folded: V3, reared = at): V3 => drawn(at, [p.joy, reared], [lying, folded])
      const shoulder = fold([0.2, 1.1 + hoist * 0.96, 0.3], [0.2, 0.26, 0.3])
      const knee = fold([0.21, 0.68 + up, 0.4 + up + reach], [0.3, 0.2, 0.86], [0.21, 1.06, 0.82])
      const ankle = fold([0.21, 0.2 + up, 0.36 + up * 0.3 + reach], [0.26, 0.09, 0.42], [0.21, side === 1 ? 0.78 : 0.62, 0.62])
      k.soft(0.06, () => {
        k.limb(shoulder, knee, 0.16, 0.085, thigh)
        k.limb(knee, ankle, 0.08, 0.055, shin)
      })
      k.limb(drawn([0.21, 0.17 + up, 0.37 + up * 0.3 + reach], [Math.max(lying, p.joy), ankle]), fold([0.21, 0.05 + up, 0.42 + up * 0.3 + reach], [0.26, 0.09, 0.28], [0.21, side === 1 ? 0.64 : 0.48, 0.6]), 0.075, 0.1, paleHoof)
      const hock = fold([0.23, 0.48, -0.86 - reach], [0.34, 0.12, -0.2])
      const heel = fold([0.23, 0.2, -0.8 - reach], [0.34, 0.09, -0.44])
      k.soft(0.06, () => {
        const stifle = fold([0.24, 0.72, -0.6 - reach * 0.5], [0.34, 0.26, -0.42])
        k.limb(fold([0.2, 1.15, -0.66], [0.2, 0.3, -0.66]), stifle, 0.21, 0.1, thigh)
        k.limb(stifle, hock, 0.1, 0.07, shin)
        k.limb(hock, heel, 0.07, 0.06, shin)
      })
      k.limb(drawn([0.23, 0.17, -0.8 - reach], [lying, heel]), fold([0.23, 0.05, -0.75 - reach], [0.34, 0.09, -0.56]), 0.075, 0.1, paleHoof)
    })
    above(() => {
      k.at({ pos: [0, 1.5, 0.36], rot: [p.strike * 38 - p.wind * 12 + p.hurt * -8 + rear * 0.8 + p.joy * 14 + stamps * 20 + p.sleep * 26, p.view === 'front' ? 8 : -14, 0] }, () => {
        k.soft(0.12, () => {
          k.limb([0, -0.1, -0.06], [0, 0.5, 0.12], 0.29, 0.18, mane)
          k.ball([0, 0.68, 0.2], [0.21, 0.22, 0.26], rust)
          k.limb([0, 0.62, 0.32], [0, 0.48, 0.62], 0.16, 0.11, ash)
        })
        const crest = p.sleep || p.sad ? 0.6 : 1 + (p.joy + seethes + stamps) * 0.4
        for (const [y, z, r] of [[0.1, -0.24, 10], [0.36, -0.12, 0], [0.62, -0.02, -14]] as const) k.plate([[0, -0.12], [0.3 * crest, 0.1], [0.06, 0.16]], 0.07, blaze, { pos: [0, y, z], rot: [0, 90, r + wave(p, 8, y)] })
        k.cone([0, 0.42, 0.52], [0, 0.08, 0.52 + wave(p, 0.04)], 0.1, ash)
        k.both(() => {
          k.tube([[0.1, 0.84, 0.16], [0.18, 1.12, -0.04], [0.29, 1.4, -0.04], [0.37, 1.57, 0.2], [0.38, 1.54, 0.5], [0.34, 1.36, 0.68]], 0.12, 0.035, horn)
          k.plate([[0, 0.05], [0.18, 0.09], [0.4, 0], [0.18, -0.08]], 0.05, earSkin, { pos: [0.17, 0.72, 0.1], rot: [0, 30, wave(p, 5) - 6 - p.hurt * 25 - p.sad * 36 - (seethes + stamps) * 20] })
          k.eye([0.165, 0.7, 0.36], [0.85, 0.05, 1], [0.1, 0.1], { style: seethes || stamps ? 'angry' : 'calm', iris: '#ffb02e', tilt: 8, look: [0, p.sad * -0.6] })
          k.ball([0.05, 0.52, 0.72], [0.03, 0.025, 0.02], hoof)
        })
        k.line([[-0.07, 0.4, 0.68], [0.07, 0.4, 0.68]], INK)
        if (p.eat) k.ball([0, 0.36 - (1 - p.eat) * 0.12, 0.78], 0.1, coal)
        if (k.skin) k.at({ pos: [0, 0.3, 0.02], rot: [20, 0, 0] }, () => glassRuff(k, p, 0.44))
        k.wear([0, 0.7, 0.2], 0.27)
      })
    })
    above(() => {
      k.tube([[0, 1.45, -0.84], [0, 1.52 - p.sad * 0.14, -1.0]], 0.09, 0.07, shin)
      flame(k, p, [0, 1.56 - p.sad * 0.16, -1.04], 0.55 * mood(p))
    })
    if (p.rest) glassRose(k, [-0.2, 0.06, 1.02], [58, 40, 0])
    if (stamps) fissures(k, [0.21, 0.42])
  },
}

const slab = paint('#6d5a62', { grain: 0.14 })
const iron = paint('#59607a', { gloss: 0.45 })
const steel = paint('#8089a3', { gloss: 0.5 })
const heat = (t: number): Material => (t < 0.15 ? paint(tint('#59404a', '#c8431f', t / 0.15)) : paint(tint('#ff7a1f', '#fff6d8', Math.min(1, (t - 0.15) * 1.5)), { glow: true }))
const dimCoal = paint('#b04a34')
const whiteHot = paint('#fff6d8', { glow: true })
const COIL = 16
const HEAT = Array.from({ length: COIL }, (_, i) => heat(i / (COIL - 1)))
const COLD = Array.from({ length: COIL }, (_, i) => paint(tint('#59404a', '#c8562f', i / (COIL - 1)), { gloss: 0.3 }))
const coil = Array.from({ length: COIL + 1 }, (_, i): V3 => {
  const t = i / COIL
  const angle = (0.5 + t * 2.05) * Math.PI
  const reach = 0.5 - t * 0.33
  return [t * 0.42, Math.sin(angle) * reach, Math.cos(angle) * reach]
})

// Off the anvil, in a spray of sparks
function freshShoe(k: Rig, p: Pose) {
  const arch = Array.from({ length: 9 }, (_, i): V3 => {
    const angle = (-0.32 + (i / 8) * 1.64) * Math.PI
    return [Math.cos(angle) * 0.21, Math.sin(angle) * 0.24, 0]
  })
  k.at({ pos: [-0.04, 0.9, 0.6], rot: [6, 24, 200 + wave(p, 12)] }, () => k.tube(arch, 0.07, 0.07, coal))
  for (let i = 0; i < 9; i++) k.at({ pos: [0.04, 0.6, 0.5], rot: [10, 24, -88 + i * 22] }, () => {
    const far = i % 2 ? 0.5 : 0.68
    k.limb([0, far - 0.2, 0], [0, far, 0], 0.02, 0.05, i % 2 ? hot : whiteHot)
  })
}

const bootLeather = paint('#8a5038', { gloss: 0.3 })
const bootCuff = paint('#e8c48a')
const dryingBoots = (k: Rig) => {
  for (const [x, turn] of [[-0.14, 4], [0.24, -16]] as const) k.at({ pos: [x, 0.56, 0.4], rot: [0, turn, 0], scale: 1.25 }, () => {
    k.limb([0, 0.1, -0.06], [0, 0.34, -0.08], 0.095, 0.1, bootLeather)
    k.limb([0, 0.08, -0.04], [0, 0.07, 0.22], 0.085, 0.095, bootLeather)
    k.ring([0, 0.4, -0.08], 0.09, 0.035, bootCuff)
  })
}

const sweetRed = paint('#e8486a', { gloss: 0.7 }, ([x, y]) => (Math.sin(Math.atan2(y, x) * 3 + Math.hypot(x, y) * 5) > 0.2 ? sweetWhite : null))
const sweetWhite = paint('#fff4ee', { gloss: 0.7 })
const boiledSweet = (k: Rig, at: V3) => {
  k.ball(at, [0.12, 0.12, 0.1], sweetRed)
  k.both(() => k.plate([[0, 0], [0.14, 0.09], [0.12, 0], [0.14, -0.09]], 0.03, sweetWhite, { pos: [at[0] + 0.1, at[1], at[2]] }))
}

// Heavy ram with an anvil for a brow
const forgehorn: Creature = {
  id: 'forgehorn', size: 1, head: { at: [0, 1.35, 0.85], r: 0.92 },
  build(k, p) {
    const [holds, rings] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const low = lying * 0.42 - p.joy * 0.12
    const stomp = p.wind * 0.24
    const horns = p.sleep || p.sad ? COLD : HEAT
    k.at({ pos: [0, -low, 0] }, () => {
      k.ball([0, 1.22, -0.42], [0.71, 0.7, 0.92], p.sleep || p.sad ? dimCoal : coal)
      const wool: [V3, number][] = [
        [[0.27, 1.22, -1.14], 0.25], [[-0.27, 1.22, -1.14], 0.25], [[0, 1.74, 0.02], 0.37], [[0, 1.72, -0.54], 0.34], [[0, 1.42, -1.06], 0.35], [[0, 0.92, -1.08], 0.31],
        [[0.44, 1.54, -0.12], 0.33], [[0.42, 1.5, -0.68], 0.34], [[0.5, 1.02, -0.36], 0.34], [[0.44, 1.02, -0.9], 0.33], [[0.42, 1.04, 0.16], 0.28],
        [[-0.44, 1.54, -0.12], 0.33], [[-0.42, 1.5, -0.68], 0.34], [[-0.5, 1.02, -0.36], 0.34], [[-0.44, 1.02, -0.9], 0.33], [[-0.42, 1.04, 0.16], 0.28],
      ]
      for (const [center, r] of wool) k.box(center, [r, r * 0.86, r * 0.94], r * 0.55, slab, [center[2] * 20, center[0] * 40, center[0] * -24])
    })
    k.both((side) => {
      const up = side === 1 ? stomp + p.joy * 0.42 : 0
      const kneel = (at: V3, folded: V3) => drawn(at, [lying, folded])
      k.limb(kneel([0.34, 0.9 + p.joy * 0.1, 0.1], [0.36, 0.5, 0.14]), kneel([0.36, 0.3 + up, 0.2 + up * 0.5], [0.44, 0.2, 0.62]), 0.25, 0.17, rust)
      k.box(kneel([0.36, 0.13 + up, 0.24 + up * 0.5], [0.44, 0.15, 0.8]), [0.21, 0.14, 0.23], 0.06, iron)
      k.limb(kneel([0.34, 0.8, -0.84], [0.42, 0.42, -0.84]), kneel([0.36, 0.3, -0.88], [0.6, 0.2, -0.46]), 0.26, 0.17, rust)
      k.box(kneel([0.36, 0.13, -0.84], [0.62, 0.14, -0.26]), [0.2, 0.14, 0.22], 0.06, iron)
    })
    k.at({ pos: [0, 1.38 - low * 0.9, 0.62 + p.strike * 0.16], rot: [p.strike * 22 - p.wind * 16 + wave(p, 1.5) + holds * 20 + rings * 4 - p.rest * 4, p.view === 'front' ? 6 : -14, 0] }, () => {
      k.soft(0.12, () => {
        k.limb([0, 0, -0.3], [0, 0, 0.1], 0.36, 0.34, rust)
        k.ball([0, 0, 0.24], [0.34, 0.36, 0.38], rust)
        k.limb([0, -0.08, 0.42], [0, -0.28, 0.72], 0.24, 0.17, ash)
      })
      k.box([0, 0.27, 0.42], [0.22, 0.1, 0.17], 0.04, iron)
      k.box([0.06, 0.45, 0.44], [0.36, 0.12, 0.2], 0.03, steel)
      k.cone([-0.24, 0.45, 0.44], [-0.84, 0.56, 0.5], 0.13, steel)
      k.both(() => {
        k.at({ pos: [0.4, -0.02, 0.04], rot: [0, -30, 0] }, () => {
          for (let i = 0; i < COIL; i++) k.limb(coil[i]!, coil[i + 1]!, 0.19 - i * 0.0088, 0.1812 - i * 0.0088, horns[i]!)
        })
        k.eye([0.24, 0.06, 0.53], [0.55, 0, 1], [0.1, 0.09], { style: p.sad || p.rest || p.joy ? 'calm' : 'angry', iris: '#ffb02e', look: [0, p.sad * -0.6] })
        k.ball([0.08, -0.22, 0.88], [0.045, 0.035, 0.03], hoof)
      })
      k.line([[-0.12, -0.36, 0.84], [0.12, -0.36, 0.84]], INK)
      if (holds) k.box([0.04, 0.62, 0.44], [0.5, 0.055, 0.07], 0.02, whiteHot)
      if (rings) freshShoe(k, p)
      if (lying) dryingBoots(k)
      if (p.eat) boiledSweet(k, [0, -0.3 - (1 - p.eat) * 0.1, 0.98])
      if (k.skin) k.at({ pos: [0, -0.02, -0.12], rot: [84, 0, 0] }, () => glassRuff(k, p, 0.82))
      k.wear([0.02, 0.34, 0.36], [0.4, 0.4, 0.36])
    })
    k.at({ pos: [0, -low, 0] }, () => flame(k, p, [0, 1.6, -1.34], 0.44 * mood(p)))
  },
}

const cream = paint('#f6e3bf', { gloss: 0.3 })
const enamel = paint('#c23a34', { gloss: 0.4 }, ([x, y, z]) => {
  if (z > 0.1 && x * x * 1.5 + (y + 0.42) ** 2 * 1.3 < 0.42) return cream
  return y > -0.5 && nearCell([x, y, z], 3.4) < 0.17 ? cream : null
})
const lidRed = paint('#c23a34', { gloss: 0.4 })
const brass = paint('#d99a3c', { gloss: 0.5 })
const steam = paint('#eef4f2', { shade: '#7f86c4' })
const twig = paint('#4a3a4a')
const barred = paint('#b5603a', {}, ([x, y]) => (Math.hypot(x, y) > 0.5 ? cream : Math.hypot(x, y) % 0.16 < 0.05 ? cocoa : null))
const cocoa = paint('#7a3a34')

const paintedBlue = paint('#3f6cc4', { gloss: 0.6 })
const goldSeam = paint('#f0c04c', { gloss: 0.7 })
// Mended once, and prouder for it
const willow: Material['mark'] = (u) => {
  if (onCrack(u, 0.8, 0.035)) return goldSeam
  if (Math.abs(u[1] - 0.62) < 0.04 || Math.abs(u[1] + 0.5) < 0.035) return paintedBlue
  const sprig = nearCell(u, 2.6)
  return u[1] < 0.55 && u[1] > -0.42 && (sprig < 0.1 || (sprig > 0.2 && sprig < 0.27)) ? paintedBlue : null
}
const china = paint('#f4f6fb', { gloss: 0.7 }, willow)

const tea = paint('#b5622c', { gloss: 0.5 })
const teacup = (k: Rig, at: V3, size: number, turn = 0) => k.at({ pos: at, rot: [0, turn, 0], scale: size }, () => {
  k.limb([0, -0.34, 0], [0, 0, 0], 0.3, 0.44, cupWhite)
  k.ball([0, 0.34, 0], [0.36, 0.12, 0.36], tea)
  k.ring([0.52, -0.08, 0], 0.2, 0.07, cupWhite, [90, 0, 0])
})
const cupWhite = paint('#fdf6ea', { gloss: 0.6 }, ([, y]) => (y > 0.7 && y < 0.95 ? cupBand : null))
const cupBand = paint('#4a78cc')
const biscuit = paint('#e0b070', { grain: 0.2 })
const lemon = paint('#ffd94a', { gloss: 0.3 }, ([x, y]) => (Math.hypot(x, y) < 0.8 && Math.abs(Math.sin(Math.atan2(y, x) * 3)) > 0.2 ? lemonFlesh : null))
const lemonFlesh = paint('#fff2a0', { gloss: 0.5 })

// Never quite to the brim
function servedCup(k: Rig) {
  k.tube([[0, 0.78, 1.36], [0, 0.72, 1.5], [0, 0.5, 1.58], [0, 0.26, 1.6]], 0.05, 0.06, tea)
  teacup(k, [0, 0.24, 1.6], 0.46, 60)
  k.ball([0, 0.03, 1.6], [0.3, 0.03, 0.3], cupWhite)
}

// Round wren shaped like a kettle
const kettlewren: Creature = {
  id: 'kettlewren', size: 0.84, gait: 'hop', head: { at: [0, 1.25, 0.12], r: 0.9 },
  build(k, p) {
    const [whistles, pours] = [early(p), late(p)]
    const sits = Math.max(p.sleep, p.rest)
    const rattle = Math.abs(wave(p, 0.03)) + p.wind * 0.1 + p.cast * 0.14 + whistles * 0.2 + p.joy * 0.12
    const flap = wave(p, 7) + p.cast * 50 + p.strike * 36 + p.joy * 58 + whistles * 40 - p.sad * 12 - sits * 6
    const foot = sits * 0.27
    if (pours) k.at({ pos: [0, 0.06, -0.74] }, () => servedCup(k))
    k.at({ pos: [0, 0.34 - sits * 0.27 + pours * 0.1, pours * -0.74], rot: [p.strike * 14 - p.wind * 10 + pours * 22 - whistles * 8, 0, 0] }, () => {
      k.ball([0, 0.56, 0], [0.63 + whistles * 0.05, 0.57, 0.6 + whistles * 0.04], k.skin ? china : enamel)
      k.ring([0, 0.12, 0], 0.4, 0.07, brass)
      k.ring([0, 1.0, -0.02], 0.36, 0.05, brass)
      k.at({ pos: [0, 1.03 + rattle, -0.02], rot: [0, 0, p.sad * 14 + whistles * -10] }, () => k.ball([0, 0, 0], [0.34, 0.14, 0.34], lidRed))
      k.tube([[0, 0.36, 0.46], [0, 0.36, 0.74], [0, 0.5, 0.94], [0, 0.76, 1.08]], 0.19, 0.075, brass)
      k.ring([0, 0.8, 1.1], 0.07, 0.035, brass, [26, 0, 0])
      k.ball([0, 0.81, 1.1], [0.065, 0.04, 0.065], twig)
      k.both(() => {
        k.eye([0.28, 0.82, 0.44], [0.55, 0.3, 1], 0.125, { style: p.sad ? 'calm' : whistles ? 'angry' : 'bold', iris: '#6b2f2a', look: [0, p.sad * -0.6] })
        k.plate([[0, 0.14], [0.24, 0.18], [0.66, -0.02], [0.5, -0.12], [0.54, -0.24], [0.3, -0.22], [0, -0.16]], 0.08, barred, { pos: [0.56, 0.62, 0.06], rot: [0, 66, -16 + flap] })
        k.limb([0.2, 0.1, 0], [0.22, -0.26 + foot, 0.04 + foot * 0.6], 0.045, 0.035, twig)
        for (const spread of [-0.12, 0.02, 0.16]) k.limb([0.22, -0.28 + foot, 0.04 + foot * 0.6], [0.22 + spread, -0.3 + foot, 0.24 + foot * 1.4], 0.04, 0.03, twig)
        k.limb([0.22, -0.28 + foot, 0.04 + foot * 0.6], [0.22, -0.3 + foot, -0.12 + foot], 0.04, 0.03, twig)
        k.ball([0.45, 0.98, -0.02], 0.08, brass)
      })
      const grip = Array.from({ length: 9 }, (_, i): V3 => {
        const a = (i / 8) * Math.PI
        return [Math.cos(a) * 0.46, 0.98 + Math.sin(a) * 0.52, -0.02 - Math.sin(a) * (0.24 + rattle + p.sleep * 0.14)]
      })
      k.tube(grip, 0.05, 0.05, twig)
      k.tube(grip.slice(3, 6), 0.075, 0.075, cream)
      const puff = 1 + p.cast * 0.35 - p.hurt * 0.3 + p.joy * 0.35 - p.sad * 0.4 - p.sleep * 0.55 - pours * 0.3
      const sag = 1 - p.sad * 0.5 - p.sleep * 0.5
      const drift = (y: number) => 1.12 + (y - 1.12) * sag
      k.soft(0.05, () => {
        k.ball([0, drift(1.2) + rattle, 0.02], 0.08 * puff, steam)
        k.ball([wave(p, 0.02), drift(1.33) + rattle, 0], 0.1 * puff, steam)
        k.ball([wave(p, 0.03, 0.1), drift(1.48) + rattle, 0.03], 0.13 * puff, steam)
        k.ball([wave(p, 0.04, 0.2), drift(1.6) + rattle, 0.18], 0.15 * puff, steam)
        k.ball([wave(p, 0.05, 0.3), drift(1.55) + rattle, 0.38], 0.12 * puff, steam)
        k.ball([wave(p, 0.05, 0.4), drift(1.42) + rattle, 0.44], 0.075 * puff, steam)
      })
      k.ball([0.1 + wave(p, 0.06, 0.4), drift(1.8) + rattle + wave(p, 0.03), -0.2], 0.075 * puff, steam)
      for (const [x, tilt] of [[-0.12, 20], [0, 0], [0.12, -20]] as const) k.plate([[-0.07, 0], [-0.11, 0.5], [0, 0.64], [0.11, 0.5], [0.07, 0]], 0.05, barred, { pos: [x, 0.6, -0.5 - Math.abs(x) * 0.3], rot: [-24 + p.strike * 16 + wave(p, 5) - p.sad * 26 + (whistles + p.joy) * 16, 0, tilt * (1 + (whistles + p.joy) * 0.6)] })
      if (whistles) k.soft(0.06, () => {
        k.limb([0, 0.92, 1.14], [0, 1.42, 1.26], 0.035, 0.15, steam)
        k.ball([0.02, 1.52, 1.27], 0.19, steam)
        k.ball([-0.06, 1.72, 1.24], 0.14, steam)
        k.ball([0.04, 1.88, 1.18], 0.09, steam)
      })
      if (p.sleep) k.ball([0, 0.96 + p.breath * 0.03, 1.14], 0.07 + p.breath * 0.03, steam)
      if (p.sad) k.ball([0, 0.62, 1.18], [0.045, 0.07, 0.045], tea)
      if (p.eat) k.ball([0, 0.88 - (1 - p.eat) * 0.04, 1.14], [0.15, 0.14, 0.05], biscuit, [20, 0, 0])
      k.wear([0, 0.92, -0.01], 0.4)
    })
  },
}

const fluted = paint('#d99b3a', { gloss: 0.6, contrast: 1.6, shade: '#5c1f45' }, ([x, y, z]) => (Math.abs(y) < 0.72 && Math.cos(Math.atan2(x, z) * 12) < -0.8 ? ochre : null))
const vented = paint('#d99b3a', { gloss: 0.6, contrast: 1.6, shade: '#5c1f45' }, ([x, y, z]) => (Math.abs(y) < 0.3 && Math.cos(Math.atan2(x, z) * 9) > 0.6 ? coal : null))
const ochre = paint('#b9772f', { gloss: 0.5, contrast: 1.5, shade: '#5c1f45' })
const chinaFlute: Material['mark'] = ([x, y, z]) => (onCrack([x, y, z], 0.9, 0.04) ? goldSeam : Math.abs(y) < 0.72 && Math.cos(Math.atan2(x, z) * 8) < -0.72 ? paintedBlue : null)
const chinaBelly = paint('#f4f6fb', { gloss: 0.7 }, chinaFlute)
const chinaVent = paint('#f4f6fb', { gloss: 0.7 }, ([x, y, z]) => (Math.abs(y) < 0.3 && Math.cos(Math.atan2(x, z) * 9) > 0.6 ? coal : null))
const banked = paint('#d99b3a', { gloss: 0.6, contrast: 1.6, shade: '#5c1f45' }, ([x, y, z]) => (Math.abs(y) < 0.3 && Math.cos(Math.atan2(x, z) * 9) > 0.6 ? cooled : null))
const bronze = paint('#94562f', { gloss: 0.3 })
const quill = paint('#5a3050', {}, ([x, y]) => (Math.abs(x) < 0.022 || y < -0.62 ? rose : null))
const covert = paint('#6f3a55', {}, ([x, y]) => (Math.abs(y + 0.3 + Math.abs(Math.sin(x * 9)) * 0.12) < 0.03 ? rose : null))
const rose = paint('#bd6a62')
const down = paint('#54304c')
const wattle = paint('#d9776a')

const FEATHER: V2[] = [[-0.07, 0.1], [-0.11, -0.42], [0, -0.78], [0.11, -0.42], [0.07, 0.1]]

function spigot(k: Rig) {
  k.limb([0, 0, 0], [0, 0, 0.3], 0.075, 0.065, brass)
  k.limb([0, 0, 0.27], [0, -0.2, 0.32], 0.065, 0.05, brass)
  k.limb([0, 0, 0.2], [0, 0.15, 0.2], 0.035, 0.035, bronze)
  k.plate([[-0.03, 0], [-0.13, 0.1], [-0.06, 0.17], [0, 0.1], [0.06, 0.17], [0.13, 0.1], [0.03, 0]], 0.05, brass, { pos: [0, 0.12, 0.2] })
}

// Stooped vulture whose body is a brass samovar
const samovulture: Creature = {
  id: 'samovulture', size: 0.94, head: { at: [0, 1.93, 0.78], r: 0.62 },
  build(k, p) {
    const [cloaked, opens] = [early(p), late(p)]
    const sits = Math.max(p.sleep, p.rest)
    const spread = p.strike * 62 + p.cast * 48 + wave(p, 2) + p.wind * 14 + opens * 42 + p.joy * (24 + wave(p, 8)) - p.sad * 4
    const nod = wave(p, 0.03) - p.sad * 0.1 - p.sleep * 0.08
    const low = sits * 0.24
    k.both(() => {
      k.limb([0.2, 0.6 - low, -0.02], drawn([0.24, 0.3, 0.02], [sits, [0.3, 0.2, 0.26]]), 0.17, 0.09, down)
      k.limb(drawn([0.24, 0.3, 0.02], [sits, [0.3, 0.2, 0.26]]), drawn([0.24, 0.08, 0.04], [sits, [0.28, 0.08, 0.3]]), 0.06, 0.06, bronze)
      for (const toe of [-0.14, 0.02, 0.18]) k.limb(drawn([0.24, 0.07, 0.06], [sits, [0.28, 0.07, 0.34]]), [0.24 + toe + sits * 0.04, 0.04, 0.32 + sits * 0.28], 0.06, 0.035, bronze)
    })
    k.at({ pos: [0, -low, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.66, 0], [0.38, 0.24, 0.38], p.sleep || p.sad ? banked : k.skin ? chinaVent : vented)
        k.ball([0, 1.1, 0], [0.58, 0.42, 0.55], k.skin ? chinaBelly : fluted)
        k.limb([0, 1.3, 0], [0, 1.5, 0], 0.42, 0.36, k.skin ? chinaBelly : fluted)
      })
      k.ring([0, 0.8, 0], 0.42, 0.055, brass)
      k.ring([0, 1.46, 0], 0.42, 0.06, brass)
      k.at({ pos: [0, 0.88, 0.44] }, () => {
        spigot(k)
        if (p.sad) k.ball([0, -0.34, 0.32], [0.045, 0.07, 0.045], tea)
        if (p.rest) {
          k.limb([0, -0.24, 0.32], [0, -0.42, 0.33], 0.035, 0.035, tea)
          teacup(k, [0, -0.44, 0.36], 0.36, 40)
        }
      })

      k.soft(0.16, () => {
        k.ball([0, 1.6, -0.1], [0.46, 0.26, 0.4], down)
        k.both(() => k.ball([0.46, 1.62, -0.12], [0.26, 0.27, 0.34], down))
      })
      const wrap = Math.max(cloaked, p.sleep * 0.7)
      k.both(() => k.at({ pos: drawn([0.62, 1.72, -0.12], [wrap, [0.42, 1.6, 0.46]], [Math.max(opens, p.joy), [0.54, 1.72, -0.08]]), rot: [0, wrap * -76, spread] }, () => {
        k.at({ rot: [0, 78, 5] }, () => {
          const fan = 11 + p.strike * 9 + p.cast * 6 + opens * 3
          for (let i = 0; i < 5; i++) k.plate(FEATHER, 0.03, quill, { pos: [-0.16 + i * 0.09, -0.42, -0.03 * i], rot: [0, 0, i * fan - 14] })
          k.plate([[0.04, 0.12], [-0.22, 0.04], [-0.34, -0.24], [-0.28, -0.56], [-0.16, -0.72], [-0.06, -0.6], [0.06, -0.78], [0.18, -0.6], [0.32, -0.72], [0.42, -0.5], [0.34, -0.06]], 0.05, covert, { pos: [0, 0, 0.06], round: 0.05 })
        })
      }))
      if (opens) k.both(() => {
        for (const [x, y] of [[0.74, 1.46], [0.92, 1.24], [1.08, 1.01]] as const) {
          teacup(k, [x, y, 0.16], 0.27, 30)
        }
      })
      for (const tilt of [-34, -17, 0, 17, 34]) k.plate(FEATHER, 0.04, quill, { pos: [tilt * 0.005, 1.22, -0.46 + Math.abs(tilt) * 0.002], rot: [34 + (p.joy + opens) * 18 - p.sad * 14, 0, tilt * (1 + (p.joy + opens) * 0.4)] })
      k.at({ pos: [0, 1.74, 0.12], rot: [p.strike * 24 - p.wind * 20 - opens * 8 + cloaked * 8, p.view === 'front' ? 10 : -18, 0] }, () => {
        const billow = 0.16 + p.cast * 0.06 + (p.joy + opens) * 0.05 + cloaked * 0.07 - (p.sad + p.sleep) * 0.05
        k.soft(0.08, () => {
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2
            k.ball([Math.sin(a) * 0.32, 0.02 + wave(p, 0.03, i * 0.22) + Math.cos(a) * -0.05, Math.cos(a) * 0.32], billow, steam)
          }
        })
        k.tube([[0, 0, -0.02], [0, 0.32, 0.12], [0, 0.4 + nod, 0.38], [0, 0.3 + nod, 0.6]], 0.17, 0.13, wattle)
        k.at({ pos: [0, 0.22 + nod, 0.7], rot: [12, 0, 0] }, () => {
          k.ball([0, 0, 0], [0.21, 0.2, 0.25], wattle)
          k.tube([[0, -0.03, 0.18], [0, -0.03, 0.4], [0, -0.14, 0.52], [0, -0.28, 0.5]], 0.12, 0.03, brass)
          k.ball([0, 0.17, -0.04], [0.2, 0.07, 0.2], brass)
          k.limb([0, 0.2, -0.04], [0, 0.34, -0.04], 0.05, 0.05, brass)
          k.ball([0, 0.38, -0.04], 0.07, bronze)
          k.both(() => k.eye([0.16, 0.04, 0.14], [0.8, 0.05, 1], [0.095, 0.1], { style: 'sleepy', iris: '#ffb02e' }))
          if (p.eat) k.at({ pos: [0, -0.32, 0.52], rot: [0, 40, 0] }, () => k.ball([0, 0, 0], [0.16, 0.16, 0.05], lemon))
          k.wear([0, 0.05, -0.03], [0.24, 0.18, 0.24])
        })
      })
    })
  },
}

const brickSeam = (count: number): Material['mark'] => ([x, y]) => (Math.abs(((Math.atan2(x, y) / Math.PI) * count + 40.5) % 1 - 0.5) > 0.42 ? coal : null)
const brick = paint('#b4553c', { grain: 0.1 }, brickSeam(5))
const brickPale = paint('#c96f4c', { grain: 0.1 }, brickSeam(6))
const brickFlat = paint('#b4553c', { grain: 0.1 })
const clay = paint('#dca479')
const capped = paint('#dca479', {}, ([x, y, z]) => (y > 0.48 + x * x * 0.9 - z * 0.12 ? brickFlat : null))
const earClay = paint('#dca479', {}, ([x, y]) => (Math.abs(x) < 0.07 && y > 0.12 && y < 0.42 ? clayDark : null))
const clayDark = paint('#8d5a4c')
const soot = paint('#40303f', { grain: 0.08 })

const brickHot = paint('#c65a38', { grain: 0.1 }, brickSeam(5))
const brickHotPale = paint('#de7c4e', { grain: 0.1 }, brickSeam(6))
const moss = paint('#6f9a48', { grain: 0.2 })
const mossDark = paint('#4f7a3c', { grain: 0.2 })
const mossy = (color: string, count: number) => paint(color, { grain: 0.12 }, (u) => {
  const patch = nearCell(u, 1.7)
  if (u[1] > 0.1 && patch < 0.34) return patch < 0.18 ? moss : mossDark
  return Math.abs(((Math.atan2(u[0], u[1]) / Math.PI) * count + 40.5) % 1 - 0.5) > 0.42 ? mossDark : null
})
const [oldBrick, oldBrickPale] = [mossy('#8e9396', 5), mossy('#a9adaa', 6)]

const hungry = paint('#4aa8ff', { glow: true }, ([, y]) => (y < 0.34 ? hungryHeart : null))
const hungryHeart = paint('#c8f0ff', { glow: true })
const bakedPotato = paint('#b98a54', { grain: 0.14 })
const loaf = paint('#d08a44', { grain: 0.1 })
const loafSlash = paint('#f6d9a0')
const smoke = paint('#cfc6d4', { shade: '#7a6c92' })

// Orange is content, blue is hungry, out means trouble
function chimney(k: Rig, p: Pose, puffing: boolean) {
  k.box([0, 1.7, -0.56], [0.17, 0.22, 0.17], 0.03, brickFlat)
  k.box([0, 1.92, -0.56], [0.23, 0.06, 0.23], 0.03, soot)
  k.ball([0, 1.97, -0.56], [0.15, 0.06, 0.15], p.sad ? soot : coal)
  if (p.sad) k.soft(0.05, () => {
    k.limb([0, 1.98, -0.56], [0.06, 2.2, -0.6], 0.05, 0.08, smoke)
    k.ball([-0.02, 2.32, -0.62], 0.07, smoke)
  })
  else if (p.eat && p.eat < 1) k.soft(0.03, () => {
    k.limb([0, 1.96, -0.56], [wave(p, 0.05), 2.28, -0.58], 0.09, 0.02, hungry)
    k.both(() => k.limb([0, 1.96, -0.56], [0.09, 2.14, -0.56], 0.06, 0.02, hungry))
  })
  else flame(k, p, [0, 1.96, -0.56], (0.24 + p.cast * 0.2) * mood(p) * (puffing ? 0.7 : 1))
  if (puffing) {
    k.ball([0, 2.46, -0.56], 0.24, smoke)
    k.ball([0.05, 2.17, -0.56], 0.08, smoke)
  }
  if (k.skin) for (let i = 0; i < 7; i++) {
    const angle = i * 0.9 + 0.3
    daisy(k, [Math.sin(angle) * (0.3 + (i % 2) * 0.08), 1.66 + (i % 3) * 0.06, -0.56 + Math.cos(angle) * (0.3 + (i % 2) * 0.08)], [Math.cos(angle) * 34 + wave(p, 4, i / 7), 0, -Math.sin(angle) * 34], 0.2)
  }
}

// Shut, and thinking it over
function rolledUp(k: Rig, peeks: boolean) {
  const [plain, pale] = k.skin ? [oldBrick, oldBrickPale] : [brickHot, brickHotPale]
  k.ball([0, 0.86, -0.3], [0.66, 0.7, 0.7], coal)
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * 0.235
    const r = Math.sqrt(0.84 ** 2 - z ** 2)
    k.ball([0, 0.84, -0.3 + z], [r * 0.95, r, 0.15], i % 2 ? pale : plain)
  }
  const tail: V3[] = [[0.02, 0.1, 0.1], [0, 0.14, 0.42], [-0.02, 0.34, 0.62], [0, 0.56, 0.66], [0.05, 0.74, 0.62]]
  for (let i = 0; i < 4; i++) k.limb(tail[i]!, tail[i + 1]!, 0.17 - i * 0.03, 0.14 - i * 0.026, i % 2 ? brickFlat : clayDark)
  k.both(() => {
    k.plate([[-0.07, 0], [-0.13, 0.3], [0, 0.56], [0.13, 0.3], [0.07, 0]], 0.06, earClay, { pos: [0.17, 1.26, 0.28], rot: [30, 20, -16] })
    for (const toe of [-0.09, 0, 0.09]) k.cone([0.36 + toe, 0.12, 0.2], [0.38 + toe * 1.2, 0.05, 0.4], 0.055, soot)
  })
  k.wear([0, 1.26, 0.3], 0.32, [24, 0, 0])
  if (peeks) {
    k.ball([0.12, 1.02, 0.44], [0.2, 0.13, 0.1], soot)
    k.eye([0.14, 1.02, 0.54], [0.1, 0, 1], [0.1, 0.09], { style: 'calm', iris: '#8a3a2a' })
  }
}

// Armadillo armoured in kiln bricks
const kilnadillo: Creature = {
  id: 'kilnadillo', size: 0.95, head: { at: [0, 1.05, 0.95], r: 0.7 },
  build(k, p) {
    const [shut, puffs] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const low = lying * 0.16
    if (shut || puffs) {
      rolledUp(k, puffs > 0)
      k.at({ pos: [0, 0.1, 0.26] }, () => chimney(k, p, puffs > 0))
      return
    }
    const heave = p.breath * 0.015
    const tuck = p.wind * 0.22 + p.hurt * 0.2
    const [plain, pale] = k.skin ? [oldBrick, oldBrickPale] : p.joy ? [brickHot, brickHotPale] : [brick, brickPale]
    k.at({ pos: [0, -low, 0] }, () => {
      k.ball([0, 0.92, -0.22], [0.58, 0.54, 0.88], coal)
      const courses: [number, number, number, Material][] = [[0.42, 0.58, 0.19, pale], [0.15, 0.68, 0.17, plain], [-0.12, 0.74, 0.165, pale], [-0.39, 0.74, 0.165, plain], [-0.66, 0.68, 0.17, pale], [-0.93, 0.54, 0.2, plain]]
      for (const [i, [z, r, depth, look]] of courses.entries()) k.ball([0, 0.92, z], [r * 0.93, r + heave * (i % 2 ? 1 : -1), depth], look)
      chimney(k, p, false)
      k.plate([[-0.2, -0.24], [-0.2, 0.06], [-0.12, 0.2], [0, 0.26], [0.12, 0.2], [0.2, 0.06], [0.2, -0.24]], 0.1, soot, { pos: [0, 1.06, -1.08], rot: [14, 0, 0] })
      k.plate([[-0.12, -0.2], [-0.12, 0.04], [0, 0.17], [0.12, 0.04], [0.12, -0.2]], 0.1, coal, { pos: [0, 1.04, -1.12], rot: [14, 0, 0] })
      if (p.rest) k.at({ pos: [0.06, 1.72, 0.0], rot: [0, 30, 0] }, () => {
        k.ball([0, 0, 0], [0.24, 0.15, 0.16], loaf)
        for (const x of [-0.1, 0, 0.1]) k.limb([x, 0.1, -0.06], [x + 0.05, 0.12, 0.08], 0.025, 0.025, loafSlash)
      })
    })
    k.both((side) => {
      const step = side * (p.strike * 0.16)
      const splay = lying * 0.14
      k.limb([0.32, 0.6 - low * 1.6, 0.3], [0.4 + splay, 0.15, 0.42 + step + lying * 0.12], 0.19, 0.14, clay)
      k.limb([0.32, 0.6 - low * 1.6, -0.62], [0.42 + splay, 0.15, -0.62 - step], 0.21, 0.15, clay)
      for (const toe of [-0.1, 0, 0.1]) {
        k.cone([0.4 + toe + splay, 0.1, 0.52 + step + lying * 0.12], [0.4 + toe * 1.2 + splay, 0.04, 0.72 + step + lying * 0.12], 0.055, soot)
        k.cone([0.42 + toe + splay, 0.1, -0.52 - step], [0.42 + toe * 1.2 + splay, 0.04, -0.32 - step], 0.055, soot)
      }
    })
    k.at({ pos: [0, 0.94 - low * 1.5 - p.sleep * 0.12, 0.62 - tuck], rot: [p.strike * 14 + wave(p, 3) + tuck * 50 - p.sleep * 12, p.view === 'front' ? 10 : -14, p.sleep * 10] }, () => {
      k.soft(0.1, () => {
        k.limb([0, -0.04, -0.2], [0, 0, 0.1], 0.24, 0.26, clay)
        k.ball([0, 0.02, 0.18], [0.28, 0.27, 0.32], capped)
        k.limb([0, -0.05, 0.36], [0, -0.2, 0.84], 0.18, 0.09, clay)
      })
      k.ball([0, -0.2, 0.93], [0.08, 0.06, 0.06], soot)

      k.both(() => {
        k.plate([[-0.07, 0], [-0.13, 0.3], [0, 0.56], [0.13, 0.3], [0.07, 0]], 0.06, earClay, { pos: [0.17, 0.2, 0.02], rot: [-8 - p.sleep * 40, 26, -20 + wave(p, 4) - p.hurt * 34 - p.wind * 18 - p.sad * 50 - p.sleep * 20 + p.joy * 10] })
        k.eye([0.21, 0.06, 0.38], [0.7, 0.1, 1], [0.1, 0.11], { style: 'calm', iris: '#8a3a2a', look: [0, p.sad * -0.6] })
      })
      k.line([[-0.1, -0.24, 0.82], [0, -0.28, 0.88], [0.15, -0.18, 0.62]], INK)
      if (p.eat) k.ball([0, -0.34 - (1 - p.eat) * 0.08, 0.98], [0.15, 0.11, 0.11], bakedPotato, [0, 30, 20])
      k.wear([0, 0.06, 0.14], 0.33)
    })
    const tail = [0, 1, 2, 3, 4, 5].map((i): V3 => [wave(p, 0.04 * i, i * 0.08) + p.joy * wave(p, 0.05 * i, i * 0.1), Math.max(0.1, 0.7 - low - i * 0.15 + i * i * 0.02 + p.joy * i * 0.05 - p.sad * i * 0.03), -1.0 - i * 0.18])
    for (let i = 0; i < 5; i++) k.limb(tail[i]!, tail[i + 1]!, 0.19 - i * 0.03, 0.15 - i * 0.026, i % 2 ? brickFlat : clayDark)
  },
}

const furnace = paint('#4d4a60', { gloss: 0.3, grain: 0.06 })
const slag = paint('#64505c', { grain: 0.14 }, (u) => (onCrack(u, 0.95, 0.09) ? coal : null))
const cinder = paint('#7a6470', { grain: 0.12 })
const glass = paint('#b9f0e2', { gloss: 0.7, shade: '#2f6f8f' })
const magma = paint('#ff8a2a', { glow: true }, ([x, y]) => (nearCell([x, y, 0.5], 4.2) < 0.34 ? hot : null))

const SNOUT: V2[] = [[-0.5, 0], [-0.52, 0.4], [-0.36, 0.86], [-0.3, 1.14], [-0.36, 1.34], [-0.26, 1.5], [0.26, 1.5], [0.36, 1.34], [0.3, 1.14], [0.36, 0.86], [0.52, 0.4], [0.5, 0]]
const inset = (points: V2[], by: number): V2[] => points.map(([x, y]) => [x * by, y * by + 0.03])
const FANGS: [number, number, number][] = [[0.47, 0.34, 0.2], [0.4, 0.62, 0.26], [0.33, 0.9, 0.2], [0.33, 1.24, 0.3], [0.13, 1.46, 0.2]]

function stack(k: Rig, p: Pose, at: V3, height: number, radius: number, lean: number, delay: number) {
  k.at({ pos: at, rot: [lean, 0, 0] }, () => {
    k.limb([0, -0.1, 0], [0, height - radius, 0], radius * 1.12, radius, furnace)
    k.ring([0, height - radius * 0.3, 0], radius * 0.95, radius * 0.36, cinder)
    k.ring([0, height * 0.4, 0], radius * 1.04, radius * 0.2, cinder)
    k.ball([0, height - radius * 0.2, 0], [radius * 0.85, radius * 0.4, radius * 0.85], coal)
    if (p.cast) flame(k, p, [0, height - 0.04, 0], radius * 2, delay)
  })
}

// Living furnace with a crocodile's jaw
const slagmaw: Creature = {
  id: 'slagmaw', size: 1, head: { at: [0, 1.22, 0.95], r: 0.98 },
  build(k, p) {
    const gape = 20 + wave(p, 2.5) + p.wind * 20 + p.cast * 12 - p.strike * 15
    k.box([0, 1.02, -0.5], [0.72, 0.6, 0.86], 0.26, furnace)

    k.both((side) => {
      k.at({ pos: [0.7, 1.06, -0.49], rot: [0, 90, 0] }, () => {
        k.ball([0, 0, 0.02], [0.27, 0.27, 0.06], magma)
        k.ring([0, 0, 0.03], 0.27, 0.06, slag, [90, 0, 0])
        for (const x of [-0.11, 0, 0.11]) k.limb([x, -0.23, 0.08], [x, 0.23, 0.08], 0.03, 0.03, furnace)
      })
      const step = side * p.strike * 0.14
      k.soft(0.08, () => {
        k.limb([0.6, 0.8, 0.06], [0.86, 0.52, 0.2 + step], 0.27, 0.2, slag)
        k.limb([0.86, 0.52, 0.2 + step], [0.88, 0.14, 0.28 + step], 0.2, 0.18, slag)
        k.limb([0.58, 0.78, -1.02], [0.86, 0.52, -0.98 - step], 0.3, 0.21, slag)
        k.limb([0.86, 0.52, -0.98 - step], [0.9, 0.14, -0.98 - step], 0.21, 0.19, slag)
      })
      for (const toe of [-0.15, 0.01, 0.17]) {
        k.cone([0.88 + toe, 0.11, 0.4 + step], [0.88 + toe * 1.3, 0.04, 0.64 + step], 0.08, glass)
        k.cone([0.9 + toe, 0.11, -0.86 - step], [0.9 + toe * 1.3, 0.04, -0.62 - step], 0.08, glass)
      }
    })
    stack(k, p, [0, 1.55, -0.22], 0.98, 0.2, -8, 0)
    stack(k, p, [0, 1.52, -0.72], 0.8, 0.18, -18, 0.2)
    stack(k, p, [0, 1.42, -1.16], 0.58, 0.15, -32, 0.4)
    k.both(() => {
      stack(k, p, [0.46, 1.45, -0.34], 0.58, 0.13, -12, 0.3)
      stack(k, p, [0.44, 1.42, -0.86], 0.44, 0.12, -24, 0.1)
    })
    const tail = [0, 1, 2, 3, 4, 5].map((i): V3 => [wave(p, 0.03 * i, i * 0.08) + i * i * 0.022, 0.95 - i * 0.2 + i * i * 0.018, -1.3 - i * 0.24])
    k.tube(tail, 0.34, 0.06, coal)
    for (let i = 0; i < 5; i++) k.ball(tail[i]!, [0.42 - i * 0.065, 0.4 - i * 0.062, 0.155], furnace, [-34 + i * 7, 0, 0])
    k.at({ pos: [0, 1.12, 0.22], rot: [p.strike * 8 - p.wind * 8, p.view === 'front' ? 6 : -12, 0] }, () => {
      k.box([0, 0.04, 0.02], [0.56, 0.36, 0.3], 0.16, furnace)
      k.at({ pos: [0, 0.1, 0.12], rot: [-gape * 0.55, 0, 0] }, () => {
        k.plate(SNOUT, 0.2, furnace, { pos: [0, 0.12, 0], rot: [90, 0, 0], round: 0.05 })
        k.plate(inset(SNOUT, 0.9), 0.06, coal, { pos: [0, -0.02, 0], rot: [90, 0, 0] })
        k.both(() => {
          k.limb([0.32, 0.22, 0.24], [0.26, 0.24, 1.16], 0.1, 0.06, cinder)
          k.ball([0.18, 0.28, 1.34], [0.13, 0.11, 0.14], cinder)
          k.ball([0.18, 0.31, 1.44], [0.05, 0.05, 0.05], coal)
          k.ball([0.36, 0.34, 0.2], [0.2, 0.2, 0.22], cinder)
          k.limb([0.18, 0.5, 0.3], [0.54, 0.54, 0.22], 0.07, 0.08, furnace)
          k.eye([0.38, 0.38, 0.41], [0.3, 0.1, 1], [0.12, 0.11], { style: 'angry', iris: '#ffc83a', white: '#ffefb0' })
          for (const [x, z, h] of FANGS) k.cone([x * 0.92, 0, z], [x * 0.94, -h, z + 0.03], 0.075, glass)
        })
      })
      k.at({ pos: [0, -0.16, 0.12], rot: [gape * 0.75, 0, 0] }, () => {
        k.plate(inset(SNOUT, 0.93), 0.18, furnace, { pos: [0, -0.1, 0], rot: [90, 0, 0], round: 0.05 })
        k.plate(inset(SNOUT, 0.8), 0.06, magma, { pos: [0, 0.03, 0], rot: [90, 0, 0] })
        k.both(() => {
          for (const [x, z, h] of FANGS) k.cone([x * 0.86, 0, z * 0.93 - 0.1], [x * 0.88, h * 0.8, z * 0.93 - 0.08], 0.065, glass)
        })
      })
    })
  },
}

export const EMBER: Creature[] = [cinderkid, slagbuck, forgehorn, kettlewren, samovulture, kilnadillo, slagmaw]
