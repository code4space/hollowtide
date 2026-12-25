import type { Outfit } from '../kit/outfit.ts'
import { paint, tint, wave, type Pose, type Rig } from '../kit/rig.ts'

const wool = paint('#9aa0ad', { grain: 0.22 }, ([, y]) => (Math.floor(y * 6 + 12) % 3 === 0 ? woolDark : null))
const woolDark = paint('#6f7686', { grain: 0.22 })
const woolPale = paint('#c9ced8', { grain: 0.2 })
const LOOPS = [[-0.84, 0.86, 3, 5, wool], [-1.0, 0.98, -4, 2, woolDark], [-1.17, 0.95, 5, -3, wool], [-1.33, 0.86, -3, -4, woolPale]] as const
const scarfEnd = (k: Rig, length: number) => {
  k.plate([[-0.2, 0.1], [0.2, 0.1], [0.23, -length], [-0.23, -length]], 0.12, knitted, { round: 0.05 })
  for (const x of [-0.17, -0.06, 0.06, 0.17]) k.limb([x, -length, 0], [x * 1.15, -length - 0.18, 0], 0.045, 0.03, woolPale)
}
const knitted = paint('#9aa0ad', { grain: 0.22 }, ([, y]) => (Math.floor(y * 5 + 20) % 3 === 0 ? woolDark : Math.floor(y * 5 + 20) % 3 === 1 ? null : woolPale))
// Four times round, and still an end left over
const longScarf = (k: Rig, p: Pose) => {
  for (const [y, radius, x, z, yarn] of LOOPS) k.ring([0, y, 0.02], radius, 0.13, yarn, [x, 0, z])
  k.at({ pos: [-0.36, -1.08, 0.94], rot: [-12 - p.sleep * 62 - p.rest * 40 - p.sad * 30 + wave(p, 3), -18, -5 + wave(p, 4, 0.2)] }, () => scarfEnd(k, 0.88 - (p.sleep + p.sad) * 0.2 - p.strike * 0.12))
  k.at({ pos: [0.4, -1.06, -0.86], rot: [16 + p.walk * 26 + wave(p, 4, 0.3), 160, 6] }, () => scarfEnd(k, 0.8))
}

const partyPaper = paint('#ff8fb8', {}, ([x, y, z]) => (((Math.atan2(x, z) / (Math.PI * 2)) * 4 + y * 2.2 + 9) % 1 < 0.5 ? partyStripe : null))
const partyStripe = paint('#fff6e0')
const bobbleWool = paint('#5fd0c8', { grain: 0.24 })
// Ready for guests, some time ago
const partyHat = (k: Rig, p: Pose) => k.at({ pos: [0.5, 0.62, -0.06], rot: [-8, 0, -24 + wave(p, 3) - p.sad * 14] }, () => {
  k.limb([0, 0.1, 0], [0, 1.24, 0], 0.46, 0.06, partyPaper)
  around(8, (h) => k.ball([Math.sin(h) * 0.44, 0.02, Math.cos(h) * 0.44], 0.1, bobbleWool))
  k.ball([0, 1.32, 0], 0.19, bobbleWool)
})
const around = (count: number, build: (angle: number) => void) => {
  for (let i = 0; i < count; i++) build((i / count) * Math.PI * 2)
}

const cord = paint('#ead9b0', { grain: 0.2 })
const corkFloat = paint('#c98f55', { grain: 0.22 }, ([, y]) => (Math.abs(y) < 0.14 ? cord : null))
const markedFloat = paint('#e2574a', { grain: 0.1 }, ([, y]) => (Math.abs(y) < 0.3 ? partyStripe : null))
// Something to hold on to
const corkCollar = (k: Rig, p: Pose) => k.at({ pos: [0, -0.98, -0.72], rot: [38 + p.joy * wave(p, 8), 0, wave(p, 3)] }, () => {
  k.ring([0, 0, 0], 1.24, 0.12, cord)
  around(9, (h) => {
    const marked = Math.round((h / (Math.PI * 2)) * 9) % 3 === 0
    k.at({ pos: [Math.sin(h) * 1.28, -0.06, Math.cos(h) * 1.28], rot: [0, (h * 180) / Math.PI, 0] }, () => k.ball([0, 0, 0.06], [0.34, 0.36, 0.28], marked ? markedFloat : corkFloat, [0, 0, 90]))
  })
})

export const OUTFITS_GLOOM: Outfit[] = [
  {
    ids: ['mopewing', 'dolemoth', 'requimoth', 'lullamoth'],
    wear: longScarf,
    skin: {
      '#5f4fa6': '#c47a32', '#b9a7ea': '#ffdc7a', '#a796cc': '#f0bf6c', '#ecdff6': '#fff1cf', '#7f6fb8': '#e8a94e', '#dccbf2': '#e2a24a', '#ffe7a3': '#ffc53d',
      '#6d5fb0': '#c98236', '#a99ad8': '#ffdf8a', [tint('#ecdff6', '#6a5c9e', 0.3)]: '#f2d29a', [tint('#ecdff6', '#6a5c9e', 0.52)]: '#dcae6c',
      '#d9ccf0': '#fff0c2', '#8c7cc0': '#e9b256', '#3d3372': '#8a4a20', '#54469a': '#b56c2a', '#8778c4': '#f3c76a',
      '#352a63': '#6b3418', '#8f62e6': '#e08a2e', '#5f6fdc': '#c4682a', '#4fb0bd': '#ffd867', '#ec86b0': '#ffb347', '#ffd070': '#fff0a0',
      '#f3ebe2': '#fff0cf', '#fbf5ee': '#fff8e2', '#a58fd6': '#dc9a44', '#e2b457': '#c9813a',
      '#4a45a0': '#a85e26', '#3d3a8c': '#9a5424', '#6a55b8': '#c47a32', '#b070c0': '#e8a94e', '#f0a0a0': '#ffd35e', '#5c52b0': '#d08a3c', '#a48fdc': '#eeb95c', '#7d68c0': '#c47a32', '#ffd9a0': '#ffe27a', '#2c2360': '#4a2412',
    },
  },
  {
    ids: ['lurelet', 'anglurk'],
    wear: partyHat,
    skin: {
      '#7d4a84': '#cf3a30', '#643a70': '#b32c2c', '#5c3368': '#7f1a26', '#eab7a4': '#ffd079', '#e3a798': '#ffc766', '#c0628e': '#ffb62e', '#3a1738': '#4a1020',
      '#d7a144': '#ffcf45', '#d9447a': '#ff7a2e', '#d9ff8a': '#ffd24a',
    },
  },
  {
    ids: ['hollowulf'],
    wear: corkCollar,
    skin: { '#bba791': '#e09a3e', '#80697a': '#a35c26', '#d8c8b2': '#fffdf4' },
  },
]
