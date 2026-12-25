import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, tint, wave, type Pose, type Rig } from '../kit/rig.ts'

const ferryBlue = paint('#4a8fd0', { grain: 0.08 })
const ferryBand = paint('#2f4f94', { grain: 0.06 })
const oldBrass = paint('#f0b93e', { gloss: 0.5 })
const BITE = { x: 0.34, y: 0.62, r: 0.25 }
const chewed = paint('#f4ead2')
const visor = paint('#22386e', { gloss: 0.35 }, ([x, y]) => (Math.hypot(x - BITE.x, y - BITE.y) < BITE.r + 0.06 ? chewed : null))
// One clean bite out of the visor
const BITTEN_BRIM: V2[] = [
  [-0.58, -0.1], [-0.64, 0.16], [-0.58, 0.42], [-0.4, 0.62], [-0.16, 0.73], [0.06, 0.75],
  ...[172, 208, 244, 280, 316].map((turn): V2 => [BITE.x + Math.cos((turn * Math.PI) / 180) * BITE.r, BITE.y + Math.sin((turn * Math.PI) / 180) * BITE.r]),
  [0.62, 0.32], [0.64, 0.16], [0.58, -0.1],
]
const perrinsCap = (k: Rig) => k.at({ pos: [0, 0.78, 0.1], rot: [0, 0, -5] }, () => {
  k.ring([0, 0.02, 0], 0.52, 0.12, ferryBand)
  k.ball([0, 0.26, -0.04], [0.74, 0.22, 0.7], ferryBlue, [-9, 0, 0])
  k.ball([0, 0.47, -0.07], [0.08, 0.05, 0.08], ferryBand)
  k.plate(BITTEN_BRIM, 0.08, visor, { pos: [0, -0.02, 0.36], rot: [106, 0, 0], round: 0.03 })
  k.ball([0, 0.1, 0.62], [0.13, 0.12, 0.06], oldBrass)
})

const strap = paint('#6b4030', { gloss: 0.2 })
const mirror = paint('#e6edf8', { gloss: 0.75 }, ([x, y]) => (Math.hypot(x, y) < 0.13 ? peephole : Math.hypot(x, y) > 0.32 ? rim : null))
const peephole = paint('#33284e')
const rim = paint('#9fabc6', { gloss: 0.5 })
const round = (radius: number): V2[] => Array.from({ length: 18 }, (_, i): V2 => [Math.sin((i / 9) * Math.PI) * radius, Math.cos((i / 9) * Math.PI) * radius])
const doctorsMirror = (k: Rig) => k.at({ pos: [0, 0.42, 0], rot: [-10, 0, 0] }, () => {
  k.ring([0, 0, 0], 0.93, 0.085, strap)
  k.ball([0.04, 0.1, 0.94], 0.1, rim)
  k.plate(round(0.38), 0.07, mirror, { pos: [0.06, 0.32, 1.0], rot: [-16, 8, 0], round: 0.03 })
})

const leaf = paint('#5fae4c', {}, ([x, y]) => {
  const [reach, turn] = [Math.hypot(x, y), Math.atan2(y, x)]
  return reach > 1.12 ? leafRim : Math.abs(((turn * 1.6 + 9) % 1) - 0.5) < 0.06 && reach > 0.16 ? leafVein : null
})
const leafRim = paint('#3f8a4c')
const leafVein = paint('#b4e07a')
// Round, with one notch at the back
const PAD: V2[] = [[0, 0], ...Array.from({ length: 22 }, (_, i): V2 => {
  const turn = ((-76 + i * (332 / 21)) * Math.PI) / 180
  return [Math.cos(turn) * 1.22, Math.sin(turn) * 1.22]
})]
const whitePetal = paint('#ffffff', {}, ([, y]) => (y < 0.16 ? petalBlush : null))
const petalBlush = paint('#ffd3e0')
const pollen = paint('#ffc93c', { gloss: 0.2 })
const WATER_PETAL: V2[] = [[-0.06, 0], [0.06, 0], [0.14, 0.2], [0.1, 0.4], [0, 0.48], [-0.1, 0.4], [-0.14, 0.2]]
const lilyPadHat = (k: Rig, p: Pose) => k.at({ pos: [0.06, 1.04, 0.1], rot: [10, 0, -6 + wave(p, 1.5)] }, () => {
  k.plate(PAD, 0.09, leaf, { rot: [-90, 0, 0], round: 0.04 })
  k.at({ pos: [-0.62, 0.08, 0.5], rot: [16, -20, 0], scale: 1.2 }, () => {
    for (const [count, lean, size] of [[7, 62, 1], [5, 26, 0.82]] as const) for (let i = 0; i < count; i++) {
      k.at({ rot: [0, (i * 360) / count, 0], scale: size }, () => k.plate(WATER_PETAL, 0.06, whitePetal, { pos: [0, 0.02, 0.06], rot: [lean, 0, 0], round: 0.025 }))
    }
    k.ball([0, 0.12, 0], [0.12, 0.1, 0.12], pollen)
  })
})

// How a vial looks with its light out
const asleep = (color: string) => tint(color, '#3a2a55', 0.45)

export const OUTFITS_VENOM: Outfit[] = [
  {
    ids: ['nudibrat', 'nudibrute', 'nudibaron', 'nudibastion'],
    wear: perrinsCap,
    skin: {
      '#8a55d6': '#35304f', '#6a3cb8': '#2c2842', '#4a35a8': '#29253d', '#5b2f9e': '#2b2741', '#38207a': '#151226', '#4b2690': '#15122a',
      '#e9d3f2': '#d6ee8e', '#ffd23f': '#b4e636', '#ff6f4a': '#86cf2c', '#ffd9a0': '#e8ff9e', '#2fb5c0': '#a6e02e', '#e8416f': '#ff9430',
      '#d59bff': '#ffb14a', '#a65cf5': '#ff8a2e', '#ff8f7a': '#a6e02e', '#4fb8e8': '#ff9430',
    },
  },
  {
    ids: ['tonicat', 'apothecat'],
    wear: doctorsMirror,
    skin: {
      '#cdb4dc': '#fdeed8', '#5a3870': '#d95f86', '#f6e8e2': '#ffffff', '#e58a9c': '#ffb0c0',
      '#93e23e': '#ff7fa8', '#d6f0dc': '#ffe8ee', '#c08a52': '#f2bb3f',
      '#2f6e5b': '#e88aa2', '#1f4f49': '#b8446a', '#8d5a3c': '#f6dfbd', '#c26bff': '#ffd27a', '#ff6f4a': '#ff5f7e', '#ffc93c': '#fff0b0', '#e9e4da': '#ffffff',
      [asleep('#93e23e')]: '#b0587a', [asleep('#c26bff')]: '#b08a5c', [asleep('#ff6f4a')]: '#a84560', [asleep('#ffc93c')]: '#b8a078',
    },
  },
  {
    ids: ['bogre'],
    wear: lilyPadHat,
    skin: {
      '#85705a': '#7f9fc4', '#4d3a44': '#40608f', '#cdb88a': '#cfe0ea', '#b57a6a': '#a9c4e0', '#7f9c45': '#7ccc4c', '#9cb552': '#a4e05c', '#5f8a4a': '#4fa548',
      '#ff9a2e': '#ffd640', '#6d2f8f': '#2f5fa0', '#a85fc4': '#ffd640',
    },
  },
]
