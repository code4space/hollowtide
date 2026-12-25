import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

const petalGlass = (color: string) => paint(color, { gloss: 0.8 }, ([x, y]) => (Math.hypot(x * 0.9, y - 0.18) > 0.4 ? clearGold : null))
const roseGlass = [petalGlass('#ffb3c9'), petalGlass('#ee7fa6')]
const clearGold = paint('#ffe7a0', { gloss: 0.6 })
const PETAL: V2[] = [[-0.12, 0], [0.12, 0], [0.34, 0.4], [0.3, 0.78], [0, 1.0], [-0.3, 0.78], [-0.34, 0.4]]

// A rose that opens round the neck, which is the local y axis
export function glassRuff(k: Rig, p: Pose, reach: number) {
  k.at({ scale: reach }, () => {
    for (const [count, size, tilt, high, turn] of [[8, 1.0, 74, 0, 0], [8, 0.72, 40, 0.12, 22.5]] as const) {
      for (let i = 0; i < count; i++) k.at({ rot: [0, turn + (i * 360) / count, 0], scale: size }, () => {
        k.plate(PETAL.map(([x, y]): V2 => [x * 0.62, y * 0.62]), 0.1, roseGlass[i % 2]!, { pos: [0, high, 0.55], rot: [tilt + wave(p, 3, i / count) + (i % 2) * 14, 0, 0], round: 0.05 })
      })
    }
  })
}

const leather = paint('#6b4a34', { gloss: 0.2 })
const buckle = paint('#d9a441', { gloss: 0.5 })
const smoked = paint('#3d3550', { gloss: 0.7 }, ([x, y]) => (Math.abs(x + y - 0.25) < 0.16 ? smokeGlint : null))
const smokeGlint = paint('#a892b8', { gloss: 0.7 })

// Pushed up, where they protect nothing
function smokedGoggles(k: Rig) {
  k.at({ pos: [0, 0.4, 0], rot: [-20, 0, 0] }, () => {
    k.ring([0, 0, 0], 0.95, 0.12, leather)
    k.both(() => k.at({ pos: [0.4, 0.06, 0.9], rot: [-14, 22, 0] }, () => {
      k.limb([0, 0, -0.12], [0, 0, 0.1], 0.38, 0.36, buckle)
      k.at({ pos: [0, 0, 0.42] }, () => k.ball([0, 0, 0], [0.3, 0.3, 0.12], smoked))
    }))
    k.limb([-0.12, 0.06, 1.02], [0.12, 0.06, 1.02], 0.1, 0.1, leather)
  })
}

const woolRed = paint('#d6433d', { grain: 0.14 })
const knitted = paint('#fbeed2', { grain: 0.14 }, ([, y]) => (((y * 2.5) % 1 + 1) % 1 < 0.5 ? woolRed : null))
const bobble = paint('#fbeed2', { grain: 0.3 })

// Strictly a hat
function stripedTeaCosy(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.3, -0.02], rot: [-6, 0, -12] }, () => {
    k.soft(0.1, () => {
      k.limb([0, 0.1, 0], [0, 0.62, 0], 0.98, 0.74, knitted)
      k.limb([0, 0.62, 0], [0, 1.06, 0], 0.74, 0.34, knitted)
    })
    k.ring([0, 0.02, 0], 0.98, 0.17, woolRed)
    k.ball([wave(p, 0.05) + p.walk * wave(p, 0.12), 1.5, 0], 0.32, bobble)
  })
}

const flour = paint('#fffdf6', { grain: 0.05 })
const linen = paint('#f0e8d8')
const crumb = paint('#d9964e', { grain: 0.1 }, ([x, y]) => (y > 0.3 && Math.abs(Math.sin(x * 7)) < 0.3 ? crumbPale : null))
const crumbPale = paint('#f6d9a0')

// There is usually a roll under it
function bakersCap(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.62, -0.06], rot: [-14, 0, 9] }, () => {
    k.limb([0, 0, 0], [0, 0.26, 0], 0.74, 0.76, linen)
    k.soft(0.22, () => {
      k.ball([0, 0.72, -0.04], [0.86, 0.46, 0.82], flour)
      for (let i = 0; i < 6; i++) k.ball([Math.sin(i * 1.05) * 0.6, 0.8 + (i % 2) * 0.1 + wave(p, 0.02, i / 6), Math.cos(i * 1.05) * 0.56], [0.38, 0.34, 0.38], flour)
    })
  })
  k.ball([-0.3, 0.6, 0.74], [0.32, 0.2, 0.22], crumb, [0, -20, 8])
}

const petal = paint('#fffdf4')
const daisyEye = paint('#ffc83a')
const stalk = paint('#5d8a3e')
export function daisy(k: Rig, at: V3, rot: V3, size: number) {
  k.at({ pos: at, rot, scale: size }, () => {
    k.limb([0, -0.7, 0], [0, 0, 0], 0.08, 0.08, stalk)
    for (let i = 0; i < 7; i++) k.at({ rot: [0, i * 51.4, 0] }, () => k.ball([0, 0.04, 0.34], [0.17, 0.06, 0.24], petal))
    k.ball([0, 0.1, 0], [0.18, 0.12, 0.18], daisyEye)
  })
}

export const EMBER_OUTFITS: Outfit[] = [
  {
    ids: ['cinderkid', 'slagbuck', 'forgehorn', 'blazehart'],
    wear: smokedGoggles,
    skin: {
      '#cc5030': '#c9688a', '#5b4a5e': '#5f3a5a', '#2e2436': '#4a2c4c', '#3a3040': '#8d4a72', '#ffd966': '#fff1b8', '#ff7a1f': '#ffbf4d', '#ff8a2a': '#ffd36b', '#f0a184': '#ffd0dc',
      '#4b3a49': '#8a4f74', '#a08d8c': '#ecc77e', '#6d5a62': '#c08aa4', '#59607a': '#b9853f', '#8089a3': '#efcd83',
      '#c4492c': '#c9688a', '#2b2338': '#5f3a5a', '#40354e': '#ecc77e', '#f4dcc0': '#ffe3e6', '#ffc24a': '#fff1b8',
      '#ffa22a': '#ffcf66', '#ff7420': '#ffb25e', '#ee4a24': '#f58aa6', '#c92f32': '#d95c8c',
    },
  },
  {
    ids: ['kettlewren', 'samovulture'],
    wear: stripedTeaCosy,
    skin: {
      '#c23a34': '#f4f6fb', '#f6e3bf': '#f4f6fb', '#d99a3c': '#efc052', '#4a3a4a': '#2f4f9a', '#b5603a': '#4a78cc', '#7a3a34': '#f4f6fb',
      '#94562f': '#d9a23a', '#5a3050': '#33599f', '#6f3a55': '#f4f6fb', '#bd6a62': '#7fa5e4', '#54304c': '#dfe7f5', '#d9776a': '#f6dcd8',
    },
  },
  {
    ids: ['kilnadillo'],
    wear: bakersCap,
    skin: { '#dca479': '#cbbd93', '#8d5a4c': '#75795f', '#40303f': '#4a5447', '#b4553c': '#8e9396' },
  },
]
