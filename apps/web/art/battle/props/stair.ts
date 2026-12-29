import type { V2, V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { prop, steps, type Prop } from './kit.ts'

// For those from below the stair: a word of ice, still water, a bell of brass, a bed

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const circle = (radius: number, count = 28): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])
const bend = (at: V2, radius: V2, from: number, to: number, count = 9): V3[] =>
  Array.from({ length: count }, (_, i) => { const a = (from + ((to - from) * i) / (count - 1)) * TAU; return [at[0] + Math.cos(a) * radius[0], at[1] + Math.sin(a) * radius[1], 0] })
// Flat at both ends, which a limb is not
const drum = (k: Rig, y: number, radius: number, tall: number, material: Material) => k.plate(circle(radius), tall, material, { pos: [0, y, 0], rot: [90, 0, 0] })

const ink = paint('#1b1433')
const brass = paint('#e8b04a', { gloss: 0.5 })
const copper = paint('#c97a3e', { gloss: 0.4 })

const ice = paint('#a6ddf2', { gloss: 0.7, light: '#ffffff', shade: '#2d5f94' }, ([x, y, z]) => (Math.sin(x * 5 + y * 3.3 + z * 2) > 0.86 ? paint('#e6faff', { gloss: 0.7 }) : null))
const venom = paint('#a5e04a', { glow: true })
const snow = paint('#ffffff', { shade: '#9cc0e4' })
function letter(k: Rig, strokes: readonly V3[][], thick: number, caps: readonly V3[], drips: readonly V3[]) {
  k.soft(0.1, () => strokes.forEach((points) => k.tube(points, thick, thick, ice)))
  // What is in the breath besides the cold
  strokes.forEach((points) => k.tube(points.map(([x, y]): V3 => [x, y, thick * 0.94]), 0.07, 0.05, venom))
  k.soft(0.14, () => caps.forEach(([x, y, wide]) => k.ball([x, y, 0.02], [wide, 0.2, thick * 0.92], snow)))
  drips.forEach(([x, y, long]) => k.cone([x, y, 0.1], [x, y - long, 0.1], 0.16, ice))
}
const iceB = prop({
  id: 'iceB', tall: 44, view: [6, -16, 0],
  build: (k) => letter(k, [[[-0.86, -1.5, 0], [-0.86, 1.5, 0]], bend([-0.8, 0.78], [1.36, 0.74], 0.25, -0.25), bend([-0.8, -0.76], [1.6, 0.78], 0.25, -0.25)], 0.42, [[-0.6, 1.86, 0.74], [0.16, 1.72, 0.5], [0.2, 0.32, 0.4]], [[0.4, -1.7, 0.4], [-0.5, -1.86, 0.5]]),
})
const rune = (id: string, tall: number, thick: number, lean: number) => prop({
  id, tall, view: [6, lean, 0],
  build: (k) => letter(k, [[[-0.86, -1.6, 0], [-0.86, 1.5, 0]], bend([-0.8, 0.7], [1.6, 0.84], 0.25, -0.25), [[-0.1, -0.16, 0], [0.96, -1.6, 0]]], thick, [[-0.6, 1.62 + thick * 0.6, 0.8], [0.3, 1.5 + thick * 0.5, 0.5]], [[0.5, 0.0, 0.5], [0.1, -0.3, 0.7], [-0.9, -1.9, 0.4]]),
})
const [iceRSmall, iceR, iceRTall] = [rune('iceRSmall', 32, 0.36, -10), rune('iceR', 46, 0.42, 12), rune('iceRTall', 62, 0.46, -14)]

const plume = paint('#f4fbff', { glow: true })
const plumeDim = paint('#bfe4fa', { glow: true })
const plumeDeep = paint('#7fb6e6', { glow: true })
// Seen from above, lying in the water. It does everything better
const betterBird = prop({
  id: 'betterBird', tall: 92, view: [0, 0, 0], frames: [{ t: 0 }, { t: 0.5 }, { t: 1 }, { t: 1.4 }],
  build(k, t) {
    const open = Math.min(1, t)
    const sweep = Math.max(0, t - 1) * 2
    k.soft(0.1, () => {
      k.ball([0, -0.4, 0], [0.62, 1.3, 0.4], plume)
      k.tube([[0, 0.6, 0], [0.34 - open * 0.3, 1.4, 0.1], [-0.2 + open * 0.2, 2.1, 0.1], [0, 2.8 + open * 0.4, 0.1]], 0.3, 0.2, plume)
      k.ball([0, 3 + open * 0.4, 0.12], [0.3, 0.4, 0.3], plume)
    })
    k.cone([0, 3.3 + open * 0.4, 0.14], [0, 4.7 + open * 0.4, 0.14], 0.17, paint('#ffe27a', { glow: true }))
    for (const way of [-1, 1]) k.tube([[way * 0.1, 3.1 + open * 0.4, 0.2], [way * 0.5, 2.5, 0.2], [way * 0.6, 1.9, 0.2]], 0.07, 0.03, plumeDeep)
    k.both(() => {
      // Ten feathers a side, folded or not
      for (let i = 0; i < 10; i++) {
        const share = i / 9
        const angle = (-82 + open * (82 + 34 * share) + sweep * 26 - share * 10 * (1 - open)) * (Math.PI / 180)
        const long = (2.6 + open * 3.4) * (1 - Math.abs(share - 0.62) * 0.5)
        const root: V2 = [0.4 + open * share * 1.5, 0.5 - (1 - open) * 0.3 + open * share * 0.5]
        const tip: V2 = [root[0] + Math.cos(angle) * long, root[1] + Math.sin(angle) * long * 0.62 - open * (1 - share) * 1.6]
        k.limb([root[0], root[1], 0.02 * i], [tip[0], tip[1], 0.02 * i], 0.2, 0.3, i % 3 === 0 ? plumeDim : i % 3 === 1 ? plume : plumeDeep)
      }
      k.limb([0.3, 0.6, 0.3], [0.4 + open * 2, 0.62 + open * 0.8, 0.3], 0.3, 0.24, plume)
    })
    for (let i = -2; i <= 2; i++) k.limb([i * 0.12, -1.4, 0], [i * (0.2 + open * 0.26), -2.6 - open * 0.3, 0], 0.16, 0.12, i % 2 ? plumeDim : plume)
  },
})

const suit = paint('#e0a23c', { gloss: 0.5, grain: 0.15 }, ([, y]) => (Math.abs(y - 0.62) < 0.02 ? paint('#a06a28') : null))
const fur = paint('#6b4630', { grain: 0.5 })
const lid = paint('#835a3d', { grain: 0.5 })
const deep = paint('#16324a')
const mossy = paint('#5f9a5a', { grain: 0.5 })
// Asleep, a flutter, half open, wide awake
const LIDS = [0, 0.16, 0.6, 1, 0.34]
const bigHelmet = prop({
  id: 'bigHelmet', tall: 128, view: [3, 0, 0], frames: LIDS.map((t) => ({ t })),
  build(k, open) {
    k.ball([0, 0, -0.4], [3.1, 3, 2.6], suit)
    k.both(() => {
      k.ball([2.1, 2.5, -0.5], [0.92, 0.92, 0.6], suit)
      k.ball([2.1, 2.5, -0.1], [0.54, 0.54, 0.36], copper)
      // Small panes left and right, with bars
      k.at({ pos: [2.86, 0.1, 0.4], rot: [0, 62, 0] }, () => {
        k.ring([0, 0, 0], 0.7, 0.18, copper, [90, 0, 0])
        k.plate(circle(0.7, 18), 0.1, deep)
        for (const x of [-0.24, 0.24]) k.limb([x, -0.66, 0.1], [x, 0.66, 0.1], 0.07, 0.07, brass)
      })
    })
    k.ring([0, -2.7, -0.3], 2.4, 0.42, copper)
    k.soft(0.16, () => { for (const x of [-2.1, -1.5, -0.8, 1.9, 1.3]) k.ball([x, -2.5 + Math.abs(x) * 0.1, 1.8], [0.44, 0.3, 0.4], mossy) })
    k.at({ pos: [0, -0.1, 2.02] }, () => {
      k.plate(circle(1.98, 40), 0.16, deep)
      // All that fits behind the pane is one eye
      k.at({ pos: [0, 0, 0.1] }, () => {
        k.plate(circle(1.76, 36), 0.14, fur)
        if (open > 0.05) {
          const gape = 0.18 + open * 0.9
          k.plate(circle(1).map(([x, y]): V2 => [x * 1.24, y * gape]), 0.18, paint('#fff4d8'))
          k.plate(circle(1).map(([x, y]): V2 => [x * Math.min(0.92, gape), y * Math.min(0.92, gape * 0.98)]), 0.22, paint('#ff9f2e', { glow: true }))
          k.plate(circle(1).map(([x, y]): V2 => [x * 0.66 * Math.min(1, gape), y * 0.66 * Math.min(1, gape)]), 0.24, paint('#ffd05a', { glow: true }))
          k.plate(circle(1).map(([x, y]): V2 => [x * (0.44 - open * 0.2), y * Math.min(0.6, gape * 0.84)]), 0.26, ink)
          if (open > 0.5) k.ball([0.34, 0.36, 0.16], [0.2, 0.2, 0.06], paint('#ffffff', { glow: true }))
        }
        const brow = open > 0.9 ? 0.5 : 0
        k.tube([[-1.2, 0.34 + open * 0.5 + brow * 0.3, 0.14], [0, 0.18 + open * 0.96, 0.18], [1.2, 0.34 + open * 0.5 + brow * 0.3, 0.14]], 0.24, 0.24, lid)
        k.tube([[-1.2, 0.02 - open * 0.3, 0.12], [0, -0.14 - open * 0.96, 0.14], [1.2, 0.02 - open * 0.3, 0.12]], 0.15, 0.15, lid)
        if (open < 0.2) for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) k.limb([x, -0.12, 0.26], [x * 1.12, -0.42, 0.26], 0.06, 0.03, ink)
      })
      k.ring([0, 0, 0.1], 1.98, 0.34, brass, [90, 0, 0])
      around(10, 0.31).forEach((angle) => k.ball([Math.cos(angle) * 1.98, Math.sin(angle) * 1.98, 0.42], 0.17, copper))
      // Fog on the glass, lowest where the breath is
      k.tube([[-1.3, 1.02, 0.4], [-0.94, 1.34, 0.4]], 0.1, 0.07, paint('#ffffff', { glow: true }))
    })
    k.limb([0, 2.7, -0.2], [0, 3.2, -0.2], 0.5, 0.42, copper)
    k.ring([0, 3.2, -0.2], 0.4, 0.14, brass)
  },
})

const linen = paint('#f3f0ff', { shade: '#7f86c4' })
const pillow = prop({
  id: 'pillow', tall: 30, view: [14, -16, 0],
  build(k) {
    k.soft(0.3, () => {
      k.ball([0, 0, 0], [1.5, 0.86, 0.62], linen)
      for (const [x, y] of [[-1.5, 0.8], [1.5, 0.8], [-1.5, -0.8], [1.5, -0.8]] as const) k.ball([x, y, 0], [0.3, 0.24, 0.22], linen)
    })
    for (const [x, y] of [[-1.76, 0.96], [1.76, 0.96], [-1.76, -0.96], [1.76, -0.96]] as const) k.ball([x, y, 0], 0.17, brass)
    k.line([[-0.5, 0.2, 0.6], [0, 0.02, 0.66], [0.5, 0.2, 0.6]], '#8f8fd0')
  },
})

const walnut = paint('#6d4030', { gloss: 0.3, grain: 0.35 })
const velvet = paint('#2f7f8c', { grain: 0.15 }, ([x, y]) => {
  const [u, v] = [x + y, x - y]
  const near = (value: number) => Math.abs(((value + 9) % 0.9) - 0.45)
  return near(u) < 0.045 || near(v) < 0.045 ? paint('#1d5464') : null
})
const bedpost = prop({
  id: 'bedpost', tall: 104, view: [6, -18, 0],
  build(k) {
    k.limb([0, 0, 0], [0, 6.2, 0], 0.3, 0.24, walnut)
    for (const [y, r] of [[0.3, 0.46], [1.6, 0.4], [3.4, 0.36], [5, 0.34]] as const) k.ring([0, y, 0], r - 0.12, 0.16, walnut)
    k.ring([0, 6.2, 0], 0.26, 0.14, brass)
    k.ball([0, 6.7, 0], 0.46, brass)
  },
})
// Laid side by side, as wide as a bed has to be
const headboard = prop({
  id: 'headboard', tall: 62, view: [0, 0, 0],
  build(k) {
    k.box([0, 0, 0], [1.6, 1.7, 0.2], 0.02, velvet)
    k.limb([-1.6, 1.82, 0.06], [1.6, 1.82, 0.06], 0.22, 0.22, walnut)
    k.limb([-1.6, -1.72, 0.06], [1.6, -1.72, 0.06], 0.18, 0.18, walnut)
    for (const [x, y] of [[-0.9, 0.9], [0, 0.9], [0.9, 0.9], [-0.45, 0.45], [0.45, 0.45], [-0.9, 0], [0, 0], [0.9, 0], [-0.45, -0.45], [0.45, -0.45], [-0.9, -0.9], [0, -0.9], [0.9, -0.9]] as const) k.ball([x, y, 0.22], 0.09, brass)
  },
})

const flannel = paint('#c65b7c', { grain: 0.2 }, ([, y]) => (Math.floor((y + 4) * 2.6) % 2 ? paint('#f4e6f2', { grain: 0.2 }) : null))
// One size, so it slips over the eyes
const nightcap = prop({
  id: 'nightcap', tall: 38, view: [8, -14, 0],
  build(k) {
    k.soft(0.12, () => k.tube([[0, 0.5, 0], [0.1, 1, 0], [0.42, 1.6, 0], [1.06, 1.86, 0.1], [1.62, 1.4, 0.2], [1.84, 0.76, 0.26]], 1.06, 0.22, flannel))
    drum(k, -0.36, 1.16, 0.62, linen)
    k.ball([1.88, 0.4, 0.28], 0.36, linen)
  },
})
const shade = paint('#ffd98a', { glow: true })
// Click
const bedLamp = prop({
  id: 'bedLamp', tall: 46, view: [6, -12, 0], frames: steps(2),
  build(k, on) {
    k.ring([0, -1.7, 0], 0.5, 0.2, brass)
    k.ball([0, -1.66, 0], [0.6, 0.18, 0.6], brass)
    k.limb([0, -1.6, 0], [0, 0.3, 0], 0.17, 0.12, brass)
    for (let i = 0; i < 12; i++) drum(k, i * 0.14, 1.2 - i * 0.05, 0.16, on ? shade : paint('#6d6a92', { grain: 0.2 }))
    drum(k, -0.08, 1.24, 0.12, on ? paint('#fff6cf', { glow: true }) : paint('#4f4d74'))
    drum(k, 1.66, 0.7, 0.12, on ? paint('#fff6cf', { glow: true }) : paint('#4f4d74'))
    k.limb([0.7, -0.1, 0.6], [0.7, -0.9, 0.6], 0.05, 0.05, brass)
    k.ball([0.7, -1, 0.6], 0.13, brass)
  },
})

export const STAIR: Prop[] = [iceB, iceRSmall, iceR, iceRTall, betterBird, bigHelmet, pillow, bedpost, headboard, nightcap, bedLamp]
