import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { bead } from '../outfits/bloom.ts'
import { drawn, early, late, type Pull } from './tide.ts'

const TAU = Math.PI * 2
const around = (count: number, build: (angle: number, index: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}
const facing = (heading: number, height: number): V3 => [-height, heading, 0]
const outward = (heading: number, height: number, reach: V3, center: V3): V3 => {
  const [h, e] = [(heading * Math.PI) / 180, (height * Math.PI) / 180]
  return [center[0] + Math.sin(h) * Math.cos(e) * reach[0], center[1] + Math.sin(e) * reach[1], center[2] + Math.cos(h) * Math.cos(e) * reach[2]]
}
const flecked = ([x, y, z]: V3, scale: number) => Math.sin(x * scale + y * 3) * Math.sin(y * scale * 1.1 + z * 4) * Math.sin(z * scale + x * 2)

const cream = paint('#f4dfbd')
const nose = paint('#33203a', { gloss: 0.5 })
const quillTip = paint('#e6d79a')
const quill = paint('#7fa04a', {}, ([, y]) => (y > 0.72 ? quillTip : null))
const hide = paint('#67863f')
const leaf = paint('#6fae4a')
const paw = paint('#a8705a')

function blossom(k: Rig, pos: V3, rot: V3, size: number, petals: Material, heart: Material, count = 5) {
  k.at({ pos, rot, scale: size }, () => {
    around(count, (a) => k.at({ rot: [0, 0, a] }, () => k.ball([0, 0.62, 0], [0.46, 0.5, 0.2], petals, [18, 0, 0])))
    k.ball([0, 0, 0.1], [0.32, 0.32, 0.26], heart)
  })
}

const bellSpot = paint('#8c2f6e')
const SPECKLES = [[0, 0.3], [-0.52, 0], [0.52, 0], [0, -0.42]] as const
const throat = paint('#f8cfde', {}, ([x, y]) => (SPECKLES.some(([a, b]) => Math.hypot((x - a) * 1.5, y - b) < 0.27) ? bellSpot : null))
const bell = paint('#d9559b', {}, ([x, y, z]) => (y > 0.06 && Math.abs(Math.sin(Math.atan2(x, z) * 2.5)) < 0.13 ? bellVein : null))
const bellVein = paint('#ee8cba')

const dewdrop = paint('#c9f6ff', { glow: true })
const dewdropLight = paint('#ffffff', { glow: true })
const jam = paint('#d8364f', { gloss: 0.6 })
const jar = paint('#cfeef0', { gloss: 0.8 }, ([, y]) => (y < 0.62 ? jam : null))
const mouth = paint('#7c3047')

function thimble(k: Rig, p: Pose) {
  k.soft(0.08, () => {
    k.limb([0, 0.02, 0], [0, 0.42, 0], 0.5, 0.42, bell)
    k.limb([0, 0.42, 0], [0, 0.86, -0.02], 0.42, 0.27, bell)
  })
  k.soft(0.05, () => around(7, (a) => k.at({ rot: [0, a, 0] }, () => k.ball([0, 0.02, 0.55], [0.28, 0.2, 0.09], throat, [24, 0, 0])), 34))
  const wilt = p.sad * 22
  around(5, (a) => k.at({ pos: [0, 1.08, -0.02], rot: [0, a, 0] }, () => k.plate([[-0.08, 0], [0.08, 0], [0.13, 0.2], [0, 0.42], [-0.13, 0.2]], 0.05, leaf, { rot: [118 + wilt, 0, 0] })))
  k.tube([[0, 1.08, 0], [0.02, 1.3, -0.04], [0.12, 1.42, -0.08], [0.24, 1.38, -0.08]], 0.07, 0.05, leaf)
}

// Tiny hedgehog under a foxglove thimble with a turned up brim
const thimbloom: Creature = {
  id: 'thimbloom', size: 0.8, gait: 'hop', head: { at: [0, 1.15, 0.2], r: 0.86 },
  build(k, p) {
    const [cups, offers] = [early(p), late(p)]
    const sits = Math.max(p.sleep, p.rest)
    const low = sits * 0.12
    k.at({ pos: [0, -low, 0] }, () => {
      around(5, (h, row) => {
        for (const e of [-8, 24, 52]) {
          const tip = outward(h + (row % 2) * 6, e + 10, [0.72, 0.74, 0.76], [0, 0.56, -0.08])
          k.cone(outward(h + (row % 2) * 6, e, [0.38, 0.4, 0.4], [0, 0.56, -0.08]), tip, 0.12, quill)
          if (k.skin) bead(k, tip, 0.07)
        }
      }, 100, 200)
      k.soft(0.14, () => {
        k.ball([0, 0.52, -0.06], [0.46, 0.46, 0.44], hide)
        k.ball([0, 0.42, 0.14], [0.36, 0.36, 0.32], cream)
        k.ball([0, 0.88, 0.2], [0.46, 0.38, 0.42], cream)
        k.limb([0, 0.82, 0.5], [0, 0.84, 0.86], 0.19, 0.08, cream)
      })
      k.ball([0, 0.88, 0.94], [0.09, 0.08, 0.07], nose)
    })
    k.both((side) => {
      const hand = drawn([0.28 - p.cast * 0.1, 0.42 + p.cast * 0.35 + wave(p, 0.02, side * 0.2), 0.5], [p.eat, [0.17, 0.78, 0.74]], [p.joy, [0.62, 0.96, 0.42]], [p.sad, [0.12, 0.36, 0.5]], [p.sleep, [0.14, 0.4, 0.5]], [cups, [0.52, 1.44, 0.24]], [offers, [0.2, 0.68, 0.98]])
      k.limb([0.3, 0.55 - low, 0.3], hand, 0.1, 0.09, paw)
      k.ball(drawn([0.2, 0.08, 0.2], [sits, [0.24, 0.15, 0.52]]), drawn([0.15, 0.09, 0.21], [sits, [0.15, 0.18, 0.1]]), paw)
      k.eye([0.24, 0.96 - low, 0.54], [0.5, 0.05, 1], 0.12, { style: p.sad ? 'calm' : 'bold', iris: '#6a8f2e', look: [0, p.sad * -0.6] })
    })
    k.line([[-0.07, 0.72 - low, 0.8], [0, 0.7 - low, 0.84], [0.07, 0.72 - low, 0.8]], '#6e3d48')
    if (p.joy || offers || (p.eat && p.eat < 1)) k.ball([0, 0.72, 0.76], [0.09, 0.07, 0.06], mouth)
    if (p.eat) k.at({ pos: [0, 0.84, 0.84], rot: [-34, 0, 10] }, () => {
      k.limb([0, -0.14, 0], [0, 0.1, 0], 0.16, 0.16, jar)
      k.ring([0, 0.22, 0], 0.14, 0.035, quillTip)
    })
    if (offers) k.at({ pos: [0, 0.86 + wave(p, 0.03), 1.14] }, () => {
      k.soft(0.05, () => {
        k.ball([0, 0, 0], 0.21, dewdrop)
        k.cone([0, 0.1, 0], [0.02, 0.44, 0], 0.13, dewdrop)
      })
      k.ball([-0.06, 0.05, 0.17], 0.05, dewdropLight)
      around(6, (a) => k.at({ rot: [0, 34, a + 10] }, () => k.limb([0, 0.36, 0], [0, 0.46, 0], 0.03, 0.02, dewdropLight)))
    })
    // On its head, in its paws like a cup, or lost
    const hat: { pos: V3; rot: V3 } = p.sad ? { pos: [0.32, 0.57, -0.2], rot: [0, 46, -95] }
      : cups ? { pos: [0.06, 1.5, 0.04], rot: [6, 0, 22] }
        : { pos: [0, 1.12 - p.wind * 0.12 + p.cast * 0.14 - low - p.sleep * 0.16 + p.joy * 0.2, 0.02 + p.sleep * 0.08], rot: [-16 + p.strike * 34 + wave(p, 2) + p.sleep * 34 - p.eat * 6 - p.rest * 8, 0, wave(p, 3, 0.2) - p.hurt * 16 + p.joy * wave(p, 10)] }
    k.at(hat, () => {
      thimble(k, p)
    })
    if (cups) for (const [y, size] of [[1.36, 0.1], [1.14, 0.075], [0.98, 0.05]] as const) k.ball([-0.46, y, 0.36], [size, size * 1.3, size], dewdrop)
    if (p.sad || cups) for (const x of [-0.12, 0, 0.12]) k.cone([x, 1.18, 0.12], [x * 2, 1.44 - Math.abs(x) * 0.6, 0.0], 0.08, quill)
    k.wear([0, 0.9 - low, 0.12], 0.5)
  },
}

const cane = paint('#a04c62', {}, ([, y]) => (Math.abs(y - 0.5) < 0.08 ? leaf : null))
const petal = paint('#f08fbd')
const pollen = paint('#ffd45e', { glow: true })
const berry = paint('#4a2a68', { gloss: 0.6 })

function quills(k: Rig, center: V3, reach: V3, length: number, radius: number, rows: [height: number, count: number, from: number][]) {
  for (const [height, count, from] of rows) for (let i = 0; i < count; i++) {
    const heading = from + ((360 - from * 2) * i) / Math.max(1, count - 1)
    const root = outward(heading, height, reach, center)
    const tip = outward(heading, height + 8, reach.map((r) => r * 0.92 + length) as V3, center)
    const end: V3 = [tip[0], tip[1], tip[2] - length * 0.55]
    k.cone(root, end, radius, quill)
    if (k.skin) bead(k, end, 0.075)
  }
}

const apple = paint('#e04a3c', { gloss: 0.5 })
const windfall = (k: Rig, at: V3) => {
  k.ball(at, [0.17, 0.16, 0.17], apple)
  k.limb([at[0], at[1] + 0.12, at[2]], [at[0] + 0.03, at[1] + 0.24, at[2]], 0.025, 0.02, cane)
  k.plate([[0, 0], [0.1, 0.07], [0.2, 0.02], [0.1, -0.05]], 0.03, leaf, { pos: [at[0] + 0.02, at[1] + 0.2, at[2]] })
}

const PETALS: V3[] = [[-0.7, 2.02, 0.3], [-0.42, 2.34, 0.0], [0.1, 2.44, 0.3], [0.6, 2.26, -0.1], [0.8, 1.9, 0.3], [-0.86, 1.56, 0.1], [0.84, 1.3, 0.5], [-0.8, 0.62, 0.7], [0.96, 0.4, 0.5], [0.4, 0.1, 1.0], [-0.42, 0.08, 1.0], [0.96, 0.12, -0.2]]
const petalFall = (k: Rig, p: Pose) => PETALS.forEach(([x, y, z], i) =>
  k.ball([x + wave(p, 0.08, i / 7), y, z], [0.11, 0.05, 0.14], petal, [i * 40, i * 70, i * 25]))

// Hedgehog whose spines grew into flowering brambles
const brambloom: Creature = {
  id: 'brambloom', size: 0.92, gait: 'hop', head: { at: [0, 0.96, 1.02], r: 0.74 },
  build(k, p) {
    const [welcomes, showers] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const low = lying * 0.14
    const rear = welcomes * 40 + showers * 34 + p.joy * 16
    const upright = Math.min(1, rear / 30)
    const step = p.strike * 0.16 - p.wind * 0.1
    const flare = p.wind * 0.12 + p.cast * 0.2 - p.strike * 0.1 + p.joy * 0.14 - showers * 0.06 - welcomes * 0.02 - (p.sleep + p.sad) * 0.24
    const open = 1 + p.joy * 0.3 + showers * 0.06 - p.sleep * 0.35
    // Sorry, so you get the flowers
    k.at({ rot: [0, p.sad * 128, 0], pos: [p.sad * 0.34, 0, 0] }, () => {
      k.both((side) => {
        const arm: Pull = [upright, [0.72, 1.14 + (side === 1 ? 0.08 : 0), 0.72]]
        const wrist = drawn([0.32, 0.1, 0.46 + step * side], arm, [showers, [0.34, 1.06, 1.02]], [lying, [0.42, 0.1, 0.66]])
        k.limb(drawn([0.3, 0.4, 0.38], [upright, [0.36, 0.92, 0.24]], [lying, [0.34, 0.3, 0.4]]), wrist, 0.14, 0.11, paw)
        k.limb([0.36, 0.4 - low * 0.6, -0.55], drawn([0.38, 0.1, -0.55 - step * side], [lying, [0.52, 0.1, -0.4]]), 0.16, 0.12, paw)
        k.ball(drawn([0.32, 0.08, 0.54 + step * side], [upright, [wrist[0] + 0.04, wrist[1] + 0.08, wrist[2] + 0.05]], [lying, [0.44, 0.08, 0.76]]), [0.13, 0.08 + upright * 0.05, 0.18 - upright * 0.05], paw)
        k.ball(drawn([0.38, 0.08, -0.46 - step * side], [lying, [0.54, 0.08, -0.3]]), [0.14, 0.08, 0.18], paw)
      })
      k.at({ pos: [0, 0.4 - low, -0.5], rot: [-rear, 0, 0] }, () => k.at({ pos: [0, -0.4, 0.5] }, () => {
        k.soft(0.14, () => {
          k.ball([0, 0.78, -0.18], [0.64, 0.58, 0.78], hide)
          k.ball([0, 0.98, 0.42], [0.47, 0.44, 0.42], hide)
        })
        k.soft(0.12, () => {
          k.ball([0, 0.52, 0.1], [0.46, 0.34, 0.66], cream)
          k.at({ pos: [0, 0.82, 0.5], rot: [rear * 0.8, 0, 0] }, () => k.at({ pos: [0, -0.82, -0.5] }, () => {
            k.ball([0, 0.82, 0.66], [0.39, 0.34, 0.34], cream)
            k.limb([0, 0.78, 0.86], [0, 0.86, 1.4], 0.2, 0.07, cream)
          }))
        })
        k.at({ pos: [0, 0.82, 0.5], rot: [rear * 0.8, 0, 0] }, () => k.at({ pos: [0, -0.82, -0.5] }, () => {
          k.ball([0, 0.92, 1.48], [0.1, 0.09, 0.08], nose)
          k.both((side) => {
            k.ball([0.42, 1.08, 0.52], [0.13, 0.15, 0.08], paw, [0, 40, -20 - p.sad * 26])
            k.cone([0.14, 1.28, 0.62], [0.2, 1.52, 0.4], 0.11, quill)
            if (k.skin) bead(k, [0.2, 1.52, 0.4], 0.075)
            k.eye([0.24, 0.92, 0.92], [0.6, 0.08, 1], 0.115, { style: p.sad ? 'calm' : 'bold', iris: '#6a8f2e', tilt: side * 6, look: [0, p.sad * -0.6] })
          })
          blossom(k, [0.16, 1.4, 0.52], [-20, 40, 0], 0.17 * open, petal, pollen)
          k.line([[0.03, 0.76, 1.34], [0.1, 0.71, 1.14], [0.18, 0.74, 0.98]], '#6e3d48', [0.8, 0, 1])
          if (p.joy || welcomes) k.ball([0, 0.72, 1.08], [0.12, 0.08, 0.14], mouth)
          if (p.eat) windfall(k, [0, 0.64 - (1 - p.eat) * 0.12, 1.54])
          k.wear([0, 0.9, 0.74], 0.54, [58, 0, 0])
        }))
        quills(k, [0, 0.78, -0.18], [0.6, 0.54, 0.72], 0.3, 0.13, [[4, 9, 62], [32, 8, 52], [60, 5, 70]])
        k.both(() => {
          const canes = [[0.3, 1.18, 0.12, 1, 0], [0.42, 1.0, -0.3, 1.05, 0.2], [0.24, 1.14, -0.66, 0.95, 0.4]] as const
          canes.forEach(([x, y, z, grow, delay], i) => {
            const sway = wave(p, 0.04 + showers * 0.08, delay)
            const at = (dx: number, dy: number, dz: number): V3 => [x + (dx + sway * dy) * grow, y + (dy + flare * dy * 2) * grow, z + dz * grow]
            const points = [at(0, 0, 0), at(0.1, 0.42, -0.04), at(0.32, 0.66, -0.16), at(0.62, 0.62, -0.3), at(0.8, 0.36, -0.36)]
            k.tube(points, 0.1, 0.05, cane)
            for (const j of [1, 2] as const) k.cone(points[j]!, [points[j]![0] - 0.06, points[j]![1] + 0.2, points[j]![2] - 0.06], 0.055, quillTip)
            blossom(k, points[4]!, facing(40 + i * 45, 14), 0.25 * open, petal, pollen)
            k.plate([[-0.02, 0], [0.14, 0.12], [0.1, 0.3], [0, 0.38], [-0.1, 0.24]], 0.04, leaf, { pos: points[2], rot: [-40, 70 + i * 40, 0] })
            if (i !== 1) k.ball([points[3]![0] - 0.08, points[3]![1] - 0.16, points[3]![2] + 0.06], 0.13, berry)
          })
        })
      }))
    })
    if (showers) petalFall(k, p)
  },
}

const leafLight = paint('#8dbb4c')
const leafDark = paint('#37602f')
const hedge = paint('#558a3c', { grain: 0.18 }, (u) => {
  const f = flecked(u, 13)
  return f > 0.32 ? leafLight : f < -0.34 ? leafDark : null
})
const topiary = paint('#7bac48', { grain: 0.2 }, ([x, y, z]) => (Math.sin(y * 20 + Math.atan2(x, z) * 3) > 0.72 ? hedge : null))
const oldFur = paint('#c9a877')
const oldFace = paint('#f0dcb8')
const timber = paint('#f3ead2')
const lamplight = paint('#ffd768', { glow: true })
const roseHeart = paint('#a82a58')
const rose = paint('#ef6f8f')

const lampLow = paint('#c98f4a', { glow: true })
const lampOut = paint('#4a4a5c')
const mote = paint('#fff0b0', { glow: true })
const wren = paint('#c98a5a')
const wrenBelly = paint('#f6e2c4')
const deadLeaf = paint('#c9823e')

// Whoever nests there comes out to look
const nester = (k: Rig, at: V3) => k.at({ pos: at, rot: [0, 20, 0], scale: 1.4 }, () => {
  k.ball([0, 0.1, 0], [0.13, 0.13, 0.16], wren)
  k.ball([0, 0.07, 0.05], [0.09, 0.09, 0.12], wrenBelly)
  k.ball([0, 0.27, 0.07], [0.1, 0.1, 0.1], wren)
  k.cone([0, 0.26, 0.15], [0, 0.25, 0.25], 0.035, quillTip)
  k.plate([[-0.04, 0], [0.04, 0], [0.05, 0.2], [-0.05, 0.2]], 0.03, wren, { pos: [0, 0.12, -0.14], rot: [-50, 0, 0] })
  k.both(() => k.ball([0.06, 0.29, 0.13], 0.025, nose))
})

// Stand in it, and whatever ails you lets go
function lampFall(k: Rig, p: Pose) {
  k.plate([[-0.3, 0.02], [0.3, 0.02], [0.46, 1.02], [-0.46, 1.02]], 0.03, lamplight, { pos: [0, 0.02, 0.06], rot: [140, 0, 0] })
  for (const [x, y, z, size] of [[-0.3, 0.3, 0.34, 0.06], [0.16, 0.56, 0.44, 0.05], [0.4, 0.14, 0.5, 0.07], [-0.1, 0.92, 0.4, 0.05], [0.3, 0.94, 0.3, 0.06]] as const) k.ball([x, y + wave(p, 0.05, x), z], size, mote)
}

// Ancient hedgehog with a gated hedge for quills
const hedgerow: Creature = {
  id: 'hedgerow', size: 1, head: { at: [0, 0.94, 1.5], r: 0.8 },
  build(k, p) {
    const [unlatches, shines] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const nod = wave(p, 0.03) - p.wind * 0.08 + p.strike * 0.08 - lying * 0.1
    const grow = 1 + p.cast * 0.35 + p.strike * 0.2 - p.wind * 0.2 + (p.joy + shines) * 0.28 - (p.sleep + p.sad) * 0.22
    const bloomed = 1 + (p.joy + shines) * 0.35 - (p.sleep + p.sad) * 0.3
    const lamp = p.sad ? lampOut : p.sleep || unlatches ? lampLow : lamplight
    const ajar = unlatches * 62 + shines * 108 + p.sad * 24
    k.at({ pos: [0, -lying * 0.14, 0] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.62, -0.1], [0.86, 0.42, 1.1], oldFur)
        k.ball([0, 0.74 + nod, 1.0], [0.54, 0.46, 0.48], oldFace)
        k.limb([0, 0.66 + nod, 1.35], [0, 0.72 + nod, 2.02], 0.28, 0.1, oldFace)
      })
      k.ball([0, 0.8 + nod, 2.12], [0.14, 0.12, 0.11], nose)
      k.both((side) => {
        const reach = p.strike * 0.18 * side
        k.limb([0.56, 0.4, 0.62], [0.6 + lying * 0.1, 0.14 + lying * 0.14, 0.7 + reach + lying * 0.1], 0.24, 0.2, oldFur)
        k.limb([0.58, 0.4, -0.8], [0.62 + lying * 0.1, 0.14 + lying * 0.14, -0.78], 0.26, 0.22, oldFur)
        for (const x of [-0.13, 0, 0.13]) for (const z of [0.84 + reach, -0.6]) k.cone([0.6 + x + lying * 0.1, 0.09 + lying * 0.14, z + lying * 0.1], [0.6 + x + lying * 0.1, 0.03 + lying * 0.14, z + 0.18 + lying * 0.1], 0.07, nose)
        k.eye([0.3, 0.9 + nod, 1.4], [0.6, 0.05, 1], [0.13, 0.14], { style: 'calm', iris: '#d99a2b', look: [0, p.sad * -0.6] })
        k.tube([[0.12, 1.1 + nod, 1.5], [0.4, 1.12 + nod, 1.36], [0.62 - p.sad * 0.06, 0.92 + nod + wave(p, 0.02) - p.sad * 0.1 + p.joy * 0.14, 1.3]], 0.08, 0.04, timber)
      })
      k.soft(0.12, () => {
        k.box([0, 1.32, -0.24], [0.98, 0.72, 1.18], 0.36, hedge)
        k.ball([0, 1.3, 0.92], [0.62, 0.4, 0.34], hedge)
      })
      for (const [z, x, h] of [[0.6, 0.42, 0.5], [0.05, 0.5, 0.62], [-0.5, 0.5, 0.58], [-1.0, 0.4, 0.46]] as const) {
        k.both(() => {
          k.cone([x, 1.94, z], [x * 1.45, 1.94 + h * grow, z - 0.16], 0.25, topiary)
          if (k.skin) bead(k, [x * 1.45, 1.94 + h * grow, z - 0.16], 0.12)
        })
      }
      k.both(() => {
        for (const [y, z] of [[1.62, 0.62], [1.62, -1.05]] as const) {
          k.cone([0.9, y, z], [0.9 + 0.36 * grow, y + 0.22, z - 0.1], 0.2, topiary)
          if (k.skin) bead(k, [0.9 + 0.36 * grow, y + 0.22, z - 0.1], 0.1)
        }
        k.at({ pos: [0.99, 0.82, -0.25], rot: [0, 90, 0] }, () => {
          k.plate([[-0.34, 0], [0.34, 0], [0.34, 0.6], [0.2, 0.84], [0, 0.94], [-0.2, 0.84], [-0.34, 0.6]], 0.05, lamp)
          k.tube([[-0.4, 0, 0.04], [-0.4, 0.62, 0.04], [-0.24, 0.92, 0.04], [0, 1.04, 0.04], [0.24, 0.92, 0.04], [0.4, 0.62, 0.04], [0.4, 0, 0.04]], 0.07, 0.07, leafDark)
          k.at({ pos: [-0.32, 0, 0.08], rot: [0, -ajar, 0] }, () => k.at({ pos: [0.32, 0, -0.08] }, () => {
            for (const x of [-0.26, -0.09, 0.09, 0.26]) k.box([x, 0.26, 0.08], [0.05, 0.27, 0.03], 0.02, timber)
            k.box([0, 0.36, 0.11], [0.32, 0.04, 0.03], 0.02, timber)
          }))
          if (shines) lampFall(k, p)
        })
        for (const [y, z, r] of [[1.2, 0.5, 0.2], [1.86, 0.3, 0.17], [1.8, -0.75, 0.2], [1.1, -1.0, 0.18]] as const) blossom(k, [1.04, y, z], [-14, 66, 0], r * bloomed, rose, roseHeart, 6)
      })
      for (const [x, y, z, r] of [[0.42, 1.55, 1.02, 0.2], [-0.45, 1.75, 0.92, 0.18], [0.35, 1.6, -1.42, 0.22], [-0.4, 1.2, -1.42, 0.18]] as const) {
        blossom(k, [x, y, z + Math.sign(z) * 0.1], [-14, z > 0 ? x * 50 : 180 - x * 50, 0], r * bloomed, rose, roseHeart, 6)
      }
      if (p.rest || shines) nester(k, [-0.1, 2.02, 0.32])
      if (p.eat) k.plate([[0, 0.02], [0.14, 0.14], [0.3, 0.12], [0.42, 0], [0.3, -0.12], [0.14, -0.12]], 0.05, deadLeaf, { pos: [-0.16, 0.5 + nod - (1 - p.eat) * 0.1, 2.1], rot: [20, 30, 14] })
      k.wear([0, 0.8 + nod, 1.2], 0.66, [66, 0, 0])
    })
  },
}

const gill = paint('#f3dfc4')
const gillLine = paint('#c79a86')
const gilled = paint('#f3dfc4', {}, ([x, , z]) => (Math.sin(Math.atan2(x, z) * 22) > 0.35 ? gillLine : null))
const wart = paint('#fff1d6')
const cap = paint('#d8432f', { gloss: 0.18 }, (u) => (u[1] < -0.12 ? gilled : null))
const feather = paint('#a87348', {}, ([x, y]) => (Math.abs(x + y * 0.6 - 0.18) < 0.045 ? gill : x + y * 0.6 > 0.18 && Math.sin((y + x * 0.4) * 34) > 0.3 ? darkFeather : null))
const darkFeather = paint('#6a4334')
const down = paint('#f0dcc0')
const brown = paint('#a87348')
const bill = paint('#e8983a')
const spore = paint('#ffe9a8', { glow: true })

const stallLight = paint('#ffc94a', { glow: true })
function warts(k: Rig, center: V3, reach: V3, spots: readonly (readonly [heading: number, height: number, size: number])[]) {
  for (const [heading, height, size] of spots) k.ball(outward(heading, height, reach, center), [size, size, size * 0.45], k.skin ? stallLight : wart, facing(heading, height))
}

const SPARROW_WING: V2[] = [[-0.12, 0.04], [0.02, 0.1], [0.34, 0.04], [0.74, -0.2], [0.54, -0.24], [0.5, -0.36], [0.34, -0.33], [0.24, -0.42], [0, -0.3]]

const dust = paint('#f6e0a4', { contrast: 0.5 })
const puffs = (k: Rig, list: readonly (readonly [x: number, y: number, z: number, size: number])[]) => list.forEach(([x, y, z, size]) => k.ball([x, y, z], [size, size * 0.86, size], dust))
const beetle = paint('#2f6f78', { gloss: 0.8 })

// Pugnacious sparrow under a red mushroom cap
const sporrow: Creature = {
  id: 'sporrow', size: 0.78, gait: 'hop', head: { at: [0, 1.1, 0.15], r: 0.86 },
  build(k, p) {
    const [hides, bursts] = [early(p), late(p)]
    const bob = wave(p, 0.025)
    const open = p.strike * 62 + p.cast * 40 + p.wind * 12 + wave(p, 4) + p.joy * 62 + bursts * 74
    const low = Math.max(p.sleep, p.rest) * 0.17 + hides * 0.12
    const gape = Math.max(p.joy, bursts, p.eat < 1 ? p.eat : 0)
    k.at({ pos: [0, -low, 0], scale: [1 + hides * 0.1, 1 - hides * 0.36, 1 + hides * 0.1] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.62, -0.04], [0.43, 0.4, 0.48], brown)
        k.ball([0, 0.58, 0.12], [0.38 + (p.rest + bursts) * 0.04, 0.34, 0.38 + (p.rest + bursts) * 0.06], down)
        k.ball([0, 0.96 + bob, 0.16], [0.37, 0.32, 0.35], brown)
      })
      k.both(() => {
        k.ball([0.2, 0.88 + bob, 0.33], [0.18, 0.15, 0.16], down)
        k.at({ pos: [0.38, 0.8, 0.12], rot: [0, -open * 0.5, open - p.sad * 12] }, () => k.plate(SPARROW_WING, 0.03, feather, { rot: [0, 78, 0], round: 0.03 }))
        k.eye([0.19, 1.0 + bob, 0.46], [0.45, 0.05, 1], 0.115, { style: p.sad ? 'calm' : 'angry', iris: k.skin ? '#ffb52e' : '#c8501f', look: [0, p.rest * 0.8 - p.sad * 0.7] })
      })
      k.ball([0, 0.76 + bob, 0.44], [0.16, 0.12, 0.1], darkFeather)
      k.cone([0, 0.92 + bob, 0.46], [0, 0.88 + bob + gape * 0.08, 0.76], 0.12, bill)
      if (gape) k.cone([0, 0.84 + bob, 0.46], [0, 0.73 + bob, 0.68], 0.09, bill)
      if (p.eat) k.at({ pos: [0, 0.84 + bob, 0.86], rot: [0, 40, 0] }, () => {
        k.ball([0, 0, 0], [0.12, 0.09, 0.15], beetle)
        k.both((side) => k.limb([0.08, -0.02, 0.02 * side], [0.18, -0.1, 0.05 * side], 0.025, 0.02, nose))
      })
      for (const x of [-1, 0, 1]) k.plate([[-0.07, 0], [0.07, 0], [0.11, 0.62], [0, 0.68], [-0.11, 0.62]], 0.05, x ? darkFeather : brown, { pos: [x * 0.08, 0.56, -0.38], rot: [-62 + wave(p, 6) - p.strike * 20 + (p.joy + bursts) * 34 - p.sad * 26, 0, x * (-14 - bursts * 14)] })
      k.wear([0, 0.96 + bob, 0.16], 0.4)
    })
    k.both(() => {
      k.tube([[0.16, 0.3 - low * 0.8, 0.05], [0.17, 0.05, 0.08]], 0.05, 0.04, bill)
      for (const x of [-0.1, 0, 0.1]) k.limb([0.17, 0.04, 0.08], [0.17 + x, 0.03, 0.26 - Math.abs(x) * 0.4], 0.04, 0.03, bill)
    })
    const slip = p.sleep * 0.1 - p.sad * 0.04 + hides * 0.6 - p.joy * 0.14 - bursts * 0.16
    const tip: V3 = [-10 + p.strike * 16 + p.sleep * 12 - p.sad * 12 - hides * 6 - bursts * 10, p.rest * 30, wave(p, 2.5, 0.2) + p.hurt * 10 - p.rest * 12 - p.sad * 6 + p.joy * 8]
    k.at({ pos: [0, 1.24 + bob * 1.5 - p.wind * 0.06 - low - slip, 0.08], rot: tip, scale: [1, 1 + p.cast * 0.14 + (p.joy + bursts) * 0.1 - p.sad * 0.16, 1] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.04, 0], [0.84, 0.24, 0.8], cap)
        k.ball([0, 0.16, -0.02], [0.6, 0.4, 0.58], cap)
      })
      warts(k, [0, 0.1, 0], [0.72, 0.44, 0.7], [[20, 34, 0.17], [78, 30, 0.13], [130, 40, 0.17], [205, 32, 0.15], [262, 36, 0.14], [318, 24, 0.13], [60, 78, 0.14]])
    })
    if (p.cast || p.joy) for (const [x, y, z] of [[0.7, 1.75, 0.3], [-0.55, 1.9, 0.3], [0.2, 2.0, -0.2], [0.9, 1.35, -0.2], [-0.85, 1.45, 0.1]] as const) k.ball([x, y, z], 0.07, spore)
    if (hides) puffs(k, [[-0.84, 0.22, 0.4, 0.2], [-0.44, 0.22, 0.82, 0.16], [0.84, 0.22, 0.5, 0.18], [0.94, 0.32, -0.16, 0.18], [-0.9, 0.3, -0.26, 0.17], [0.2, 0.34, -0.82, 0.2]])
    if (bursts) puffs(k, [[-0.72, 0.26, 0.3, 0.26], [-0.4, 0.24, 0.62, 0.2], [0.02, 0.22, 0.74, 0.17], [0.46, 0.24, 0.6, 0.2], [0.76, 0.28, 0.2, 0.28], [0.7, 0.28, -0.32, 0.26], [0.1, 0.34, -0.56, 0.28], [-0.6, 0.3, -0.34, 0.27], [-1.12, 0.62, 0.2, 0.14], [1.16, 0.74, 0.1, 0.13], [-0.9, 0.96, -0.4, 0.09], [0.98, 1.12, -0.3, 0.09]])
  },
}

const parasol = paint('#a92e56', { gloss: 0.15 }, (u) => (u[1] < -0.2 ? gilled : null))
const plume = paint('#efe3d2')
const wine = paint('#7c2f5c')
const wingGill = paint('#efe3d2', {}, ([x, y]) => (x < 0.16 || y > -0.05 ? wine : Math.sin((y + x * 0.35) * 42) > 0.25 ? wine : null))
const shank = paint('#5b3a5e')
const longBill = paint('#e7b04a', {}, ([, y]) => (y > 0.7 ? shank : null))

const STORK_WING: V2[] = [[-0.12, 0.05], [0.3, 0.08], [0.86, -0.34], [1.02, -0.72], [0.78, -0.66], [0.72, -0.82], [0.54, -0.66], [0.42, -0.74], [0.24, -0.52], [0, -0.38]]

const coin = paint('#ffcb45', { gloss: 0.8 })
const ripple = paint('#d3f1f2')
const contractInk = paint('#6b4a63')
const sealWax = paint('#d62f45', { gloss: 0.5 })
const paper = paint('#fff4d8', {}, ([x, y]) => ((y * 6.4 + 60) % 1 < 0.34 && y > -0.62 && y < -0.1 && Math.abs(x) < 0.22 - (y < -0.5 ? 0.12 : 0) ? contractInk : null))

const contract = (k: Rig, how: { pos: V3; rot: V3 }) => k.at(how, () => {
  k.plate([[-0.3, 0], [0.3, 0], [0.31, -0.84], [-0.29, -0.84]], 0.03, paper)
  k.limb([-0.3, -0.86, 0.03], [0.32, -0.86, 0.03], 0.06, 0.06, paper)
  k.ball([0.16, -0.7, 0.05], [0.11, 0.11, 0.05], sealWax)
})

// Thin wandering stork under a toadstool hat
const toadstork: Creature = {
  id: 'toadstork', size: 0.95, head: { at: [0, 2.44, 0.6], r: 0.74 },
  build(k, p) {
    const sway = wave(p, 0.03)
    const [offers, closes] = [early(p), late(p)]
    const open = p.strike * 58 + p.cast * 46 + wave(p, 3) + p.joy * 64 + closes * 78 - p.sad * 10
    const pulls: Pull[] = [[p.sleep, [0, 2.24, 0.3]], [p.rest, [sway, 2.44, 0.38]], [p.sad, [0, 2.3, 0.62]], [closes, [0, 1.42, 1.06]]]
    const head = drawn([sway, 2.6 - p.strike * 0.5 + p.wind * 0.05, 0.44 + p.strike * 0.4 - p.wind * 0.12], ...pulls)
    const bow = p.sleep * 44 + p.rest * 12 + p.sad * 30 + closes * 46
    k.at({ pos: [0, -0.26, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 1.6, -0.12], [0.31, 0.31, 0.52], plume, [-14, 0, 0])
        k.tube([[0, 1.72, 0.28], drawn([0, 1.92, 0.5], [closes, [0, 1.9, 0.62]]), drawn([sway * 0.5, 2.22 - p.strike * 0.25, 0.42 + p.strike * 0.25], [p.sleep, [0, 2.06, 0.46]], [p.sad, [0, 2.2, 0.6]], [closes, [0, 1.72, 0.92]]), head], 0.17, 0.12, plume)
        k.ball(head, [0.26, 0.25, 0.28], plume)
      })
      around(9, (h) => k.at({ pos: [0, 1.86, 0.42], rot: [24, 0, 0] }, () => k.ball(outward(h, -8, [0.24, 0.2, 0.24], [0, 0, 0]), [0.12, 0.06, 0.12], gill)))
    })
    const tuck = Math.max(p.strike, p.sad, closes)
    k.tube([[-0.14, 1.12, -0.1], [-0.15, 0.62, -0.18], [-0.15, 0.06, -0.06]], 0.065, 0.045, shank)
    const raised = drawn([0.18, 0.56 - tuck * 0.46, -0.02 + tuck * 0.3], [p.joy, [0.84, 0.86, 0.34]])
    k.tube([[0.15, 1.12, -0.05], drawn([0.18, 0.84 - tuck * 0.2, 0.34 - tuck * 0.2], [p.joy, [0.46, 1.04, 0.36]]), raised], 0.065, 0.045, shank)
    const feet: V3[] = [[-0.15, 0.05, -0.06], [raised[0], raised[1] - 0.02 - tuck * 0.03, raised[2]]]
    feet.forEach(([x, y, z], i) => {
      const droop = i && !tuck ? 0.16 : 0
      for (const [dx, dz] of [[-0.16, 0.2], [0, 0.27], [0.16, 0.2], [0, -0.16]] as const) k.limb([x, y, z], [x + dx * (droop ? 0.4 : 1), y - 0.02 - droop, z + dz * (droop ? 0.4 : 1)], 0.045, 0.03, shank)
    })
    k.both(() => k.at({ pos: [0.27, 1.56, 0.12], rot: [0, -open * 0.45, 8 + open] }, () => k.plate(STORK_WING, 0.05, wingGill, { rot: [0, 82, 0], round: 0.03 })))
    k.at({ pos: [head[0], head[1] - 0.26, head[2]], rot: [bow, 0, 0] }, () => {
      k.limb([0, -0.05, 0.18], [0, -0.32, 1.06], 0.12, 0.04, longBill)
      if (p.joy) k.limb([0, -0.12, 0.16], [0, -0.56, 0.9], 0.09, 0.035, longBill)
      k.both(() => k.eye([0.17, 0.02, 0.2], [0.8, 0.02, 1], [0.12, 0.12], { style: p.rest ? 'sleepy' : p.sad ? 'calm' : 'sly', iris: '#e8b02c', white: '#fff1c0', look: [0, p.sad * -0.7] }))
      if (p.eat) k.at({ pos: [0, -0.4, 1.12], rot: [0, 60, 0] }, () => k.ball([0, 0, 0], [0.17, 0.17, 0.05], coin))
      k.wear([0, 0, 0], 0.32)
      k.at({ pos: [0, 0.29 - p.sleep * 0.08 - offers * 0.08, -0.06], rot: [-15 + p.strike * 18 + (p.sleep + p.sad) * 10 + offers * 24 - closes * 10 - p.joy * 6, 0, wave(p, 2, 0.25) + p.hurt * 10 - 4 + p.joy * 14] }, () => {
        k.soft(0.16, () => {
          k.ball([0, 0, 0], [0.9, 0.16, 0.88], parasol)
          k.ball([0, 0.12, -0.02], [0.52, 0.26 + p.cast * 0.06, 0.5], parasol)
          k.limb([0, 0.28, -0.02], [0.02, 0.52, -0.08], 0.15, 0.07, parasol)
        })
        warts(k, [0, 0.09, 0], [0.72, 0.3, 0.7], [[20, 32, 0.14], [72, 22, 0.11], [128, 34, 0.14], [190, 24, 0.12], [250, 34, 0.14], [312, 22, 0.11]])
      })
    })
    if (offers) contract(k, { pos: [0.62, 2.18, 0.56], rot: [wave(p, 4), 40, 0] })
    if (closes) {
      contract(k, { pos: [-0.02, 0.05, 0.98], rot: [-90, 0, 0] })
      around(7, (a) => k.limb(outward(a, 12, [0.42, 0.3, 0.3], [0, 0.1, 1.42]), outward(a, 26, [0.62, 0.4, 0.46], [0, 0.1, 1.42]), 0.035, 0.02, spore), 12)
    }
    if (p.rest) for (const r of [0.3, 0.52]) k.ring([-0.15, 0.02, -0.02], r, 0.022, ripple)
    if (p.cast || p.joy) for (const [x, y, z] of [[0.8, 2.15, 0.3], [-0.7, 2.2, 0.7], [0.5, 1.9, 0.8], [-0.8, 2, 0]] as const) k.ball([x, y, z], 0.07, spore)
  },
}

const barkDark = paint('#4a3048')
const bark = paint('#80606a', { grain: 0.1 }, ([x, y, z]) => (Math.sin(Math.atan2(x, z) * 9 + Math.sin(y * 5) * 1.4) > 0.82 ? barkDark : null))
const barkPale = paint('#a07f80', { grain: 0.1 })
const barnacle = paint('#d9cfae')
const tideRoot = paint('#574a63', {}, (u) => (u[1] < 0.2 + Math.sin(u[0] * 5) * 0.06 ? barnacle : null))
const hollow = paint('#1d1230', { contrast: 0.5 })
const crownLight = paint('#6fa868')
const crownDark = paint('#1f4a4c')
const crown = paint('#3b7a5c', { grain: 0.16 }, (u) => {
  const f = flecked(u, 9)
  return u[1] < -0.35 ? crownDark : f > 0.34 ? crownLight : f < -0.4 ? crownDark : null
})
const moss = paint('#8fae62')
const iron = paint('#3a3148', { gloss: 0.4 })
const flame = paint('#ffc14a', { glow: true })
const headstone = paint('#a9a4b4', { grain: 0.1 }, ([x, y]) => (Math.abs(y - 0.45) < 0.06 && Math.abs(x) < 0.55 || Math.abs(y - 0.15) < 0.06 && Math.abs(x) < 0.35 ? graveCut : null))
const graveCut = paint('#6d667c')

const ember = paint('#b0793a', { glow: true })
const leafPale = paint('#f2faff', { glow: true })
const turned = paint('#c3d6dc', { grain: 0.12 }, (u) => {
  const f = flecked(u, 9)
  return u[1] < -0.35 ? crown : f > 0.3 ? leafPale : f < -0.42 ? crownLight : null
})
const moonWater = paint('#1b1c3a', { gloss: 0.6 })
const moonShine = paint('#fff7d0', { glow: true })
const seedHusk = paint('#7c4a3a', { gloss: 0.4 })
const FALLEN_LEAF: V2[] = [[0, -0.17], [0.09, -0.03], [0.05, 0.1], [0, 0.18], [-0.05, 0.1], [-0.09, -0.03]]
const FALLEN = [[-0.72, 1.36, 1.0, 20], [0.86, 0.5, 1.2, 130], [-0.36, 0.7, 1.4, 75], [1.36, 1.7, -0.1, 40], [-0.9, 0.6, -0.9, 100]] as const
const FIREFLIES: V3[] = [[-0.62, 1.7, 1.1], [0.72, 1.36, 1.2], [1.3, 2.3, 0.3], [-1.32, 1.5, 0.4], [0.2, 0.86, 1.5], [-0.9, 1.9, -0.9], [0.9, 1.7, -0.9]]

const lifted = ([x, y, z]: V3, up: number, ahead: number): V3 => [x, y + up, z + ahead]

// One root at a time, when nobody looks
function rootStep(p: Pose, root: number): [up: number, ahead: number] {
  const since = (p.t - (root * 3 % 8) / 8 + 2) % 1
  const up = since < 0.125 ? 0.3 : 0
  return [up * p.walk, (0.14 - since * 0.28) * p.walk * (up ? 0.4 : 1)]
}

const moonCup = (k: Rig, at: V3) => k.at({ pos: at, rot: [30, 0, 0], scale: 1.4 }, () => {
  k.ball([0, 0, 0], [0.24, 0.12, 0.24], barkPale)
  k.ball([0, 0.08, 0], [0.2, 0.05, 0.2], moonWater)
  k.ball([0, 0.13, 0.05], [0.08, 0.03, 0.08], moonShine)
})

function seed(k: Rig, p: Pose, at: V3) {
  k.at({ pos: at, rot: [wave(p, 6), 0, 8], scale: 1.5 }, () => {
    k.soft(0.05, () => {
      k.ball([0, 0.06, 0], [0.13, 0.17, 0.13], seedHusk)
      k.limb([0, 0, 0], [0, -0.42, 0], 0.08, 0.035, leafSprout)
    })
    around(5, (a) => k.at({ pos: [0, -0.08, 0], rot: [0, 34, a] }, () => k.limb([0, 0.34, 0], [0, 0.42, 0], 0.03, 0.02, moonShine)), 36)
  })
}
const leafSprout = paint('#9fd36a')

// Ancient walking mangrove that carries a lantern
const mangrave: Creature = {
  id: 'mangrave', size: 1, gait: 'drift', head: { at: [0, 1.95, 0.4], r: 0.76 },
  build(k, p) {
    const sway = wave(p, 0.05)
    const slam = p.strike
    const [waits, turns] = [early(p), late(p)]
    const still = Math.max(p.sleep, waits)
    const sag = p.sad * 0.2 + p.sleep * 0.12 + p.rest * 0.06 + p.joy * 0.2
    const canopy = turns ? turned : crown
    const light = still || p.sad ? ember : flame
    k.box([0.3, 0.34, 0.16], [0.25, 0.4, 0.08], 0.08, headstone, [-10, 24, 7])
    const stilts = [[20, 1.0, 1.2], [68, 1.28, 1.36], [112, 1.05, 1.1], [158, 1.2, 1.3], [205, 1.05, 1.15], [250, 1.25, 1.34], [296, 1.08, 1.1], [336, 1.2, 1.26]] as const
    k.soft(0.12, () => {
      k.tube([[0, 1.3, 0], [0, 1.8, 0.04], [sway * 0.3, 2.3, -0.02], [0.05 + sway * 0.5, 2.7, -0.1]], 0.42, 0.24, bark)
      k.ball([0, 1.86, 0.1], [0.56, 0.62, 0.46], bark)
      stilts.forEach(([h, far, high], i) => {
        const at = (r: number, y: number): V3 => outward(h, 0, [r * far, 0, r * far], [0, y, 0])
        const step = i % 2 ? slam * 0.1 : 0
        const [up, ahead] = rootStep(p, i)
        k.tube([at(0.26, 1.42), at(0.56, high + 0.06 + step + up * 0.6), lifted(at(0.82, high - 0.16 + step), up * 0.9, ahead * 0.3), lifted(at(0.96, high * 0.6), up, ahead * 0.7), lifted(at(1.0, 0.44), up, ahead)], 0.17, 0.075, bark)
      })
    })
    stilts.forEach(([h, far], i) => {
      const at = (r: number, y: number): V3 => outward(h, 0, [r * far, 0, r * far], [0, y, 0])
      const [up, ahead] = rootStep(p, i)
      k.limb(lifted(at(1.0, 0.48), up, ahead), lifted(at(1.06, 0.02), up, ahead), 0.085, 0.055, tideRoot)
      if (i % 2) k.tube([at(0.8, 1.06), at(0.62, 0.6), at(0.58, 0.02)], 0.06, 0.04, tideRoot)
    })
    k.ball([0, 1.78, 0.4], [0.4, 0.56, 0.2], waits ? barkDark : hollow)
    k.soft(0.07, () => {
      const rim = Array.from({ length: 13 }, (_, i): V3 => {
        const a = (i / 12) * TAU
        return [Math.sin(a) * (0.36 + Math.cos(a) * 0.1), 1.78 + Math.cos(a) * 0.6, 0.5 - Math.abs(Math.sin(a)) * 0.07]
      })
      k.tube(rim, 0.09, 0.09, barkPale)
      k.limb([0, 2.34, 0.56], [0, 2.02, 0.66], 0.1, 0.05, barkPale)
      k.both(() => k.limb([0.04, 2.34, 0.62], [0.52, 2.0, 0.48], 0.12, 0.1, barkPale))
    })
    k.both(() => {
      if (waits) k.line([[0.08, 1.9, 0.62], [0.18, 1.86, 0.62], [0.28, 1.9, 0.6]], '#2c1b2e')
      else k.eye([0.185, 1.9 - p.sad * 0.05, 0.6], [0.2, 0, 1], [0.12 + turns * 0.02, 0.1 + turns * 0.04 - (p.sad + p.rest) * 0.03], k.skin ? { style: 'glow', iris: '#4fb4f2', white: '#eafaff' } : { style: 'glow', iris: '#ff9d2e', white: '#fff3b8' })
      k.plate([[-0.1, 0], [0.14, 0], [0.12, -0.24], [0.02, -0.4], [-0.06, -0.2]], 0.06, moss, { pos: [0.4, 2.08, 0.55], rot: [0, 28, wave(p, 4)] })
    })
    const gestures: Pull[] = [[p.sleep, [1.36, 0.98, 0.66]], [p.sad, [1.3, 0.94, 0.72]], [p.rest, [0.98, 0.92, 0.92]], [p.eat ? 0.6 + p.eat * 0.4 : 0, [0.44, 1.5, 1.24]], [p.joy, [1.66, 2.44, 0.5]], [waits, [1.7, 2.06, 0.2]], [turns, [1.7, 2.04, 0.86]]]
    const hand = drawn([1.72 - slam * 0.85, 1.86 + p.wind * 0.5 - slam * 0.5 + sway, 0.62 + slam * 0.6], ...gestures)
    const elbows: Pull = [Math.max(p.sleep, p.sad, p.rest, p.eat), [1.16, 1.62, 0.6]]
    k.soft(0.08, () => {
      k.tube([[0.4, 2.1, 0], drawn([0.92 - slam * 0.1, 1.94 + p.wind * 0.3, 0.2 + slam * 0.2], [elbows[0], [0.86, 1.9, 0.3]]), drawn([1.4 - slam * 0.5, 2.14 + p.wind * 0.4 - slam * 0.3, 0.42 + slam * 0.4], elbows), hand], 0.17, 0.11, bark)
      for (const [dx, dy, dz] of [[-0.2, -0.34, 0.16], [0.0, -0.42, 0.24], [0.18, -0.34, 0.14], [0.26, -0.1, -0.02]] as const) {
        const knuckle: V3 = [hand[0] + dx, hand[1] + dy * 0.4, hand[2] + dz]
        k.limb(hand, knuckle, 0.085, 0.06, bark)
        k.cone(knuckle, [knuckle[0] + dx * 0.15, knuckle[1] + dy * 0.7 + p.cast * 0.3, knuckle[2]], 0.06, bark)
      }
    })
    if (p.eat) moonCup(k, [hand[0] - 0.02, hand[1] + 0.02, hand[2] + 0.16])
    if (turns) seed(k, p, [hand[0] + 0.08, hand[1] - 0.8, hand[2] + 0.14])
    if (p.sad) for (const [x, y, z, r] of FALLEN) k.plate(FALLEN_LEAF, 0.04, crownLight, { pos: [x + wave(p, 0.05, y), y, z], rot: [70, r, r * 0.4] })
    if (p.joy) for (const [x, y, z] of FIREFLIES) k.ball([x + wave(p, 0.06, y), y + wave(p, 0.06, x), z], 0.065, flame)
    const lift = p.cast * 0.2 + p.joy * 0.12 + turns * 0.14 - (still + p.sad) * 0.42 - p.rest * 0.1
    k.tube([[-0.34, 2.15, 0.02], [-0.7, 2.42, 0.36], [-0.96, 2.5 + lift, 0.74], [-1.04, 2.34 + lift, 0.9]], 0.15, 0.05, bark)
    k.at({ pos: [-1.04, 2.34 + lift, 0.88], rot: [wave(p, 7) + slam * 30 - p.wind * 16, 0, wave(p, 9, 0.2) - p.hurt * 24], scale: 1.12 }, () => {
      k.limb([0, 0, 0], [0, -0.2, 0], 0.025, 0.025, iron)
      k.cone([0, -0.3, 0], [0, -0.1, 0], 0.21, iron)
      const flare = p.cast + turns * 1.5 + p.joy * 0.6 - (still + p.sad) * 0.9
      k.ball([0, -0.52, 0], [0.19 + flare * 0.07, 0.23 + flare * 0.05, 0.19 + flare * 0.07], light)
      if (turns) around(8, (a) => k.at({ pos: [0, -0.52, 0], rot: [0, 34, a + 22] }, () => k.limb([0, 0.44, 0], [0, 0.56, 0], 0.035, 0.02, flame)))
      around(4, (h) => k.limb(outward(h, 0, [0.2, 0, 0.2], [0, -0.34, 0]), outward(h, 0, [0.2, 0, 0.2], [0, -0.72, 0]), 0.03, 0.03, iron), 45)
      k.ring([0, -0.75, 0], 0.17, 0.055, iron)
    })
    const pads = [
      [[-0.12, 3.22, -0.16], 0.86, 0.1], [[1.02, 2.86, 0.0], 0.66, 0.2], [[-0.98, 2.92, -0.42], 0.56, 0.35], [[0.42, 2.72, 0.66], 0.44, 0.15], [[0.2, 2.74, -0.92], 0.54, 0.3],
    ] as const
    pads.forEach(([[x, y, z], r, delay], i) => {
      const drift = waits ? 0 : wave(p, 0.045, delay) + p.hurt * 0.08
      k.tube([[0.03, 2.4, -0.05], [x * 0.55, y - 0.34 - sag * 0.5, z * 0.55], [x + drift, y - 0.06 - sag, z]], 0.13, 0.08, bark)
      k.at({ pos: [x + drift, y + p.cast * 0.06 - sag, z], rot: [0, delay * 300, waits ? 0 : wave(p, 2.5, delay) - x * p.sad * 14], scale: r }, () => {
        k.soft(0.14, () => {
          k.ball([0, 0, 0], [1, 0.3, 0.84], canopy)
          k.ball([-0.22, 0.2, 0.05], [0.62, 0.3, 0.55], canopy)
          k.ball([0.42, 0.12, -0.12], [0.44, 0.24, 0.42], canopy)
        })
        for (const [px, pz, drop] of [[0.78, 0.2, 0.62], [-0.7, 0.36, 0.5], [0.1, 0.66, 0.42], [-0.2, -0.64, 0.6]] as const) {
          k.tube([[px, -0.12, pz], [px + drift, -0.12 - drop * 0.55, pz], [px + drift * 3, -0.12 - drop, pz]], 0.075, 0.035, moss)
        }
        if (i === 1) k.wear([-0.1, -0.22 - p.cast * 0.2, 0.05], 0.62, [0, 0, -8])
      })
    })
  },
}

export const BLOOM: Creature[] = [thimbloom, brambloom, hedgerow, sporrow, toadstork, mangrave]
