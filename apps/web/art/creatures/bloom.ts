import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Rig } from '../kit/rig.ts'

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

// Tiny hedgehog under a foxglove thimble with a turned up brim
const thimbloom: Creature = {
  id: 'thimbloom', size: 0.8, head: { at: [0, 1.15, 0.2], r: 0.86 },
  build(k, p) {
    around(5, (h, row) => {
      for (const e of [-8, 24, 52]) k.cone(outward(h + (row % 2) * 6, e, [0.38, 0.4, 0.4], [0, 0.56, -0.08]), outward(h + (row % 2) * 6, e + 10, [0.72, 0.74, 0.76], [0, 0.56, -0.08]), 0.12, quill)
    }, 100, 200)
    k.soft(0.14, () => {
      k.ball([0, 0.52, -0.06], [0.46, 0.46, 0.44], hide)
      k.ball([0, 0.42, 0.14], [0.36, 0.36, 0.32], cream)
      k.ball([0, 0.88, 0.2], [0.46, 0.38, 0.42], cream)
      k.limb([0, 0.82, 0.5], [0, 0.84, 0.86], 0.19, 0.08, cream)
    })
    k.ball([0, 0.88, 0.94], [0.09, 0.08, 0.07], nose)
    k.both((side) => {
      k.limb([0.3, 0.55, 0.3], [0.28 - p.cast * 0.1, 0.42 + p.cast * 0.35 + wave(p, 0.02, side * 0.2), 0.5], 0.1, 0.09, paw)
      k.ball([0.2, 0.08, 0.2], [0.15, 0.09, 0.21], paw)
      k.eye([0.24, 0.96, 0.54], [0.5, 0.05, 1], 0.12, { style: 'bold', iris: '#6a8f2e' })
    })
    k.line([[-0.07, 0.72, 0.8], [0, 0.7, 0.84], [0.07, 0.72, 0.8]], '#6e3d48')
    k.at({ pos: [0, 1.12 - p.wind * 0.12 + p.cast * 0.14, 0.02], rot: [-16 + p.strike * 34 + wave(p, 2), 0, wave(p, 3, 0.2) - p.hurt * 16] }, () => {
      k.soft(0.08, () => {
        k.limb([0, 0.02, 0], [0, 0.42, 0], 0.5, 0.42, bell)
        k.limb([0, 0.42, 0], [0, 0.86, -0.02], 0.42, 0.27, bell)
      })
      k.soft(0.05, () => around(7, (a) => k.at({ rot: [0, a, 0] }, () => k.ball([0, 0.02, 0.55], [0.28, 0.2, 0.09], throat, [24, 0, 0])), 34))
      around(5, (a) => k.at({ pos: [0, 1.08, -0.02], rot: [0, a, 0] }, () => k.plate([[-0.08, 0], [0.08, 0], [0.13, 0.2], [0, 0.42], [-0.13, 0.2]], 0.05, leaf, { rot: [118, 0, 0] })))
      k.tube([[0, 1.08, 0], [0.02, 1.3, -0.04], [0.12, 1.42, -0.08], [0.24, 1.38, -0.08]], 0.07, 0.05, leaf)
    })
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
    k.cone(root, [tip[0], tip[1], tip[2] - length * 0.55], radius, quill)
  }
}

// Hedgehog whose spines grew into flowering brambles
const brambloom: Creature = {
  id: 'brambloom', size: 0.92, head: { at: [0, 0.96, 1.02], r: 0.74 },
  build(k, p) {
    const step = p.strike * 0.16 - p.wind * 0.1
    const flare = p.wind * 0.12 + p.cast * 0.2 - p.strike * 0.1
    k.soft(0.14, () => {
      k.ball([0, 0.78, -0.18], [0.64, 0.58, 0.78], hide)
      k.ball([0, 0.98, 0.42], [0.47, 0.44, 0.42], hide)
    })
    k.soft(0.12, () => {
      k.ball([0, 0.52, 0.1], [0.46, 0.34, 0.66], cream)
      k.ball([0, 0.82, 0.66], [0.39, 0.34, 0.34], cream)
      k.limb([0, 0.78, 0.86], [0, 0.86, 1.4], 0.2, 0.07, cream)
    })
    k.ball([0, 0.92, 1.48], [0.1, 0.09, 0.08], nose)
    quills(k, [0, 0.78, -0.18], [0.6, 0.54, 0.72], 0.3, 0.13, [[4, 9, 62], [32, 8, 52], [60, 5, 70]])
    k.both((side) => {
      k.limb([0.3, 0.4, 0.38], [0.32, 0.1, 0.46 + step * side], 0.14, 0.11, paw)
      k.limb([0.36, 0.4, -0.55], [0.38, 0.1, -0.55 - step * side], 0.16, 0.12, paw)
      k.ball([0.32, 0.08, 0.54 + step * side], [0.13, 0.08, 0.18], paw)
      k.ball([0.38, 0.08, -0.46 - step * side], [0.14, 0.08, 0.18], paw)
      k.ball([0.42, 1.08, 0.52], [0.13, 0.15, 0.08], paw, [0, 40, -20])
      k.cone([0.14, 1.28, 0.62], [0.2, 1.52, 0.4], 0.11, quill)
      k.eye([0.24, 0.92, 0.92], [0.6, 0.08, 1], 0.115, { style: 'bold', iris: '#6a8f2e', tilt: side * 6 })
      const canes = [[0.3, 1.18, 0.12, 1, 0], [0.42, 1.0, -0.3, 1.05, 0.2], [0.24, 1.14, -0.66, 0.95, 0.4]] as const
      canes.forEach(([x, y, z, grow, delay], i) => {
        const sway = wave(p, 0.04, delay)
        const at = (dx: number, dy: number, dz: number): V3 => [x + (dx + sway * dy) * grow, y + (dy + flare * dy * 2) * grow, z + dz * grow]
        const points = [at(0, 0, 0), at(0.1, 0.42, -0.04), at(0.32, 0.66, -0.16), at(0.62, 0.62, -0.3), at(0.8, 0.36, -0.36)]
        k.tube(points, 0.1, 0.05, cane)
        for (const j of [1, 2] as const) k.cone(points[j]!, [points[j]![0] - 0.06, points[j]![1] + 0.2, points[j]![2] - 0.06], 0.055, quillTip)
        blossom(k, points[4]!, facing(40 + i * 45, 14), 0.25, petal, pollen)
        k.plate([[-0.02, 0], [0.14, 0.12], [0.1, 0.3], [0, 0.38], [-0.1, 0.24]], 0.04, leaf, { pos: points[2], rot: [-40, 70 + i * 40, 0] })
        if (i !== 1) k.ball([points[3]![0] - 0.08, points[3]![1] - 0.16, points[3]![2] + 0.06], 0.13, berry)
      })
    })
    blossom(k, [0.16, 1.4, 0.52], [-20, 40, 0], 0.17, petal, pollen)
    k.line([[0.03, 0.76, 1.34], [0.1, 0.71, 1.14], [0.18, 0.74, 0.98]], '#6e3d48', [0.8, 0, 1])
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

// Ancient hedgehog with a gated hedge for quills
const hedgerow: Creature = {
  id: 'hedgerow', size: 1, head: { at: [0, 0.94, 1.5], r: 0.8 },
  build(k, p) {
    const nod = wave(p, 0.03) - p.wind * 0.08 + p.strike * 0.08
    const grow = 1 + p.cast * 0.35 + p.strike * 0.2 - p.wind * 0.2
    k.soft(0.2, () => {
      k.ball([0, 0.62, -0.1], [0.86, 0.42, 1.1], oldFur)
      k.ball([0, 0.74 + nod, 1.0], [0.54, 0.46, 0.48], oldFace)
      k.limb([0, 0.66 + nod, 1.35], [0, 0.72 + nod, 2.02], 0.28, 0.1, oldFace)
    })
    k.ball([0, 0.8 + nod, 2.12], [0.14, 0.12, 0.11], nose)
    k.both((side) => {
      const reach = p.strike * 0.18 * side
      k.limb([0.56, 0.4, 0.62], [0.6, 0.14, 0.7 + reach], 0.24, 0.2, oldFur)
      k.limb([0.58, 0.4, -0.8], [0.62, 0.14, -0.78], 0.26, 0.22, oldFur)
      for (const x of [-0.13, 0, 0.13]) for (const z of [0.84 + reach, -0.6]) k.cone([0.6 + x, 0.09, z], [0.6 + x, 0.03, z + 0.18], 0.07, nose)
      k.eye([0.3, 0.9 + nod, 1.4], [0.6, 0.05, 1], [0.13, 0.14], { style: 'calm', iris: '#d99a2b' })
      k.tube([[0.12, 1.1 + nod, 1.5], [0.4, 1.12 + nod, 1.36], [0.62, 0.92 + nod + wave(p, 0.02), 1.3]], 0.08, 0.04, timber)
    })
    k.soft(0.12, () => {
      k.box([0, 1.32, -0.24], [0.98, 0.72, 1.18], 0.36, hedge)
      k.ball([0, 1.3, 0.92], [0.62, 0.4, 0.34], hedge)
    })
    for (const [z, x, h] of [[0.6, 0.42, 0.5], [0.05, 0.5, 0.62], [-0.5, 0.5, 0.58], [-1.0, 0.4, 0.46]] as const) {
      k.both(() => k.cone([x, 1.94, z], [x * 1.45, 1.94 + h * grow, z - 0.16], 0.25, topiary))
    }
    k.both(() => {
      for (const [y, z] of [[1.62, 0.62], [1.62, -1.05]] as const) k.cone([0.9, y, z], [0.9 + 0.36 * grow, y + 0.22, z - 0.1], 0.2, topiary)
      k.at({ pos: [0.99, 0.82, -0.25], rot: [0, 90, 0] }, () => {
        k.plate([[-0.34, 0], [0.34, 0], [0.34, 0.6], [0.2, 0.84], [0, 0.94], [-0.2, 0.84], [-0.34, 0.6]], 0.05, lamplight)
        k.tube([[-0.4, 0, 0.04], [-0.4, 0.62, 0.04], [-0.24, 0.92, 0.04], [0, 1.04, 0.04], [0.24, 0.92, 0.04], [0.4, 0.62, 0.04], [0.4, 0, 0.04]], 0.07, 0.07, leafDark)
        for (const x of [-0.26, -0.09, 0.09, 0.26]) k.box([x, 0.26, 0.08], [0.05, 0.27, 0.03], 0.02, timber)
        k.box([0, 0.36, 0.11], [0.32, 0.04, 0.03], 0.02, timber)
      })
      for (const [y, z, r] of [[1.2, 0.5, 0.2], [1.86, 0.3, 0.17], [1.8, -0.75, 0.2], [1.1, -1.0, 0.18]] as const) blossom(k, [1.04, y, z], [-14, 66, 0], r, rose, roseHeart, 6)
    })
    for (const [x, y, z, r] of [[0.42, 1.55, 1.02, 0.2], [-0.45, 1.75, 0.92, 0.18], [0.35, 1.6, -1.42, 0.22], [-0.4, 1.2, -1.42, 0.18]] as const) {
      blossom(k, [x, y, z + Math.sign(z) * 0.1], [-14, z > 0 ? x * 50 : 180 - x * 50, 0], r, rose, roseHeart, 6)
    }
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

function warts(k: Rig, center: V3, reach: V3, spots: readonly (readonly [heading: number, height: number, size: number])[]) {
  for (const [heading, height, size] of spots) k.ball(outward(heading, height, reach, center), [size, size, size * 0.45], wart, facing(heading, height))
}

const SPARROW_WING: V2[] = [[-0.12, 0.04], [0.02, 0.1], [0.34, 0.04], [0.74, -0.2], [0.54, -0.24], [0.5, -0.36], [0.34, -0.33], [0.24, -0.42], [0, -0.3]]

// Pugnacious sparrow under a red mushroom cap
const sporrow: Creature = {
  id: 'sporrow', size: 0.78, head: { at: [0, 1.1, 0.15], r: 0.86 },
  build(k, p) {
    const bob = wave(p, 0.025)
    const open = p.strike * 62 + p.cast * 40 + p.wind * 12 + wave(p, 4)
    k.soft(0.12, () => {
      k.ball([0, 0.62, -0.04], [0.43, 0.4, 0.48], brown)
      k.ball([0, 0.58, 0.12], [0.38, 0.34, 0.38], down)
      k.ball([0, 0.96 + bob, 0.16], [0.37, 0.32, 0.35], brown)
    })
    k.both(() => {
      k.ball([0.2, 0.88 + bob, 0.33], [0.18, 0.15, 0.16], down)
      k.at({ pos: [0.38, 0.8, 0.12], rot: [0, -open * 0.5, open] }, () => k.plate(SPARROW_WING, 0.03, feather, { rot: [0, 78, 0], round: 0.03 }))
      k.tube([[0.16, 0.3, 0.05], [0.17, 0.05, 0.08]], 0.05, 0.04, bill)
      for (const x of [-0.1, 0, 0.1]) k.limb([0.17, 0.04, 0.08], [0.17 + x, 0.03, 0.26 - Math.abs(x) * 0.4], 0.04, 0.03, bill)
      k.eye([0.19, 1.0 + bob, 0.46], [0.45, 0.05, 1], 0.115, { style: 'angry', iris: '#c8501f' })
    })
    k.ball([0, 0.76 + bob, 0.44], [0.16, 0.12, 0.1], darkFeather)
    k.cone([0, 0.92 + bob, 0.46], [0, 0.88 + bob, 0.76], 0.12, bill)
    for (const x of [-1, 0, 1]) k.plate([[-0.07, 0], [0.07, 0], [0.11, 0.62], [0, 0.68], [-0.11, 0.62]], 0.05, x ? darkFeather : brown, { pos: [x * 0.08, 0.56, -0.38], rot: [-62 + wave(p, 6) - p.strike * 20, 0, x * -14] })
    k.at({ pos: [0, 1.24 + bob * 1.5 - p.wind * 0.06, 0.08], rot: [-10 + p.strike * 16, 0, wave(p, 2.5, 0.2) + p.hurt * 10], scale: [1, 1 + p.cast * 0.14, 1] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.04, 0], [0.84, 0.24, 0.8], cap)
        k.ball([0, 0.16, -0.02], [0.6, 0.4, 0.58], cap)
      })
      warts(k, [0, 0.1, 0], [0.72, 0.44, 0.7], [[20, 34, 0.17], [78, 30, 0.13], [130, 40, 0.17], [205, 32, 0.15], [262, 36, 0.14], [318, 24, 0.13], [60, 78, 0.14]])
    })
    if (p.cast) for (const [x, y, z] of [[0.7, 1.75, 0.3], [-0.55, 1.9, 0.3], [0.2, 2.0, -0.2], [0.9, 1.35, -0.2], [-0.85, 1.45, 0.1]] as const) k.ball([x, y, z], 0.07, spore)
  },
}

const parasol = paint('#a92e56', { gloss: 0.15 }, (u) => (u[1] < -0.2 ? gilled : null))
const plume = paint('#efe3d2')
const wine = paint('#7c2f5c')
const wingGill = paint('#efe3d2', {}, ([x, y]) => (x < 0.16 || y > -0.05 ? wine : Math.sin((y + x * 0.35) * 42) > 0.25 ? wine : null))
const shank = paint('#5b3a5e')
const longBill = paint('#e7b04a', {}, ([, y]) => (y > 0.7 ? shank : null))

const STORK_WING: V2[] = [[-0.12, 0.05], [0.3, 0.08], [0.86, -0.34], [1.02, -0.72], [0.78, -0.66], [0.72, -0.82], [0.54, -0.66], [0.42, -0.74], [0.24, -0.52], [0, -0.38]]

// Thin wandering stork under a toadstool hat
const toadstork: Creature = {
  id: 'toadstork', size: 0.95, head: { at: [0, 2.44, 0.6], r: 0.74 },
  build(k, p) {
    const sway = wave(p, 0.03)
    const open = p.strike * 58 + p.cast * 46 + wave(p, 3)
    const head: V3 = [sway, 2.6 - p.strike * 0.5 + p.wind * 0.05, 0.44 + p.strike * 0.4 - p.wind * 0.12]
    k.at({ pos: [0, -0.26, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 1.6, -0.12], [0.31, 0.31, 0.52], plume, [-14, 0, 0])
        k.tube([[0, 1.72, 0.28], [0, 1.92, 0.5], [sway * 0.5, 2.22 - p.strike * 0.25, 0.42 + p.strike * 0.25], head], 0.17, 0.12, plume)
        k.ball(head, [0.26, 0.25, 0.28], plume)
      })
      around(9, (h) => k.at({ pos: [0, 1.86, 0.42], rot: [24, 0, 0] }, () => k.ball(outward(h, -8, [0.24, 0.2, 0.24], [0, 0, 0]), [0.12, 0.06, 0.12], gill)))
    })
    const tuck = p.strike
    k.tube([[-0.14, 1.12, -0.1], [-0.15, 0.62, -0.18], [-0.15, 0.06, -0.06]], 0.065, 0.045, shank)
    k.tube([[0.15, 1.12, -0.05], [0.18, 0.84 - tuck * 0.2, 0.34 - tuck * 0.2], [0.18, 0.56 - tuck * 0.46, -0.02 + tuck * 0.3]], 0.065, 0.045, shank)
    const feet: [number, number, number][] = [[-0.15, 0.05, -0.06], [0.18, 0.54 - tuck * 0.49, -0.02 + tuck * 0.3]]
    feet.forEach(([x, y, z], i) => {
      const droop = i && !tuck ? 0.16 : 0
      for (const [dx, dz] of [[-0.16, 0.2], [0, 0.27], [0.16, 0.2], [0, -0.16]] as const) k.limb([x, y, z], [x + dx * (droop ? 0.4 : 1), y - 0.02 - droop, z + dz * (droop ? 0.4 : 1)], 0.045, 0.03, shank)
    })
    k.both(() => k.at({ pos: [0.27, 1.56, 0.12], rot: [0, -open * 0.45, 8 + open] }, () => k.plate(STORK_WING, 0.05, wingGill, { rot: [0, 82, 0], round: 0.03 })))
    k.at({ pos: [head[0], head[1] - 0.26, head[2]] }, () => {
      k.limb([0, -0.05, 0.18], [0, -0.32, 1.06], 0.12, 0.04, longBill)
      k.both(() => k.eye([0.17, 0.02, 0.2], [0.8, 0.02, 1], [0.12, 0.12], { style: 'sly', iris: '#e8b02c', white: '#fff1c0' }))
      k.at({ pos: [0, 0.29, -0.06], rot: [-15 + p.strike * 18, 0, wave(p, 2, 0.25) + p.hurt * 10 - 4] }, () => {
        k.soft(0.16, () => {
          k.ball([0, 0, 0], [0.9, 0.16, 0.88], parasol)
          k.ball([0, 0.12, -0.02], [0.52, 0.26 + p.cast * 0.06, 0.5], parasol)
          k.limb([0, 0.28, -0.02], [0.02, 0.52, -0.08], 0.15, 0.07, parasol)
        })
        warts(k, [0, 0.09, 0], [0.72, 0.3, 0.7], [[20, 32, 0.14], [72, 22, 0.11], [128, 34, 0.14], [190, 24, 0.12], [250, 34, 0.14], [312, 22, 0.11]])
      })
    })
    if (p.cast) for (const [x, y, z] of [[0.8, 2.15, 0.3], [-0.7, 2.2, 0.7], [0.5, 1.9, 0.8], [-0.8, 2, 0]] as const) k.ball([x, y, z], 0.07, spore)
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

// Ancient walking mangrove that carries a lantern
const mangrave: Creature = {
  id: 'mangrave', size: 1, head: { at: [0, 1.95, 0.4], r: 0.76 },
  build(k, p) {
    const sway = wave(p, 0.05)
    const slam = p.strike
    k.box([0.3, 0.34, 0.16], [0.25, 0.4, 0.08], 0.08, headstone, [-10, 24, 7])
    const stilts = [[20, 1.0, 1.2], [68, 1.28, 1.36], [112, 1.05, 1.1], [158, 1.2, 1.3], [205, 1.05, 1.15], [250, 1.25, 1.34], [296, 1.08, 1.1], [336, 1.2, 1.26]] as const
    k.soft(0.12, () => {
      k.tube([[0, 1.3, 0], [0, 1.8, 0.04], [sway * 0.3, 2.3, -0.02], [0.05 + sway * 0.5, 2.7, -0.1]], 0.42, 0.24, bark)
      k.ball([0, 1.86, 0.1], [0.56, 0.62, 0.46], bark)
      stilts.forEach(([h, far, high], i) => {
        const at = (r: number, y: number): V3 => outward(h, 0, [r * far, 0, r * far], [0, y, 0])
        const step = i % 2 ? slam * 0.1 : 0
        k.tube([at(0.26, 1.42), at(0.56, high + 0.06 + step), at(0.82, high - 0.16 + step), at(0.96, high * 0.6), at(1.0, 0.44)], 0.17, 0.075, bark)
      })
    })
    stilts.forEach(([h, far], i) => {
      const at = (r: number, y: number): V3 => outward(h, 0, [r * far, 0, r * far], [0, y, 0])
      k.limb(at(1.0, 0.48), at(1.06, 0.02), 0.085, 0.055, tideRoot)
      if (i % 2) k.tube([at(0.8, 1.06), at(0.62, 0.6), at(0.58, 0.02)], 0.06, 0.04, tideRoot)
    })
    k.ball([0, 1.78, 0.4], [0.4, 0.56, 0.2], hollow)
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
      k.eye([0.185, 1.9, 0.6], [0.2, 0, 1], [0.12, 0.1], { style: 'glow', iris: '#ff9d2e', white: '#fff3b8' })
      k.plate([[-0.1, 0], [0.14, 0], [0.12, -0.24], [0.02, -0.4], [-0.06, -0.2]], 0.06, moss, { pos: [0.4, 2.08, 0.55], rot: [0, 28, wave(p, 4)] })
    })
    const hand: V3 = [1.72 - slam * 0.85, 1.86 + p.wind * 0.5 - slam * 0.5 + sway, 0.62 + slam * 0.6]
    k.soft(0.08, () => {
      k.tube([[0.4, 2.1, 0], [0.92 - slam * 0.1, 1.94 + p.wind * 0.3, 0.2 + slam * 0.2], [1.4 - slam * 0.5, 2.14 + p.wind * 0.4 - slam * 0.3, 0.42 + slam * 0.4], hand], 0.17, 0.11, bark)
      for (const [dx, dy, dz] of [[-0.2, -0.34, 0.16], [0.0, -0.42, 0.24], [0.18, -0.34, 0.14], [0.26, -0.1, -0.02]] as const) {
        const knuckle: V3 = [hand[0] + dx, hand[1] + dy * 0.4, hand[2] + dz]
        k.limb(hand, knuckle, 0.085, 0.06, bark)
        k.cone(knuckle, [knuckle[0] + dx * 0.15, knuckle[1] + dy * 0.7 + p.cast * 0.3, knuckle[2]], 0.06, bark)
      }
    })
    const lift = p.cast * 0.2
    k.tube([[-0.34, 2.15, 0.02], [-0.7, 2.42, 0.36], [-0.96, 2.5 + lift, 0.74], [-1.04, 2.34 + lift, 0.9]], 0.15, 0.05, bark)
    k.at({ pos: [-1.04, 2.34 + lift, 0.88], rot: [wave(p, 7) + slam * 30 - p.wind * 16, 0, wave(p, 9, 0.2) - p.hurt * 24], scale: 1.12 }, () => {
      k.limb([0, 0, 0], [0, -0.2, 0], 0.025, 0.025, iron)
      k.cone([0, -0.3, 0], [0, -0.1, 0], 0.21, iron)
      k.ball([0, -0.52, 0], [0.19 + p.cast * 0.07, 0.23 + p.cast * 0.05, 0.19 + p.cast * 0.07], flame)
      around(4, (h) => k.limb(outward(h, 0, [0.2, 0, 0.2], [0, -0.34, 0]), outward(h, 0, [0.2, 0, 0.2], [0, -0.72, 0]), 0.03, 0.03, iron), 45)
      k.ring([0, -0.75, 0], 0.17, 0.055, iron)
    })
    const pads = [
      [[-0.12, 3.22, -0.16], 0.86, 0.1], [[1.02, 2.86, 0.0], 0.66, 0.2], [[-0.98, 2.92, -0.42], 0.56, 0.35], [[0.42, 2.72, 0.66], 0.44, 0.15], [[0.2, 2.74, -0.92], 0.54, 0.3],
    ] as const
    for (const [[x, y, z], r, delay] of pads) {
      const drift = wave(p, 0.045, delay) + p.hurt * 0.08
      k.tube([[0.03, 2.4, -0.05], [x * 0.55, y - 0.34, z * 0.55], [x + drift, y - 0.06, z]], 0.13, 0.08, bark)
      k.at({ pos: [x + drift, y + p.cast * 0.06, z], rot: [0, delay * 300, wave(p, 2.5, delay)], scale: r }, () => {
        k.soft(0.14, () => {
          k.ball([0, 0, 0], [1, 0.3, 0.84], crown)
          k.ball([-0.22, 0.2, 0.05], [0.62, 0.3, 0.55], crown)
          k.ball([0.42, 0.12, -0.12], [0.44, 0.24, 0.42], crown)
        })
        for (const [px, pz, drop] of [[0.78, 0.2, 0.62], [-0.7, 0.36, 0.5], [0.1, 0.66, 0.42], [-0.2, -0.64, 0.6]] as const) {
          k.tube([[px, -0.12, pz], [px + drift, -0.12 - drop * 0.55, pz], [px + drift * 3, -0.12 - drop, pz]], 0.075, 0.035, moss)
        }
      })
    }
  },
}

export const BLOOM: Creature[] = [thimbloom, brambloom, hedgerow, sporrow, toadstork, mangrave]
