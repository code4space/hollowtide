import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, wave, type Pose, type Rig } from '../kit/rig.ts'

const silk = paint('#34304e', { gloss: 0.6, shade: '#14102c' })
const silkTop = paint('#4a4568', { gloss: 0.7, shade: '#14102c' })
const hatBand = paint('#c8364e', { gloss: 0.3 })
const pearl = paint('#fdf4e2', { gloss: 0.6 })

const DISC = Array.from({ length: 20 }, (_, i): V2 => [Math.sin((i / 10) * Math.PI), Math.cos((i / 10) * Math.PI)])
const drum = (k: Rig, y: number, tall: number, radius: number, material: typeof silk) => k.plate(DISC.map(([x, z]): V2 => [x * radius, z * radius]), tall, material, { pos: [0, y, 0], rot: [90, 0, 0], round: 0.02 })

function visitingHat(k: Rig, p: Pose) {
  k.at({ pos: [0.2, 0.88, 0.08], rot: [-6, 0, -13 + wave(p, 2, 0.2)], scale: 1.05 }, () => {
    k.ball([0, 0.02, 0], [0.62, 0.07, 0.6], silk)
    k.both(() => k.ball([0.52, 0.07, 0], [0.13, 0.07, 0.36], silk))
    drum(k, 0.38, 0.66, 0.37, silk)
    drum(k, 0.68, 0.08, 0.43, silkTop)
    drum(k, 0.16, 0.17, 0.4, hatBand)
    k.ball([0.22, 0.17, 0.36], 0.07, pearl)
  })
}

const RED = '#d23a4c'
const thumb = paint(RED, { grain: 0.14 })
const ribbing = paint(RED, { grain: 0.14 }, ([x, , z]) => (Math.abs(((Math.atan2(x, z) * 3 + 20) % 1) - 0.5) > 0.32 ? purl : null))
const purl = paint('#a3243c', { grain: 0.14 })
const cream = paint('#fbeed6', { grain: 0.12 })
// One white snowflake, slightly wrong
const knit = paint(RED, { grain: 0.14 }, ([x, y, z]) => {
  if (z < 0) return null
  const [u, v] = [Math.abs(x), Math.abs(y - 0.12)]
  if (Math.max(u, v) > 0.52) return null
  return Math.min(u, v) < 0.07 || Math.abs(u - v) < 0.08 ? cream : null
})
function redMitten(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.62, -0.06], rot: [-10, 0, 9 + wave(p, 2, 0.2)] }, () => {
    k.ring([0, 0.06, 0], 0.88, 0.17, ribbing)
    k.limb([0, 0.02, 0], [0, 0.26, 0], 0.92, 0.86, ribbing)
    k.soft(0.12, () => {
      k.ball([0, 0.66, 0], [0.8, 0.72, 0.72], knit)
      k.ball([0.94, 0.62, 0.04], [0.25, 0.44, 0.27], thumb, [0, 0, -38])
    })
  })
}

const satin = paint('#2c3a86', { gloss: 0.5, shade: '#141040' }, ([x, y]) => (lashes(x, y) ? thread : null))
const thread = paint('#dfe8ff')
const piping = paint('#5468c4', { gloss: 0.4 })
const strap = paint('#1f2a66', { gloss: 0.3 })
const lashes = (x: number, y: number) => {
  const lid = -0.1 - 0.34 * (1 - (x / 0.62) ** 2)
  if (Math.abs(x) > 0.62) return false
  return Math.abs(y - lid) < 0.09 || (y < lid && y > lid - 0.32 && Math.abs((((x + 0.62) / 0.31) % 1) - 0.5) > 0.36)
}
const PAD: V2[] = smooth([[-0.5, 0.02], [-0.3, 0.34], [0.2, 0.36], [0.5, 0.16], [0.46, -0.2], [0.08, -0.36], [-0.36, -0.26]], 2)
function sleepMask(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.5, 0], rot: [-34, 0, wave(p, 1, 0.2)] }, () => {
    k.ring([0, 0, 0], 0.98, 0.055, strap)
    k.both(() => k.at({ pos: [0.42, 0.02, 0.9], rot: [0, 25, 0] }, () => {
      k.plate(PAD.map(([x, y]): V2 => [x * 1.12, y * 1.16]), 0.07, piping, { round: 0.04 })
      k.ball([0, 0, 0.03], [0.53, 0.4, 0.12], satin)
    }))
    k.ball([0, 0.02, 0.98], [0.2, 0.2, 0.08], strap)
  })
}

export const OUTFITS_FROST: Outfit[] = [
  {
    // Visiting Hat, Summer Coat
    ids: ['erminkle', 'erminence', 'rimeregent', 'stoatiletto'], wear: visitingHat,
    skin: {
      '#c98b5e': '#94502c', '#eef3fb': '#fdebcb', '#8fd6f2': '#4fbf8f', '#e2f9ff': '#c4f3d6', '#2d2745': '#4a2620', '#cfe0f8': '#f0cf98',
      '#4f7fd6': '#3f9a78', '#8db4f0': '#a9e0bd', '#4a6cc4': '#7a3f26', '#3c58ad': '#642f20', '#c4eefb': '#c4f3d6',
      '#33449c': '#94502c', '#cfe2f8': '#f3d6a4', '#f2f7ff': '#fdebcb', '#231a4a': '#4a2620', '#30246a': '#5e3226', '#7a63d8': '#c98a4e',
      '#a8ecff': '#7fdcab', '#f4fdff': '#e9fff2', '#5fa8e0': '#3f9a78',
    },
  },
  {
    // One Red Mitten, The Best Carpet
    ids: ['yaklet', 'shiveryak'], wear: redMitten,
    skin: {
      '#7d5a48': '#a3283a', '#9a7258': '#e0a63a', '#e2f9ff': '#fdeecb', '#8fd6f2': '#f0cf8a', '#e8c3ae': '#f2cfb4', '#efe2c8': '#f6e2b0',
      '#54404f': '#8a1f36', '#6e5462': '#d9992f', '#77809a': '#6b4a4a', '#d8cfc4': '#f0dcb0', '#c9b2ae': '#e8bfa6',
    },
  },
  {
    // Silk Sleep Mask, Red Winter
    ids: ['borealynx'], wear: sleepMask,
    skin: {
      '#3b4488': '#37313d', '#a9b6e6': '#8d8089', '#dfe6fb': '#d3c7c6', '#dff3ff': '#ffd27a',
      '#4fe3a0': '#ffd75e', '#3fd6c4': '#ffae3c', '#4fa8ee': '#ff7a38', '#9a78ee': '#ea4238', '#e47fd0': '#b8244a',
    },
  },
]
