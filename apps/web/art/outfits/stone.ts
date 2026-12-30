import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

const inked = paint('#4f86a8')
const seaTint = paint('#a9d3da')
const route = paint('#d2473f')
const coast = (x: number) => 0.42 + Math.sin(x * 5) * 0.09 + Math.sin(x * 11) * 0.04
// Land, water and the rhumb lines of an old chart
const chart = paint('#f4e6c1', { grain: 0.05 }, ([x, y]) => {
  if (Math.abs(y - coast(x)) < 0.03) return inked
  if (x > 0.12 && Math.abs(y - 0.24 - x * 0.5) < 0.024 && (x * 7) % 1 < 0.6) return route
  return y < coast(x) - 0.03 && y > 0.12 ? seaTint : null
})
const chartFold = paint('#e3cd9c', { grain: 0.05 }, ([x, y]) => (Math.abs(y - 0.3) < 0.02 || Math.abs((x * 3) % 1) < 0.07 ? inked : null))
const SAIL: V2[] = [[-1.18, 0], [0, 1.16], [1.18, 0]]
const TURN_UP: V2[] = [[-1.34, 0], [1.34, 0], [1.12, 0.32], [-1.12, 0.32]]

function chartHat(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.56, 0], rot: [-5, 0, -4 + wave(p, 1.5, 0.2)] }, () => {
    k.plate(SAIL, 0.06, chart, { pos: [0, 0.04, 0.56], rot: [-26, 0, 0] })
    k.plate(SAIL, 0.06, chart, { pos: [0, 0.04, -0.56], rot: [26, 0, 0] })
    k.plate(TURN_UP, 0.06, chartFold, { pos: [0, -0.06, 0.72], rot: [10, 0, 0] })
    k.plate(TURN_UP, 0.06, chartFold, { pos: [0, -0.06, -0.72], rot: [-10, 0, 0] })
    k.both(() => k.plate([[-0.72, 0], [0.72, 0], [0, 0.3]], 0.06, chartFold, { pos: [1.1, -0.04, 0], rot: [0, 90, 0] }))
    // North is at the front
    k.plate([[0, 0.34], [0.13, -0.06], [0, 0.02], [-0.13, -0.06]], 0.05, route, { pos: [0, 0.16, 0.84], rot: [10, 0, 0] })
  })
}

const pencilRed = paint('#d8362f', { gloss: 0.3, shade: '#5c1238' })
const bareWood = paint('#f0cf98')
const lead = paint('#3a3a4c', { gloss: 0.4 })
const ferrule = paint('#c9ced8', { gloss: 0.6 })
function foremansPencil(k: Rig, p: Pose) {
  k.at({ pos: [1.04, 0.36, 0.34], rot: [-20 + wave(p, 2, 0.2), -14, 8] }, () => {
    k.box([0, 0, 0], [0.08, 0.13, 0.78], 0.03, pencilRed)
    k.box([0, 0, -0.84], [0.085, 0.135, 0.09], 0.03, ferrule)
    k.limb([0, 0, 0.76], [0, 0, 0.98], 0.12, 0.07, bareWood)
    k.cone([0, 0, 0.97], [0, 0, 1.14], 0.07, lead)
  })
}

const twig = paint('#a57a4a', { grain: 0.25 }, ([x, y, z]) => (Math.sin(x * 17 + y * 9) * Math.sin(z * 15 - y * 12) > 0.3 ? twigDark : null))
const twigDark = paint('#6f4c34', { grain: 0.2 })
const straw = paint('#e2c27a')
const wren = paint('#5a9fc4')
const wrenDark = paint('#3b6f9c')
const wrenBib = paint('#fbe7c4')
const bill = paint('#f0a33c')
function borrowedNest(k: Rig, p: Pose) {
  k.at({ pos: [0.04, 0.94, -0.04], rot: [0, 12, -3] }, () => {
    k.ball([0, 0.02, 0], [0.66, 0.24, 0.62], twig)
    k.ring([0, 0.16, 0], 0.54, 0.13, twig)
    const loose: [V3, V3, boolean][] = [[[-0.7, 0.02, 0.3], [0.1, 0.24, 0.72], false], [[0.3, 0.06, 0.66], [0.86, 0.3, 0.1], true], [[-0.86, 0.26, -0.1], [-0.4, 0.0, 0.52], true], [[0.5, 0.2, -0.6], [0.84, -0.04, 0.3], false], [[-0.3, 0.02, 0.68], [0.5, 0.04, 0.6], true]]
    for (const [from, to, dry] of loose) k.limb(from, to, 0.035, 0.028, dry ? straw : twigDark)
    const bob = wave(p, 0.03, 0.3)
    k.at({ pos: [0, 0.34 + bob, 0], rot: [0, -8, 0] }, () => {
      k.ball([0, 0, -0.04], [0.28, 0.26, 0.34], wren)
      k.ball([0, -0.02, 0.12], [0.22, 0.2, 0.22], wrenBib)
      k.ball([0, 0.3, 0.12], 0.22, wren)
      k.cone([0, 0.28, 0.3], [0, 0.25, 0.52], 0.07, bill)
      k.plate([[-0.1, 0], [0.1, 0], [0.13, 0.42], [-0.13, 0.42]], 0.05, wrenDark, { pos: [0, 0.06, -0.3], rot: [-48, 0, 0] })
      k.both(() => {
        k.eye([0.12, 0.34, 0.29], [0.6, 0, 1], 0.055, { style: 'dot' })
        k.ball([0.25, 0.02, -0.08], [0.07, 0.16, 0.24], wrenDark, [-14, 0, 0])
      })
    })
  })
}

export const OUTFITS_STONE: Outfit[] = [
  {
    // Chart Hat, Sea Mark
    ids: ['cairnlet', 'cairnox', 'dolmenace', 'mosshenge'], wear: chartHat,
    skin: {
      '#a3968a': '#f7f2e8', '#6f6878': '#cf3b3a', '#c2a98c': '#f1e6d4', '#efe2cf': '#fffaf0', '#7f9f4a': '#4fa08c', '#5f8248': '#2f7a72',
      '#8a5f45': '#f7f2e8', '#5f4038': '#cf3b3a', '#d8bb82': '#e8dcc0', '#8c8296': '#cf3b3a', '#8b8494': '#f7f2e8', '#d98a76': '#f0a090',
      '#c9b195': '#f7f2e8', '#a89b8e': '#cf3b3a', '#a3bd55': '#6fbda4', '#557a44': '#2f7a72',
    },
  },
  {
    // Foreman's Pencil, Copper Tooth
    ids: ['quarrat', 'cragnaw'], wear: foremansPencil,
    skin: {
      '#cf9a5f': '#6c84ac', '#f3dfba': '#fbfaf4', '#a87048': '#566d98', '#e79a86': '#e6b4bc', '#c97a68': '#b9c2d6', '#96504e': '#7e8bab',
      '#7c8494': '#4b5674', '#6d6474': '#3f4a68', '#8a5a58': '#4d5878', '#6f6878': '#39435f',
    },
  },
  {
    // Borrowed Nest, Cold Tea
    ids: ['amethowl'], wear: borrowedNest,
    skin: {
      '#7c86a0': '#a87650', '#5b627e': '#6f4830', '#efe4ee': '#fbeccb', '#a45fe0': '#ec962c', '#d6a4ff': '#ffd98a', '#6b35b0': '#a8541c', '#43227c': '#4c2616',
      '#f3d4ff': '#fff2c0', '#c78bf5': '#ffc659', '#98a2b8': '#f0dcb4', '#6a7390': '#8a5a3a', '#d99a3c': '#5a3626', '#efe2cf': '#fbeccb',
    },
  },
]
