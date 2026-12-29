import type { Outfit } from '../kit/outfit.ts'
import { around } from '../kit/poses.ts'
import { paint, wave, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2

const poppy = paint('#e8433a', { shade: '#7a1a3a' })
const poppyHeart = paint('#2a1c30')
const cornflower = paint('#4f74e0', { shade: '#2a2a80' })
const cornflowerHeart = paint('#c9b4ff')
const wreathLeaf = paint('#6f9c3e', { grain: 0.08, shade: '#2c4a3a' })
const ripe = paint('#f0c04c', { gloss: 0.2, shade: '#8a4a2a' }, ([, y]) => (Math.sin(y * 26) > 0.6 ? wreathLeaf : null))

function bloom(k: Rig, kind: number, size: number) {
  if (kind === 2) {
    for (const x of [-0.06, 0.06]) k.limb([x, 0, 0], [x * 2.4, 0.42 * size, 0.1], 0.09, 0.03, ripe)
    return
  }
  const [petal, heart, petals, long] = kind ? [cornflower, cornflowerHeart, 7, 0.17] as const : [poppy, poppyHeart, 4, 0.2] as const
  around(petals, (turn) => k.at({ rot: [90, 0, 0] }, () => k.at({ rot: [0, turn, 0] }, () => k.ball([0, 0.04, 0.14 * size], [(kind ? 0.075 : 0.17) * size, 0.06, long * size], petal, [-18, 0, 0]))))
  k.ball([0, 0, 0.08], 0.09 * size, heart)
}

// Harvest wreath, a little crooked
const harvestWreath: Outfit['wear'] = (k, p) => {
  k.at({ pos: [0, 0.56, -0.04], rot: [-6, 0, 7 + wave(p, 1.5, 0.3)] }, () => {
    k.ring([0, 0, 0], 0.84, 0.1, wreathLeaf)
    const sprigs = 11
    for (let i = 0; i < sprigs; i++) {
      const turn = (i / sprigs) * 360
      const angle = (turn / 360) * TAU
      k.at({ pos: [Math.sin(angle) * 0.86, 0.06, Math.cos(angle) * 0.86], rot: [0, turn, 0] }, () => k.at({ rot: [-32, 0, 0] }, () => bloom(k, i % 3, i % 3 === 0 ? 1.15 : 1)))
    }
  })
}

const cushionRed = paint('#c8365a', { shade: '#4a1840', gloss: 0.1 })
const cushionPiping = paint('#f2c14e', { gloss: 0.4 })

// Somebody always wants to sit there
const guestCushion: Outfit['wear'] = (k, p) => {
  k.at({ pos: [0, 1.1, -0.06], rot: [-5, 38, wave(p, 1.5, 0.2)] }, () => {
    k.box([0, 0, 0], [0.7, 0.3, 0.7], 0.29, cushionRed)
    k.box([0, 0, 0], [0.75, 0.05, 0.75], 0.04, cushionPiping)
    k.ball([0, 0.3, 0], [0.1, 0.05, 0.1], cushionPiping)
    around(4, (turn) => k.at({ rot: [0, turn + 45, 0] }, () => {
      k.ball([0, -0.02, 0.96], 0.09, cushionPiping)
      k.cone([0, -0.36 + wave(p, 0.03, turn / 360), 1.02], [0, -0.04, 0.97], 0.13, cushionPiping)
    }))
  })
}

export const OUTFITS_SHORES_A: Outfit[] = [
  {
    ids: ['crumbino', 'rotinoo'],
    wear: harvestWreath,
    // Night batch
    skin: {
      '#b8692f': '#4a4663', '#7d3f24': '#24203c', '#c97a38': '#5c587a', '#f6dca4': '#cfc9e6', '#fff6e6': '#dfe6ff', '#e9b678': '#76729a',
      '#7d3a1e': '#c3cbe6', '#5c2818': '#8f9ac4', '#b5682f': '#eef2ff', '#6a3228': '#1c1830', '#f0c04c': '#dfe6ff', '#d3942f': '#a4afd8', '#d9ad5a': '#8f9ac4', '#c4895a': '#9aa3cc',
      '#a8431f': '#2c4fa8', '#e8661f': '#3f86e8', '#ff9430': '#62b8ff', '#ffc552': '#9fe0ff', '#fff0b4': '#eefcff', '#ffe9bd': '#fff6d8',
      '#f3cf8c': '#a8a2cc',
      '#f2d9aa': '#8d88ad', '#d18f4c': '#e6ebff', '#fbf8ee': '#34418f', '#4f7cc4': '#ffd977', '#f0a08a': '#c9a0d8',
    },
  },
  {
    ids: ['capybarrow'],
    wear: guestCushion,
    // Heather moor
    skin: {
      '#a9713f': '#e6dccb', '#c99a62': '#fff8ea', '#6f4430': '#9a86a6', '#8a5a3a': '#cdbdb8', '#4a2a34': '#6a5470', '#4a2a30': '#6a5470', '#3a2030': '#6a5470',
      '#6fa544': '#9a64c0', '#4c7f3a': '#5f3f92', '#93c455': '#dc9be8', '#fff8dc': '#ffd0f0', '#7ab648': '#b06fd0',
      '#7a4a34': '#3f5a86', '#3f8f7a': '#e0a03c', '#8a5a34': '#c85a4a', '#7c8ea8': '#fff4e0', '#f08a4c': '#f2a0b8', '#ff9fb8': '#fff2b0',
    },
  },
]
