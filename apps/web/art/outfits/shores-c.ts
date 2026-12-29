import { scale, type V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

// These four hang on the body: radius 1 is the trunk, not the head

// Keeps its shape on a squashed body
function hung(k: Rig, pos: V3, size: number, build: () => void) {
  const m = k.head!
  const [x, y, z] = [0, 1, 2].map((axis) => Math.hypot(m[axis]!, m[axis + 4]!, m[axis + 8]!)) as V3
  const even = Math.cbrt(x * y * z) * size
  k.at({ pos, scale: [even / x, even / y, even / z] }, build)
}

const loop = (count: number, [across, along]: [V3, V3], square: number): V3[] => Array.from({ length: count + 1 }, (_, i): V3 => {
  const angle = (i / count) * Math.PI * 2
  const way = [0, 1, 2].map((axis) => Math.cos(angle) * across[axis]! + Math.sin(angle) * along[axis]!) as V3
  return scale(way, way.reduce((sum, part) => sum + Math.abs(part) ** square, 0) ** (-1 / square))
})

const string = paint('#f6e6c4', { shade: '#7a5a6c' })
const saltGlaze = paint('#f0d9ac', { gloss: 0.7, shade: '#7a4a4c' })
const treacle = paint('#a8622f', { gloss: 0.8, shade: '#4a1f3c' })
const pine = { grain: 0.14, shade: '#12304a' }
const pineDeep = paint('#256a58', pine)
const pineCream = paint('#fdf1d6', pine)
const jacket = paint('#3f9a78', pine, ([x, y]) => {
  const zigzag = Math.abs((((x * 1.6 + 9) % 1) + 1) % 1 - 0.5) * 0.62
  if ([-0.42, 0.26].some((row) => Math.abs(y - row - zigzag) < 0.12)) return pineCream
  return Math.sin(x * 19) > 0.75 ? pineDeep : null
})

// Kept warm on behalf of somebody else
function hotWaterBottle(k: Rig, p: Pose) {
  k.tube(loop(18, [[1, 0.04, 0], [0, 0, 1]], 2).map((at) => scale(at, 1.01)), 0.05, 0.05, string)
  hung(k, [0.62, 0, 0.9], 1.3, () => k.at({ rot: [-4, 34, -14 + wave(p, 2, 0.2)] }, () => {
    k.soft(0.05, () => {
      k.ball([0, 0.24, 0], [0.26, 0.17, 0.18], saltGlaze)
      k.limb([0, 0.34, 0], [0, 0.46, 0], 0.105, 0.105, saltGlaze)
    })
    k.limb([0, 0.52, 0], [0, 0.58, 0], 0.15, 0.13, treacle)
    k.box([0, -0.14, 0], [0.33, 0.34, 0.22], 0.13, jacket)
    k.tube([[-0.24, 0.2, 0.12], [-0.1, 0.23, 0.2], [0.1, 0.23, 0.2], [0.24, 0.2, 0.12]], 0.06, 0.06, pineCream)
    // Tied like a parcel
    k.box([0, -0.02, 0], [0.35, 0.03, 0.24], 0.02, string)
    k.both(() => k.ring([0.11, 0, 0.27], 0.08, 0.034, string, [74, 0, 24]))
    k.ball([0, -0.02, 0.27], 0.055, string)
  }))
}

const clockBrass = paint('#e9ab35', { gloss: 0.8, shade: '#5c2340', contrast: 1.2 })
const clockCord = paint('#d8405a', { shade: '#4a1848' })
const numeral = paint('#4a2f5c')
// Twelve hours, and nobody to point at them
const dial = paint('#fffaf0', { gloss: 0.3, shade: '#8f86bd' }, ([x, y]) => {
  const [far, hour] = [Math.hypot(x, y), (Math.atan2(x, y) / Math.PI) * 6 + 12.5]
  if (far < 0.13) return clockBrass
  const quarter = Math.floor(hour) % 3 === 0
  return far > (quarter ? 0.52 : 0.66) && far < 0.86 && Math.abs((hour % 1) - 0.5) < (quarter ? 0.2 : 0.13) ? numeral : null
})

function clockWithoutHands(k: Rig, p: Pose) {
  k.tube(loop(20, [[0.8, -0.44, 0.42], [-0.86, 0.1, 0.46]], 2).map((at) => scale(at, 1.02)), 0.045, 0.045, clockCord)
  hung(k, [0.94, -0.44, 0.72], 1, () => k.at({ rot: [-6, 34, wave(p, 6, 0.1)] }, () => {
    k.ring([0, 0.5, 0], 0.1, 0.04, clockBrass, [90, 0, 0])
    k.limb([0, 0.34, 0], [0, 0.42, 0], 0.08, 0.06, clockBrass)
    k.ball([0, 0, 0], [0.4, 0.4, 0.15], clockBrass)
    k.ball([0, 0, 0.08], [0.33, 0.33, 0.12], dial)
    k.ring([0, 0, 0.1], 0.35, 0.05, clockBrass, [90, 0, 0])
  }))
}

const enamel = paint('#7d56b8', { gloss: 0.7, shade: '#2a1658' }, ([x, y, z]) => (z > 0.3 && Math.hypot(x * 1.1, (y - 0.5) * 1.7) < 0.62 ? (Math.hypot(x * 1.1, (y - 0.5) * 1.7) < 0.3 ? enamelMark : potLabel) : null))
const enamelMark = paint('#f0803c')
const potLabel = paint('#fff3d6')
const glue = paint('#fffdf4', { gloss: 0.9, shade: '#8a90d0' })
const brushWood = paint('#f0a24a', { gloss: 0.3, shade: '#7a2f4a' })
const ferrule = paint('#c3c9de', { gloss: 0.7 })

// Already attached to it
function potOfGlue(k: Rig, p: Pose) {
  k.tube(loop(18, [[-0.76, -0.4, 0.4], [0.6, 0.78, 0.2]], 2).map((at) => scale(at, 1.03)), 0.05, 0.05, string)
  hung(k, [-0.98, -0.44, 0.62], 1.3, () => k.at({ rot: [0, 34, wave(p, 5, 0.15)] }, () => {
    k.limb([0, -0.24, 0], [0, 0.1, 0], 0.3, 0.29, enamel)
    k.ring([0, 0.28, 0], 0.27, 0.07, glue)
    k.ball([0, 0.28, 0], [0.26, 0.05, 0.26], glue)
    for (const [angle, long] of [[-20, 0.34], [38, 0.2], [100, 0.3], [190, 0.26], [250, 0.16]] as const) k.at({ rot: [0, angle, 0] }, () => k.limb([0, 0.26, 0.31], [0, 0.26 - long, 0.33], 0.055, 0.075, glue))
    k.at({ pos: [0.04, 0.26, -0.02], rot: [-8, 0, 24] }, () => {
      k.limb([0, 0, 0], [0, 0.18, 0], 0.09, 0.08, ferrule)
      k.limb([0, 0.18, 0], [0, 0.62, 0], 0.065, 0.085, brushWood)
    })
    // The string will not come off either
    for (const [x, y, z, r] of [[0.28, 0.42, 0.06, 0.1], [0.38, 0.2, 0.2, 0.075]] as const) k.ball([x, y, z], r, glue)
  }))
}

const strandTan = paint('#c98d4c', { shade: '#5a2f50' })
// Laid by hand, three strands to the right
const goodRope = paint('#f7dfae', { shade: '#7a4a5c' }, ([x, y, z]) => ((((Math.atan2(x, z) / Math.PI + y * 2) % 1) + 1) % 1 < 0.3 ? strandTan : null))
const whipping = paint('#d8404f', { shade: '#4a1848' })

function coilOfRope(k: Rig, p: Pose) {
  const turns: [V3, V3][] = [[[0.8, -0.62, 0.1], [0.1, 0.12, 1]], [[0.8, -0.44, 0.26], [0.02, 0.24, 1]], [[0.72, -0.76, -0.06], [0.2, 0.02, 1]]]
  turns.forEach((turn, i) => {
    const line = loop(20, turn, 4).map((at) => scale(at, 1.06 + i * 0.03 + wave(p, 0.006, i * 0.2)))
    k.tube(line, 0.085, 0.085, goodRope)
    k.tube(line.slice(1, 3), 0.11, 0.11, whipping)
  })
}

export const OUTFITS_SHORES_C: Outfit[] = [
  {
    // Picture Postcard
    ids: ['aspicle', 'cobrrra'],
    wear: hotWaterBottle,
    skin: {
      '#7cc7dc': '#ff8a68', '#4f93bd': '#e05a58', '#e9f7ee': '#ffe39a', '#f4fbff': '#ffd98a', '#2f5fd0': '#d92f58', '#c8f26a': '#ffd34f', '#f28fae': '#ff5f6c',
      '#8a3a86': '#2aa7b8', '#6a2a72': '#1c7f9c', '#fdf3e6': '#fff8e8', '#d9c0c6': '#5fd0cc', '#96d4e4': '#ff9f78', '#5b9fc6': '#ffd27a', '#e3f6ff': '#fff0d0',
      '#fbeed8': '#fff8e8', '#f0b43c': '#fff8e8', '#a63c82': '#2fb8bc', '#7d2a68': '#1c8a9c',
    },
  },
  {
    // Hundred Patches
    ids: ['chinchillow', 'eiderdowager'],
    wear: clockWithoutHands,
    skin: {
      '#b9b2d9': '#e0a3a4', '#8f86bd': '#93a878', '#fbf4f0': '#fff4dc', '#d9cfe8': '#f0c9b4', '#256a80': '#c8323f', '#3a8a9c': '#d99a2e', '#1b4a66': '#8a2438',
      '#f0b94a': '#c8323f', '#8a5530': '#fff4dc', '#f2a9bd': '#e8bc58', '#fdf6ea': '#fff4dc', '#fff2cf': '#fffaf0',
    },
  },
  {
    // Mended in Gold
    ids: ['waddlet', 'mallardroit'],
    wear: potOfGlue,
    skin: {
      '#9a6238': '#dfe6f2', '#f08a3c': '#e9b13c', '#b8562e': '#a86a2a', '#f28b3a': '#e9b13c', '#3f73d6': '#5f86d8', '#e23d42': '#f4f1ea', '#3a2c4a': '#b9822e',
      '#cf2f4c': '#5f86d8', '#5fc3ea': '#fbf8f2', '#2f2a44': '#c9d3e8', '#f5cb45': '#e9b13c', '#4668e0': '#e9b13c',
    },
  },
  {
    // Honey Light
    ids: ['jouley', 'wombattery'],
    wear: coilOfRope,
    skin: {
      '#94708a': '#f0bc52', '#6d4c70': '#c07a30', '#f4bc3e': '#ec7a1e', '#bfeaf0': '#c9601c', '#f4cfae': '#fff0c4', '#4a2850': '#5a2a2c', '#b9782e': '#4fae94', '#3a2c54': '#4fae94', '#1f8f93': '#2f8f7c', '#3b2350': '#5a2a2c',
      '#ffec5c': '#ffc23c', '#a9a6cf': '#8fc4b0', '#f0a05a': '#2f8f7c',
    },
  },
]
