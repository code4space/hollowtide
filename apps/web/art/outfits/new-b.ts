import type { V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Material, type Pose, type Rig } from '../kit/rig.ts'

const brass = paint('#e6ac45', { gloss: 0.5, contrast: 1.25, shade: '#5c1f45' })
const lamplight = paint('#ffd966', { glow: true })
const TAU = Math.PI * 2

// Straight sided, flat at both ends
function drum(k: Rig, from: number, to: number, wide: number, narrow: number, look: Material) {
  const rows = Math.ceil((to - from) / 0.09)
  k.soft(0.1, () => {
    for (let i = 0; i <= rows; i++) {
      const r = wide + ((narrow - wide) * i) / rows
      k.ball([0, from + ((to - from) * i) / rows, 0], [r, 0.1, r], look)
    }
  })
}

const felt = paint('#2f6a5a', { shade: '#1f2458' })
const feltDark = paint('#214a4c', { shade: '#1f2458' })
function lamplightersHat(k: Rig, p: Pose) {
  k.at({ pos: [0.02, 0.8, -0.06], rot: [-8, 0, -7] }, () => {
    k.ball([0, 0.04, 0], [0.74, 0.08, 0.74], feltDark)
    drum(k, 0.1, 0.5, 0.46, 0.42, felt)
    k.at({ pos: [0, 0.5, 0], rot: [-6, 0, -13] }, () => {
      drum(k, 0.02, 0.44, 0.43, 0.52, felt)
      k.ball([0, 0.52, 0], [0.42, 0.04, 0.42], feltDark)
    })
    k.ring([0, 0.18, 0], 0.47, 0.055, brass)
    k.box([0, 0.27, 0.5], [0.13, 0.15, 0.09], 0.03, brass)
    k.box([0, 0.26, 0.55], [0.08, 0.1 + wave(p, 0.01), 0.07], 0.02, lamplight)
    k.cone([0, 0.4, 0.5], [0, 0.56, 0.48], 0.13, brass)
  })
}

const yarnRed = paint('#d9434e', { shade: '#4a1548', grain: 0.1 })
const yarnCream = paint('#fbeed2', { shade: '#7a5a9a', grain: 0.08 })
const knit = paint('#d9434e', { shade: '#4a1548', grain: 0.1 }, ([x, y, z]) => {
  const zig = Math.abs((((Math.atan2(x, z) / TAU) * 11 + 20) % 1) - 0.5) * 0.18
  return Math.abs(y - 0.44 - zig) < 0.075 ? yarnCream : null
})
const bobble = paint('#ffc23f', { shade: '#a0405a', grain: 0.14 })
// The tip flops over to one side
function bobbleHat(k: Rig, p: Pose) {
  const flop = wave(p, 0.06, 0.2)
  k.at({ pos: [0, 0.4, -0.08], rot: [-13, 0, 0] }, () => {
    k.soft(0.12, () => {
      k.ball([0, 0.04, 0], [1.02, 0.8, 1.02], knit)
      k.limb([0.1, 0.5, -0.1], [0.74, 0.56 + flop * 0.4, -0.1], 0.36, 0.26, yarnRed)
      k.limb([0.74, 0.56 + flop * 0.4, -0.1], [1.2, 0.06 + flop, -0.04], 0.26, 0.12, yarnRed)
    })
    k.ring([0, 0.1, 0], 0.97, 0.16, yarnCream)
    k.soft(0.08, () => {
      k.ball([1.26, -0.16 + flop, 0], 0.22, bobble)
      for (let i = 0; i < 6; i++) k.ball([1.26 + Math.sin((i / 6) * TAU) * 0.15, -0.16 + flop + Math.cos((i / 6) * TAU) * 0.15, Math.cos(i * 2.4) * 0.1], 0.14, bobble)
    })
  })
}

const enamel = paint('#cf2f3a', { gloss: 0.5, shade: '#4a1548' })
const band = paint('#fff4e0', { gloss: 0.4, shade: '#7a5a9a' })
const wire = paint('#8a93ad', { gloss: 0.5 })
const HANDLE: V3[] = [[0.82, 0.08, 0], [0.92, 0.62, -0.06], [0.74, 1.18, -0.14], [0.36, 1.5, -0.2], [0, 1.58, -0.22]]
// Fire bucket upside down, handle in the air
function safetyBucket(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.7, -0.26], rot: [-10, 0, 8 + wave(p, 1.5, 0.2)] }, () => {
    k.ring([0, 0.04, 0], 0.76, 0.09, wire)
    drum(k, 0.14, 0.96, 0.7, 0.42, enamel)
    drum(k, 0.4, 0.44, 0.68, 0.66, band)
    k.ring([0, 1.02, 0], 0.36, 0.06, wire)
    k.both(() => {
      k.ball([0.82, 0.08, 0], 0.12, wire)
      k.tube(HANDLE, 0.05, 0.05, wire)
    })
  })
}

const clay = paint('#f6dcae', { shade: '#7a3a6a', contrast: 1.15 })
const clayBand = paint('#8a4a6a', { shade: '#3a1f50' })
const smoke = paint('#c3bce0', { shade: '#6a62a8' })
// Tips along the screen, never shows its mouth
function chimneyPot(k: Rig, p: Pose) {
  k.at({ rot: [0, 34, 0] }, () => k.at({ pos: [-0.42, 0.54, 0], rot: [0, 0, 44 + wave(p, 1.5, 0.2)] }, () => {
    k.ring([0, 0.2, 0], 0.42, 0.12, clay)
    drum(k, 0.28, 0.66, 0.38, 0.33, clay)
    k.ring([0, 0.46, 0], 0.4, 0.09, clayBand)
    k.ring([0, 0.78, 0], 0.38, 0.11, clay)
    k.soft(0.12, () => {
      k.ball([0, 0.86, 0], [0.24, 0.12, 0.24], smoke)
      k.ball([0.14 + wave(p, 0.04), 1.02, 0.02], 0.13 + wave(p, 0.02, 0.3), smoke)
      k.ball([-0.08 + wave(p, 0.05, 0.2), 1.08, 0], 0.11, smoke)
    })
  }))
}

export const OUTFITS_B: Outfit[] = [
  {
    // Lamplighter's Hat, Last Candle
    ids: ['snuffox', 'vixtinguish'], wear: lamplightersHat,
    skin: {
      '#55486b': '#f3dcae', '#2c2338': '#7a3040', '#f5e4bb': '#fffaf0', '#e6ac45': '#8fa3c8', '#9a6430': '#5a6a98',
      '#b4abc9': '#7f8fd0', '#9d92bd': '#4c5ba6', '#cdc5de': '#8fa2e2',
    },
  },
  {
    // Bobble Hat, Warm Current
    ids: ['floeling', 'floemperor'], wear: bobbleHat,
    skin: {
      '#f1f5fb': '#fde9bd', '#7fd3e6': '#2cc7b4', '#3f9fc4': '#138795', '#e2f9ff': '#fff1da',
      '#b3a8ba': '#f4b093', '#f3ede8': '#fff0dc', '#85799a': '#d97a68', '#2c2d55': '#1d5566', '#3a3558': '#5a3a50', '#f77f3c': '#ffc23f',
      '#59b4da': '#1fae9e', '#4093c6': '#158a94', '#a5e4f2': '#ff9d86', '#f7b23c': '#ff7f6e', '#fbdf96': '#ffc7a0',
    },
  },
  {
    // Safety Bucket, Grand Finale
    ids: ['fizzard', 'finalizard'], wear: safetyBucket,
    skin: {
      '#f6c63a': '#45419a', '#f0a02c': '#3b378c', '#ea6a2e': '#ffd257', '#fff0c8': '#c7b4f5', '#c92f45': '#62d8ea',
      '#d8344a': '#e2429a', '#22a39a': '#ffd257', '#f2b23a': '#ffe9a0', '#7a4fc0': '#2f9fd8', '#c9a27c': '#e8dcff', '#7d5560': '#8a78c0',
    },
  },
  {
    // Chimney Pot, Wet Slate
    ids: ['tumbleslate'], wear: chimneyPot,
    skin: {
      '#6476a0': '#2f6f7c', '#7a89b4': '#3f8a8e', '#7a6a9e': '#2f5578', '#566690': '#255a66', '#a9b4cc': '#c4f2ee', '#3b3a5e': '#173a4a',
      '#cf5f3c': '#54b896', '#eb8a5c': '#9be8c8', '#d9cbbd': '#bfeaf4',
    },
  },
]
