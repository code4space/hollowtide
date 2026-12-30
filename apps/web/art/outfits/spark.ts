import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, wave, type Pose, type Rig } from '../kit/rig.ts'

const stem = paint('#3f7f3f')
const clover = paint('#4faa4c', {}, ([x, y]) => (Math.abs(Math.hypot(x, y - 0.12) - 0.12) < 0.024 ? cloverPale : null))
const cloverPale = paint('#a9dc84')
const blossom = paint('#fffaf4', { shade: '#8a86c8' })
const blossomHeart = paint('#f3c7dc')
const LEAF = smooth([[0, 0], [0.13, 0.1], [0.12, 0.24], [0, 0.2], [-0.12, 0.24], [-0.13, 0.1]], 2)

function cloverWreath(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.6, -0.04], rot: [-8, 0, -4 + wave(p, 1.5, 0.2)] }, () => {
    k.ring([0, 0, 0], 0.96, 0.07, stem)
    for (let i = 0; i < 12; i++) k.at({ rot: [0, i * 30 + 8, 0] }, () => k.at({ pos: [0, i % 2 ? 0.05 : 0, 1.0] }, () => {
      if (i % 3 === 0) return k.soft(0.02, () => {
        k.ball([0, 0.1, 0.06], [0.23, 0.21, 0.19], blossom)
        k.ball([0, 0.0, 0.08], [0.19, 0.11, 0.16], blossomHeart)
      })
      for (const turn of [0, 120, 240]) k.plate(LEAF, 0.06, clover, { pos: [0, 0.06, 0.05], rot: [-18, 0, turn + i * 17], round: 0.02 })
    }))
  })
}

const silk = paint('#fbeed2', { shade: '#a8609a' }, ([x, y, z]) => (Math.abs(((Math.atan2(x, z) / Math.PI) * 10 + 20) % 1 - 0.5) > 0.36 ? pleat : y < 0.1 ? trim : null))
const pleat = paint('#e6cfa2', { shade: '#a8609a' })
const trim = paint('#d99a5a', { shade: '#7a3a60' })
const tassel = paint('#efc98a', { shade: '#7a3a60' })
function lampshade(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.5, -0.04], rot: [-7, 0, 8 + wave(p, 2, 0.2)] }, () => {
    const outline: V2[] = [[-1.16, 0], [1.16, 0], [0.62, 0.92], [-0.62, 0.92]]
    k.limb([0, 0.02, 0], [0, 0.86, 0], 1.1, 0.6, silk)
    k.ring([0, -0.02, 0], 1.14, 0.06, trim)
    k.ring([0, 0.9, 0], 0.58, 0.055, trim)
    k.ball([0, 1.02, 0], [0.1, 0.1, 0.1], trim)
    for (let i = 0; i < 20; i++) {
      const turn = (i / 20) * Math.PI * 2
      const [x, z] = [Math.sin(turn) * outline[1]![0], Math.cos(turn) * outline[1]![0]]
      k.limb([x, -0.04, z], [x * 1.02 + wave(p, 0.02, i * 0.1), -0.24, z * 1.02], 0.045, 0.06, tassel)
    }
  })
}

const straw = paint('#f0d080', { grain: 0.12, shade: '#8a4a5c' }, ([x, y]) => (Math.abs((Math.hypot(x, y) * 7) % 1 - 0.5) > 0.4 ? strawDark : null))
const crown = paint('#f0d080', { grain: 0.12, shade: '#8a4a5c' }, ([, y]) => (Math.abs((y * 5 + 10) % 1 - 0.5) > 0.38 ? strawDark : null))
const strawDark = paint('#d3a552', { shade: '#8a4a5c' })
const band = paint('#4f9fc0')
const daisy = paint('#fffaf0')
const daisyHeart = paint('#f6b83a')
const RIM = smooth(Array.from({ length: 12 }, (_, i): V2 => {
  const [turn, reach] = [(i / 12) * Math.PI * 2, i % 2 ? 1.86 : 1.96]
  return [Math.sin(turn) * reach, Math.cos(turn) * reach]
  }), 2)
function sunHat(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.94, -0.12], rot: [-9, 0, -6 + wave(p, 1.5, 0.2)] }, () => {
    k.plate(RIM, 0.09, straw, { rot: [90, 0, 0], round: 0.04 })
    k.ball([0, 0.26, 0], [0.94, 0.66, 0.92], crown)
    k.ring([0, 0.16, 0], 0.9, 0.12, band)
    k.at({ pos: [0.5, 0.22, 0.84], rot: [0, 30, 0] }, () => {
      for (let i = 0; i < 7; i++) k.at({ rot: [0, 0, i * (360 / 7)] }, () => k.ball([0, 0.17, 0], [0.075, 0.13, 0.04], daisy))
      k.ball([0, 0, 0.03], 0.09, daisyHeart)
    })
  })
}

export const OUTFITS_SPARK: Outfit[] = [
  {
    // Clover Wreath, Night Runner
    ids: ['hopfuse', 'jackafuse', 'thunderjack', 'shortfuse'], wear: cloverWreath,
    skin: {
      '#4b4960': '#2c4192', '#2f2c42': '#17204e', '#d8c6b4': '#f3f7ff', '#cf7038': '#f8fbff', '#ffe95e': '#cfeaff', '#ffb13d': '#7fb2f6',
      '#565a7a': '#2c4192', '#dfe3ea': '#f3f7ff', '#f0b33e': '#ffe9a8', '#87404a': '#c4d6ff',
      '#3d3954': '#263a86', '#2a263c': '#141b46', '#ff8a2b': '#f8fbff', '#8f83b4': '#a9c4f2',
    },
  },
  {
    // Pleated Lampshade, Old Window
    ids: ['filabee', 'regalamp'], wear: lampshade,
    skin: {
      '#aab2c8': '#56547a', '#d99238': '#3a3c62', '#4a3044': '#23223c', '#f7ead0': '#cdd7f2', '#d6ecf2': '#9fc4ff', '#8fb4cc': '#2c2a44',
      '#6a3560': '#3a3c62', '#f0b33e': '#6a688c', '#bfeaf2': '#ff6a7c', '#f6e2b0': '#e88a98', '#d9a94e': '#7a3a6a', '#c8602a': '#f2e6ff',
    },
  },
  {
    // Straw Sun Hat, Left in the Garden
    ids: ['coilossus'], wear: sunHat,
    skin: {
      '#978b84': '#f4f1ea', '#57506a': '#c3bfce', '#625c70': '#dcdde2', '#cf7038': '#55b59a', '#2f2c42': '#35675f', '#d6453d': '#3f9d86', '#dfe5ee': '#bfe4d4',
      '#ff9f3d': '#9af0c4',
    },
  },
]
