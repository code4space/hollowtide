import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, type Material, type Rig } from '../../kit/rig.ts'
import { prop, steps, type Prop } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const row = (count: number) => Array.from({ length: count }, (_, i) => i / (count - 1))
const circle = (radius: number, count = 28): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])

const brass = paint('#e0a63c', { gloss: 0.4 })
const gold = paint('#ffcf5a', { gloss: 0.45 })
const wood = paint('#7a4a2c', { grain: 0.3 })
const iron = paint('#3d4258', { gloss: 0.4 })
const night = paint('#1b1433')
const cream = paint('#f6e7c6')
const light = paint('#fff0b0', { glow: true })

// Hollow and open, ring upon ring
const bell = (k: Rig, tall: number, radius: (up: number) => number, wall: number, skin: Material) =>
  k.soft(0.04, () => row(16).forEach((up) => k.ring([0, up * tall, 0], radius(up), wall, skin)))

const snuffer = prop({
  id: 'snuffer', tall: 126, view: [-16, -20, 0],
  build(k) {
    bell(k, 1.7, (up) => 0.22 + (1 - up) ** 0.72 * 0.98, 0.09, brass)
    k.ball([0, 0.16, 0], [1.08, 0.05, 1.08], night)
    k.ring([0, -0.02, 0], 1.23, 0.1, gold)
    k.ring([0, 0.72, 0], 0.94, 0.06, gold)
    k.ball([0, 1.86, 0], 0.24, gold)
    k.tube([[0, 1.9, 0], [0.16, 2.3, 0], [0.12, 2.8, 0], [-0.06, 3.3, 0], [0, 3.8, 0]], 0.11, 0.08, brass)
    k.ring([0, 4.12, 0], 0.32, 0.08, gold, [90, 0, 0])
  },
})

const wax = paint('#f3e2c0', { gloss: 0.2 }, ([x, y, z]) => (Math.sin(y * 34 + Math.atan2(z, x)) > 0.5 ? paint('#ff8a3a', { gloss: 0.2 }) : null))
// Lies on its side, the scene burns it down
const candle = prop({
  id: 'candle', tall: 30, view: [8, 0, 0],
  build(k) {
    k.limb([-3.3, 0, 0], [3.3, 0, 0], 0.46, 0.46, wax)
    for (const [x, long] of [[-2.7, 0.5], [-1.5, 0.34], [-0.2, 0.56], [1.1, 0.38], [2.4, 0.52]] as const) k.limb([x, -0.2, 0.3], [x, -0.2 - long, 0.3], 0.12, 0.14, cream)
    k.both(() => k.limb([3.7, 0, 0], [4.02, 0.08, 0], 0.07, 0.06, night))
  },
})

const paper = paint('#ffd98a', { glow: true }, ([, y]) => (Math.abs(((y + 4) % 0.36) - 0.18) < 0.05 ? paint('#e89a3a', { glow: true }) : null))
const lanternBoat = prop({
  id: 'lanternBoat', tall: 50, view: [14, -22, 0],
  build(k) {
    const hull = (width: number, y: number, deep: number): V2[] => smooth([[-1.5 * width, y + 0.5], [-1.1 * width, y - deep], [1.1 * width, y - deep], [1.5 * width, y + 0.5]])
    k.plate(hull(1, 0, 0.3), 0.9, wood)
    k.plate(hull(0.86, 0.12, 0.2), 0.66, night)
    k.both(() => k.limb([1.46, 0.46, 0], [1.74, 0.94, 0], 0.13, 0.07, brass))
    k.limb([0, 0, 0], [0, 0.8, 0], 0.1, 0.1, wood)
    k.ball([0, 1.5, 0], [0.72, 0.8, 0.72], paper)
    k.ring([0, 0.78, 0], 0.36, 0.08, night)
    k.ring([0, 2.22, 0], 0.34, 0.08, night)
    k.ring([0, 2.48, 0], 0.15, 0.05, brass, [90, 0, 0])
  },
})

const flesh = paint('#4a2a63', { gloss: 0.25 }, ([x, y]) => (Math.sin(x * 9) * Math.cos(y * 11) > 0.72 ? paint('#6d3f86') : null))
const gum = paint('#c2577f', { gloss: 0.5 })
const tooth = paint('#fff3d4', { gloss: 0.35 })
const TEETH = [1.02, 0.7, 1.24, 0.62, 0.92, 1.3, 0.66, 1.12, 0.78]
// Half a mouth, its teeth downwards or upwards
function maw(k: Rig, way: 1 | -1, lip: Material) {
  const bow = (x: number) => way * (0.1 * x * x)
  k.soft(0.3, () => row(13).forEach((share) => {
    const x = share * 6 - 3
    k.ball([x, way * 0.95 - bow(x) * 0.9, 0], [0.7, 0.86 - Math.abs(x) * 0.08, 0.8], lip)
  }))
  k.soft(0.1, () => row(17).forEach((share) => {
    const x = share * 5.7 - 2.85
    k.ball([x, way * 0.3 - bow(x), 0.42], [0.24, 0.17, 0.24], gum)
  }))
  TEETH.forEach((long, i) => {
    const x = (i - 4) * 0.66
    k.cone([x, way * 0.28 - bow(x), 0.56], [x + way * 0.05, way * 0.28 - bow(x) - way * long, 0.72], 0.25, tooth)
  })
}
const upperJaw = prop({
  id: 'upperJaw', tall: 104, view: [4, 0, 0],
  build(k) {
    maw(k, 1, flesh)
    // It has been watching all the time
    k.both(() => k.ball([1.3, 1.62, 0.6], [0.34, 0.2, 0.2], paint('#ffd84a', { glow: true }), [0, 0, 16]))
    k.both(() => k.ball([1.24, 1.6, 0.8], [0.07, 0.17, 0.07], night))
  },
})
const lowerJaw = prop({ id: 'lowerJaw', tall: 92, view: [-4, 0, 0], build: (k) => maw(k, -1, paint('#c98a7d', { gloss: 0.2 })) })

const stageLight = prop({
  id: 'stageLight', tall: 38, view: [-26, -22, 0], frames: steps(2),
  build(k, t) {
    k.ring([0, 2.02, 0], 0.16, 0.05, brass, [90, 0, 0])
    k.both(() => k.tube([[0, 1.86, 0], [0.76, 1.6, 0], [0.8, 0.9, 0]], 0.07, 0.07, brass))
    bell(k, 1.2, (up) => 0.66 - up * 0.2, 0.08, iron)
    k.ball([0, 1.2, 0], [0.46, 0.34, 0.46], iron)
    k.ball([0, 0.08, 0], [0.56, 0.16, 0.56], t ? light : paint('#6a6684'))
    k.both(() => k.box([0.78, -0.2, 0], [0.05, 0.32, 0.5], 0.03, iron, [0, 0, 28]))
  },
})

const blush = [paint('#e0335a', { gloss: 0.2 }), paint('#ff6f91', { gloss: 0.2 }), paint('#b81f44', { gloss: 0.2 })] as const
const leafy = paint('#4f9b46')
function bloom(k: Rig, pos: V3, size: number) {
  k.at({ pos, scale: size }, () => {
    k.ball([0, 0, 0], [0.3, 0.34, 0.3], blush[2])
    around(5).forEach((angle, i) => k.ball([Math.cos(angle) * 0.24, -0.04, Math.sin(angle) * 0.24], [0.24, 0.3, 0.12], blush[i % 2]!, [0, 90 - (angle * 180) / Math.PI, 0]))
  })
}
const rose = prop({
  id: 'thrownRose', tall: 26, view: [22, -20, 0],
  build(k) {
    bloom(k, [0, 1.3, 0], 1.25)
    k.limb([0, 1, 0], [0.06, -0.5, 0], 0.08, 0.07, leafy)
    k.plate(smooth([[0, 0], [0.34, 0.22], [0.72, 0.1], [0.3, -0.12]]), 0.08, leafy, { pos: [0.04, 0.16, 0] })
    k.plate(smooth([[0, 0], [-0.3, 0.24], [-0.6, 0.16], [-0.26, -0.1]]), 0.08, leafy, { pos: [0, 0.36, 0] })
  },
})
const bouquet = prop({
  id: 'bouquet', tall: 40, view: [20, -18, 0],
  build(k) {
    k.limb([0, -0.6, 0], [0, 0.62, 0], 0.16, 0.62, paint('#fff3e0', { grain: 0.1 }))
    k.ring([0, -0.34, 0], 0.24, 0.09, paint('#7c6ce0', { gloss: 0.3 }))
    k.both(() => k.plate(smooth([[0, 0], [0.5, 0.24], [0.44, -0.2]]), 0.08, paint('#7c6ce0', { gloss: 0.3 }), { pos: [0.08, -0.36, 0.24] }))
    around(7).forEach((angle) => k.plate(smooth([[-0.2, 0], [0, 0.54], [0.2, 0]]), 0.06, leafy, { pos: [Math.cos(angle) * 0.62, 0.7, Math.sin(angle) * 0.5], rot: [0, 0, -Math.cos(angle) * 44] }))
    around(6).forEach((angle) => bloom(k, [Math.cos(angle) * 0.5, 0.94, Math.sin(angle) * 0.42], 0.86))
    bloom(k, [0, 1.16, 0], 0.98)
  },
})

const glass = paint('#a9cdf2', { gloss: 0.6 }, ([x, y]) => {
  const across = x + y * 0.55
  return across > 0.34 && across < 0.56 ? paint('#ffffff') : across > 0.66 && across < 0.72 ? paint('#ffffff') : y < -0.7 ? paint('#7ea6dc') : null
})
const amethyst = paint('#8a4fd0', { gloss: 0.6 })
// From its edge to its face
const mirror = prop({
  id: 'mirror', tall: 96, view: [4, 0, 0], frames: [84, 60, 38, 18, 0].map((side) => ({ turn: [0, side, 0] as V3 })),
  build(k) {
    const oval = (wide: number, tall: number): V2[] => around(32).map((angle) => [Math.cos(angle) * wide, Math.sin(angle) * tall])
    k.plate(oval(0.94, 1.4), 0.16, brass)
    k.plate(oval(0.8, 1.25), 0.24, glass)
    around(14).forEach((angle) => k.ball([Math.cos(angle) * 0.88, Math.sin(angle) * 1.33, 0.1], 0.075, gold))
    for (const [x, lean, long] of [[0, 0, 0.62], [0.24, -24, 0.44], [-0.24, 24, 0.44], [0.46, -42, 0.3], [-0.46, 42, 0.3]] as const) k.at({ pos: [x, 1.36 - Math.abs(x) * 0.28, 0.04], rot: [0, 0, lean] }, () => k.cone([0, 0, 0], [0, long, 0], 0.15, amethyst))
    k.box([0, -1.52, 0], [0.16, 0.16, 0.1], 0.05, brass)
    k.box([0, -1.7, 0], [0.72, 0.08, 0.3], 0.06, brass)
  },
})

const sunFace = paint('#ffd24a', { glow: true }, ([x, y]) => (Math.hypot(Math.abs(x) - 0.5, y + 0.12) < 0.17 ? paint('#ff9f45', { glow: true }) : null))
const sun = prop({
  id: 'sun', tall: 118, view: [0, 0, 0], frames: steps(3),
  build(k, t) {
    const beam: V2[] = [[-0.2, 0], [0, 0.72], [0.2, 0]]
    const tongue = smooth([[-0.17, 0], [-0.02, 0.24], [-0.16, 0.46], [0.08, 0.74], [0.07, 0.42], [0.17, 0.2], [0.16, 0]])
    around(16, (t * TAU) / 12).forEach((angle, i) => k.at({ pos: [Math.cos(angle) * 0.98, Math.sin(angle) * 0.98, -0.2], rot: [0, 0, (angle * 180) / Math.PI - 90] }, () => k.plate(i % 2 ? tongue : beam, 0.1, paint(i % 2 ? '#ff9f45' : '#ffe98c', { glow: true }))))
    k.plate(circle(1.04), 0.12, paint('#ff9f45', { glow: true }))
    k.ball([0, 0, 0], [0.95, 0.95, 0.5], sunFace)
    k.both(() => k.line([[0.16, 0.18, 0.5], [0.3, 0.1, 0.5], [0.46, 0.2, 0.5]], '#8a3d12', [0, 0, 1], 2))
    k.line([[-0.26, -0.26, 0.5], [-0.1, -0.37, 0.5], [0.1, -0.37, 0.5], [0.26, -0.26, 0.5]], '#8a3d12', [0, 0, 1], 2)
    k.line([[0, 0.1, 0.5], [0.05, -0.12, 0.5], [-0.03, -0.14, 0.5]], '#c96a1c', [0, 0, 1], 1)
  },
})

const violet = paint('#5b3fae', { gloss: 0.4 })
// Its hands are drawn by the scene
const clock = prop({
  id: 'clock', tall: 112, view: [0, 0, 0],
  build(k) {
    k.plate(circle(1.3), 0.3, violet)
    k.ring([0, 0, 0.16], 1.2, 0.08, gold, [90, 0, 0])
    k.plate(circle(1.12), 0.4, cream)
    around(12).forEach((angle, i) => {
      const [x, y] = [Math.cos(angle) * 0.94, Math.sin(angle) * 0.94]
      const size = i % 3 ? 0.05 : 0.09
      // Hours in cross stitch
      k.line([[x - size, y - size, 0.24], [x + size, y + size, 0.24]], i % 3 ? '#8a78c8' : '#c4324a', [0, 0, 1], 2)
      k.line([[x + size, y - size, 0.24], [x - size, y + size, 0.24]], i % 3 ? '#8a78c8' : '#c4324a', [0, 0, 1], 2)
    })
    // Hangs from a spool
    k.limb([-0.26, 1.62, 0], [0.26, 1.62, 0], 0.2, 0.2, paint('#ffd84a', { grain: 0.2 }))
    k.both(() => k.limb([0.34, 1.62, 0], [0.42, 1.62, 0], 0.27, 0.27, wood))
    k.both(() => k.ball([0.86, -1.2, 0], [0.2, 0.2, 0.2], gold))
  },
})

const coral = paint('#f2664f', { gloss: 0.2 })
const drumhead = paint('#fff3dc', {}, ([x, y]) => {
  const petal = Math.hypot(x, y) < 0.34 + 0.24 * Math.abs(Math.cos(Math.atan2(y, x) * 2.5))
  return Math.hypot(x, y) < 0.17 ? paint('#ffcf5a') : petal ? coral : null
})
const struckHead = paint('#ffffff', { glow: true }, ([x, y]) => (Math.abs(Math.hypot(x, y) - 0.62) < 0.09 ? paint('#ffcf5a', { glow: true }) : drumhead.mark!([x * 0.8, y * 0.8, 0])))
const drum = prop({
  id: 'drum', tall: 78, view: [6, -26, 0], frames: [{ t: 0 }, { t: 1 }],
  build(k, t) {
    k.plate(circle(1.2), 1.1, paint('#3f6fd0', { gloss: 0.3 }))
    for (const z of [0.5, -0.5]) k.ring([0, 0, z], 1.2, 0.12, gold, [90, 0, 0])
    k.plate(circle(1.08 - t * 0.03), 0.1, t ? struckHead : drumhead, { pos: [0, 0, 0.58] })
    around(9).forEach((angle, i) => k.limb([Math.cos(angle) * 1.24, Math.sin(angle) * 1.24, 0.46], [Math.cos(angle + 0.34) * 1.24, Math.sin(angle + 0.34) * 1.24, -0.46], 0.04, 0.04, i % 2 ? gold : cream))
    k.both(() => k.limb([0.7, -1.02, 0], [1, -1.46, 0.1], 0.09, 0.07, brass))
  },
})
const mallet = prop({
  id: 'mallet', tall: 40, view: [0, 0, 0],
  build(k) {
    k.limb([0, -1.1, 0], [0, 0.8, 0], 0.07, 0.09, wood)
    k.ball([0, 1, 0], [0.36, 0.32, 0.36], cream)
    k.ring([0, 0.74, 0], 0.14, 0.06, coral)
  },
})
const baton = prop({
  id: 'baton', tall: 60, view: [0, 0, 0],
  build(k) {
    k.limb([0, -1.6, 0], [0, 1.2, 0], 0.08, 0.08, paint('#fff3dc', {}, ([, y]) => (Math.sin(y * 9) > 0.4 ? coral : null)))
    k.ball([0, 1.5, 0], [0.36, 0.42, 0.36], gold)
    k.ball([0, 1.98, 0], 0.13, coral)
    k.ball([0, -1.7, 0], 0.16, gold)
  },
})
const CLOTH = [paint('#f2664f', { grain: 0.1 }), paint('#3f6fd0', { grain: 0.1 })] as const
// Rolled up, then all the way down
const banner = prop({
  id: 'banner', tall: 116, view: [0, -10, 0], frames: steps(5),
  build(k, t) {
    const long = 0.2 + t * 3.2
    k.both(() => k.limb([0, 0, 0], [0.86, 0, 0], 0.09, 0.09, brass))
    k.both(() => k.ball([0.92, 0, 0], 0.17, gold))
    const tail = Math.min(0.5, long * 0.4)
    k.plate([[-0.72, 0], [0.72, 0], [0.72, -long], [0, -long + tail], [-0.72, -long]], 0.1, gold)
    k.plate([[-0.6, 0], [0.6, 0], [0.6, -long + 0.2], [0, -long + tail + 0.14], [-0.6, -long + 0.2]], 0.18, CLOTH[0])
    if (t > 0.4) {
      around(5, 0.31).forEach((angle) => k.ball([Math.cos(angle) * 0.26, -0.95 + Math.sin(angle) * 0.26, 0.1], [0.17, 0.17, 0.06], cream))
      k.ball([0, -0.95, 0.12], [0.16, 0.16, 0.08], gold)
    }
    if (t > 0.7) for (const y of [-1.65, -1.95]) k.plate([[-0.6, y], [0, y - 0.24], [0.6, y], [0.6, y - 0.14], [0, y - 0.38], [-0.6, y - 0.14]], 0.2, CLOTH[1])
    if (t < 1) k.limb([-0.72, -long, 0.1], [0.72, -long, 0.1], 0.2 - t * 0.08, 0.2 - t * 0.08, CLOTH[1])
  },
})

// Dark, then lit with its wings up and down
const glowbee = prop({
  id: 'glowbee', tall: 20, view: [8, -28, 0], frames: [{ t: 0 }, { t: 1 }, { t: 2 }],
  build(k, t) {
    k.ball([0, 0, 0], [0.62, 0.66, 0.62], t ? paint('#ffe98c', { glow: true }) : paint('#5a5878', { gloss: 0.5 }))
    k.limb([0, 0.62, 0], [0, 0.86, 0], 0.28, 0.24, t ? brass : iron)
    k.ball([0, 1.2, 0.06], [0.42, 0.38, 0.4], paint('#4a3148'))
    k.both(() => k.plate(smooth([[0, 0], [0.4, 0.42], [1.02, 0.5], [0.92, 0.06], [0.3, -0.1]]), 0.06, paint(t ? '#dff3ff' : '#6d7a98'), { pos: [0.16, 1.02, -0.2], rot: [0, 0, t === 2 ? -44 : 14] }))
  },
})

const stripes = paint('#e8434f', { gloss: 0.3 }, ([, y]) => (Math.sin(y * 6.4) > 0.3 ? cream : null))
const rocket = prop({
  id: 'rocket', tall: 58, view: [0, -20, 0],
  build(k) {
    k.limb([0.3, -2.3, -0.2], [0.3, 0.6, -0.2], 0.07, 0.07, wood)
    k.limb([0, -0.5, 0], [0, 0.66, 0], 0.42, 0.42, stripes)
    k.ring([0, -0.62, 0], 0.4, 0.09, gold)
    k.ring([0, 0.84, 0], 0.42, 0.09, gold)
    k.cone([0, 0.92, 0], [0, 1.94, 0], 0.5, paint('#2f9f96', { gloss: 0.4 }))
    k.ball([0, 1.94, 0], 0.12, gold)
    k.limb([0, -0.9, 0], [-0.12, -1.3, 0.1], 0.06, 0.05, night)
  },
})

// Dark, light and spark
export const NIGHT: Prop[] = [snuffer, candle, lanternBoat, upperJaw, lowerJaw, stageLight, rose, bouquet, mirror, sun, clock, drum, mallet, baton, banner, glowbee, rocket]
