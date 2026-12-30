import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, tint, wave, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)

const wire = paint('#f0b840', { gloss: 0.6 })
const glint = paint('#ffffff', { glow: true })

// Thin, round, and only for thinking
const readingGlasses = (k: Rig) => {
  k.both(() => k.at({ pos: [0.5, 0.17, 1.02], rot: [-3, 26, 0] }, () => {
    const rim = count(17).map((i): V3 => [Math.cos((i / 16) * TAU) * 0.43, Math.sin((i / 16) * TAU) * 0.6, 0])
    k.tube(rim, 0.055, 0.055, wire)
    k.limb([-0.2, 0.3, 0.02], [-0.3, 0.02, 0.02], 0.04, 0.04, glint)
    k.tube([[0.43, 0.1, 0], [0.62, 0.14, -0.34], [0.6, 0.16, -0.9]], 0.055, 0.055, wire)
  }))
  k.tube([[-0.14, 0.24, 1.17], [0, 0.32, 1.2], [0.14, 0.24, 1.17]], 0.055, 0.055, wire)
}

const onBall = (heading: number, height: number, reach: number): V3 => {
  const [h, v] = [(heading * TAU) / 360, (height * TAU) / 360]
  return [Math.sin(h) * Math.cos(v) * reach, Math.sin(v) * reach, Math.cos(h) * Math.cos(v) * reach]
}
const rope = paint('#dcb079', { grain: 0.08 })
const ropeDark = paint('#a9763f', { grain: 0.08 })
const cork = paint('#c98d58', { grain: 0.1 }, ([x, y, z]) => (Math.sin(x * 9 + y * 6) * Math.sin(z * 8 + 1) * Math.sin(y * 11 + x * 4) > 0.4 ? corkPore : null))
const corkPore = paint('#8d5a36')

// Tied for floats, with a window for the face
const netAndCork = (k: Rig) => {
  const [LOW, HIGH, LINES, STEPS] = [-62, 58, 7, 10]
  const nearFace = ([x, y, z]: V3) => z > 0.35 && Math.hypot(x, y - 0.12) < 0.72
  for (const way of [-1, 1]) for (const i of count(LINES)) {
    const line = count(STEPS + 1).map((s) => onBall((i * 360) / LINES + way * s * (360 / LINES) * 0.2, LOW + ((HIGH - LOW) * s) / STEPS, 1.03))
    line.slice(1).forEach((to, s) => { if (!nearFace(line[s]!) && !nearFace(to)) k.limb(line[s]!, to, 0.036, 0.036, rope) })
  }
  const window = count(17).map((i): V3 => {
    const [u, v] = [Math.cos((i / 16) * TAU) * 0.74, 0.12 + Math.sin((i / 16) * TAU) * 0.7]
    return [u, v, Math.sqrt(Math.max(0, 1.07 - u * u - v * v))]
  })
  k.tube(window, 0.05, 0.05, ropeDark)
  k.ring([0, Math.sin((HIGH * TAU) / 360) * 1.02, 0], Math.cos((HIGH * TAU) / 360) * 1.04, 0.055, ropeDark)
  k.ring([0, Math.sin((LOW * TAU) / 360) * 1.02, 0], Math.cos((LOW * TAU) / 360) * 1.04, 0.05, ropeDark)
  k.at({ pos: [0, 0.94, 0.02], rot: [-4, 0, -9] }, () => {
    k.box([0, 0.24, 0], [0.31, 0.27, 0.31], 0.12, cork)
    k.ring([0, 0.1, 0], 0.32, 0.05, ropeDark)
  })
}

const line = paint('#f4ead2')
const floatPaint = paint('#fff8ea', { gloss: 0.5 }, ([, y]) => (y < 0.04 ? floatRed : null))
const floatRed = paint('#dc3b3f', { gloss: 0.5 })
const floatBand = paint('#2c3560')

// Bobs when somebody is about to say something interesting
const luckyFloat: Outfit['wear'] = (k, p) => {
  const bob = wave(p, 0.14, 0.15) + p.joy * 0.3
  const at: V3 = [1.62, -1.06 + bob, 0.3]
  k.ring([0.02, -0.86, -0.5], 0.56, 0.075, line, [26, 0, -8])
  k.tube([[0.5, -0.9, -0.3], [0.86, -0.42 + bob * 0.3, -0.1], [1.3, -0.22 + bob * 0.7, 0.1], [at[0], at[1] + 0.72, at[2]]], 0.075, 0.075, line)
  k.at({ pos: at, rot: [0, 0, -8 + wave(p, 9, 0.3)], scale: 1.3 }, () => {
    k.limb([0, 0.3, 0], [0, 0.68, 0], 0.06, 0.05, floatBand)
    k.ball([0, 0, 0], [0.36, 0.42, 0.36], floatPaint)
    k.ring([0, 0.02, 0], 0.355, 0.045, floatBand)
    k.limb([0, -0.36, 0], [0, -0.66, 0], 0.055, 0.04, floatBand)
  })
}

const brass = paint('#f0c04f', { gloss: 0.7 })
const brassEdge = paint('#a8702a', { gloss: 0.4 })
const POINTER: V2[] = [[-0.16, 0], [0, 0.42], [0.16, 0], [0.05, 0.05], [-0.05, 0.05]]

// Worn behind the ear, like a pencil
const secondHand = (k: Rig) => k.at({ pos: [-0.94, 0.62, 0], rot: [24, 0, 24] }, () => {
  k.limb([0, -0.8, 0], [0, 0.72, 0], 0.09, 0.075, brass)
  k.at({ pos: [0, 0.62, 0], rot: [0, 34, 0], scale: 1.5 }, () => k.plate(POINTER, 0.08, brass, { round: 0.03 }))
  k.ring([0, 0.1, 0], 0.17, 0.07, brass, [90, 34, 0])
  k.ball([0, -0.85, 0], [0.15, 0.2, 0.15], brassEdge)
})

const navy = paint('#28356f', { gloss: 0.15 })
const navyDeep = paint('#1a2350')
const peak = paint('#15162e', { gloss: 0.8 })
const PEAK: V2[] = smooth([[-0.86, 0], [0.86, 0], [0.7, 0.42], [0, 0.62], [-0.7, 0.42]], 3)

// Lifted for everybody, even for seagulls
const nightPorter = (k: Rig) => k.at({ pos: [0, 0.08, 0.04], rot: [4, 0, -11] }, () => {
  k.soft(0.12, () => {
    k.ring([0, 0, 0], 0.72, 0.16, navyDeep)
    k.ring([0, 0.3, 0], 0.76, 0.16, navy)
    k.ring([0, 0.56, -0.02], 0.88, 0.15, navy)
    k.ball([0, 0.6, -0.02], [0.92, 0.15, 0.92], navy)
  })
  k.ring([0, 0.14, 0], 0.86, 0.055, brass)
  k.at({ pos: [0, -0.02, 0.7], rot: [104, 0, 0] }, () => k.plate(PEAK, 0.07, peak, { round: 0.04 }))
  k.at({ pos: [0, 0.4, 0.97], rot: [-8, 0, 0], scale: 0.95 }, () => {
    k.limb([0, -0.2, 0], [0, 0.18, 0], 0.055, 0.055, brass)
    k.limb([-0.13, 0.1, 0], [0.13, 0.1, 0], 0.045, 0.045, brass)
    k.tube([[-0.24, -0.06, 0], [-0.14, -0.21, 0], [0, -0.26, 0], [0.14, -0.21, 0], [0.24, -0.06, 0]], 0.05, 0.05, brass)
    k.ring([0, 0.24, 0], 0.06, 0.035, brass, [90, 0, 0])
  })
  k.ball([0, 0.78, -0.02], [0.11, 0.07, 0.11], brass)
})

const [CORAL, INK, NIGHT] = ['#ff7461', '#2d2f6b', '#141c4a']

export const OUTFITS_DREAMS: Outfit[] = [
  {
    ids: ['inkeeper'],
    wear: nightPorter,
    // Snow, boughs and the golden fire are in the sculpture
    skin: {
      '#4c83cf': '#b23440', '#79b3ec': '#e4695c', '#ffd2ac': '#ffe0c8', '#f58f86': '#ff9f7e', '#7c2f45': '#4f1428',
      '#a8683c': '#74504a', '#6d3d28': '#452e36', '#bb7a48': '#866056', '#4a2a24': '#33222c',
      '#e0814a': '#2f8062', '#a9532f': '#1f5846', '#d9513f': '#2f8062',
    },
  },
  {
    ids: ['insomnolotl'],
    wear: readingGlasses,
    skin: {
      '#ffc9b5': '#5b6fc4', '#fff0dc': '#aebdf2', '#ff8d8d': '#c68fd8', '#ff9c86': '#3c4c9e', '#6a5a9c': '#e9ecff', '#8c2f4a': '#2a1f5c',
      '#ff7461': '#4358b0', '#2d2f6b': NIGHT, '#fff4e0': '#dfe6ff', '#f4bf4b': '#dfe6f5', '#e2a53c': '#c3cbe6', '#fff6e3': '#e6ecff', '#f3dcbc': '#c5d0f2',
      [tint(CORAL, INK, 0.42)]: '#2b3a80', [tint('#ff9c86', INK, 0.45)]: '#28346f',
      ...Object.fromEntries([0.2, 0.55, 0.85, 1].map((t) => [tint('#ffc9b5', INK, t), tint('#5b6fc4', NIGHT, t)])),
    },
  },
  {
    ids: ['pufferglass'],
    wear: netAndCork,
    // Its glass is mixed in the sculpture
    skin: {
      '#a8ecca': '#eafaf0', '#5cc295': '#bfe3d0', '#1f6a5a': '#8fc4ab', '#ffb491': '#f7c3ad', '#7c3b34': '#9a6a62', '#ff9d6e': '#f7bfa6',
      '#e9574f': '#e8d3a6', '#fff1dd': '#f6e9c8', '#b93f4a': '#c9ad7a',
    },
  },
  {
    ids: ['reelectric'],
    wear: luckyFloat,
    skin: {
      '#dd7b3e': '#c4623c', '#a8502c': '#8f3f30', '#ffe3b4': '#f0b98a', '#5fd3e6': '#4aa68e', '#c4f6ff': '#a5e3c6',
    },
  },
  {
    ids: ['tortock'],
    wear: secondHand,
    skin: {
      '#a9b877': '#c09a68', '#8b9c5f': '#9c7a52', '#d8dda4': '#ead2a0', '#dcc48c': '#c9a878', '#7fb04a': '#b0602c', '#a5cc5c': '#d98a34',
      '#b67a48': '#75503f', '#8d5836': '#543732', '#7a4a34': '#4b302e', '#8a5a3b': '#5e4038', '#663f2f': '#402b2c', '#7d5242': '#5a3d3a', '#573632': '#3e2a2e',
    },
  },
]
