import { random } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import type { Ball } from '../kit/nature.ts'
import { piece } from '../title/sheet.ts'
import { foliage } from './foliage.ts'
import { BARK, CAP, HOLLOW, INK, LEAF, LIGHT, MOSS } from './palette.ts'
import { strand, type Strand } from './strand.ts'

// The old charm tree. Everything is placed around the spot where a driftkin stands.
const [W, H] = [560, 420]
const [CX, CY] = [280, 384]
// Heights above the ground are drawn a little lower than written
const at = ([x, y]: Point): Point => [CX + x, CY + (y < 0 ? y * 0.86 : y)]

const strands = (list: readonly Strand[]) => list.map((item) => ({ ...item, path: item.path.map(at) }))

const BEHIND = strands([
  { path: [[-40, -150], [-70, -196], [-130, -222], [-206, -232], [-268, -254]], girth: [20, 16, 11, 7, 3], seed: 21, shade: 0.12, moss: 0.4 },
  { path: [[44, -150], [78, -200], [140, -220], [212, -226], [272, -246]], girth: [20, 16, 11, 7, 3], seed: 22, shade: 0.16, moss: 0.4 },
  { path: [[0, -150], [-10, -210], [-40, -270], [-60, -340]], girth: [26, 20, 14, 9], seed: 23, shade: 0.14 },
  { path: [[14, -150], [34, -214], [60, -280], [64, -350]], girth: [24, 18, 12, 8], seed: 24, shade: 0.18 },
])
const LEFT = strands([
  { path: [[-184, -2], [-150, -14], [-104, -26], [-76, -62], [-62, -120], [-52, -176]], girth: [2, 6, 11, 15, 17, 18], seed: 1, shade: 0.12, moss: 0.5 },
  { path: [[-128, 12], [-108, 0], [-88, -20], [-74, -58], [-58, -112], [-40, -190]], girth: [2, 6, 10, 13, 15, 16], seed: 2, shade: 0.04, moss: 0.35 },
  { path: [[-88, 8], [-76, -8], [-66, -36], [-60, -76], [-44, -118], [-18, -176]], girth: [3, 8, 10, 10, 13, 16], seed: 3, moss: 0.2 },
  { path: [[-58, 4], [-55, -14], [-51, -46], [-47, -82], [-30, -112], [2, -138], [18, -190]], girth: [3, 6, 6.5, 7, 9, 11, 13], seed: 4, shade: -0.03 },
])
const RIGHT = strands([
  { path: [[190, 0], [152, -12], [108, -24], [82, -62], [68, -122], [60, -180]], girth: [2, 6, 11, 15, 17, 18], seed: 5, shade: 0.22, moss: 0.5 },
  { path: [[136, 14], [112, 2], [92, -18], [76, -60], [62, -114], [46, -190]], girth: [2, 6, 10, 13, 15, 16], seed: 6, shade: 0.14, moss: 0.3 },
  { path: [[92, 6], [80, -8], [68, -34], [61, -76], [46, -116], [22, -178]], girth: [3, 7, 10, 10, 13, 15], seed: 7, shade: 0.08, moss: 0.2 },
  { path: [[62, 2], [57, -16], [52, -46], [48, -82], [32, -110], [4, -132], [-16, -184]], girth: [3, 6, 6.5, 7, 9, 11, 12], seed: 8, shade: 0.06 },
])

const OPENING: Point[] = curve([[-54, 0], [-52, -40], [-46, -78], [-28, -106], [0, -120], [28, -106], [46, -78], [52, -40], [54, 0]], 10)
const hollow = (layer: Layer) =>
  layer.poly([...OPENING.map(at)], (x, y) => {
    const [dx, dy] = [x - CX, y - CY]
    const depth = Math.hypot(dx / 52, (dy + 44) / 70)
    return HOLLOW[Math.min(3, Math.max(0, Math.floor((depth - 0.35) * 3.4 + (bayer(x, y) - 0.5) * 0.9)))]
  })

const RING = 13
const [SX, SY] = [2, -152]
// Cut into the bark a long time ago
const SPIRAL: Point[] = Array.from({ length: 74 }, (_, i): Point => {
  const [angle, reach] = [i / 5.6, 1.6 + i * 0.158]
  return [SX + Math.cos(angle) * reach, SY + Math.sin(angle) * reach * 1.06]
})
function carving(layer: Layer) {
  layer.ellipse(...at([SX, SY]), RING + 5, RING + 6, (x, y) => mix(layer.color(x, y), BARK[1]!, 0.52))
  layer.ellipse(...at([SX, SY]), RING + 3, RING + 4, (x, y) => mix(layer.color(x, y), BARK[4]!, 0.5))
  layer.line(SPIRAL.map(([x, y]) => at([x + 1, y + 1])), BARK[7]!, 1)
  layer.line(SPIRAL.map(at), BARK[0]!, 1.6)
}

function mushrooms(layer: Layer, spots: readonly (readonly [number, number, number])[]) {
  for (const [x, y, size] of spots) {
    const [px, py] = at([x, y])
    layer.rect(px - 1, py - size, Math.max(1, size / 2.4), size, CAP[3]!)
    layer.ellipse(px, py - size, size, size * 0.62, (qx, qy) => (qy > py - size + size * 0.2 ? undefined : pick(CAP, 0.78 - (qx - px) / size * 0.3 - (qy - py + size) / size * 0.3)))
    layer.dot(px - size * 0.4, py - size - size * 0.3, CAP[4]!)
  }
}
const CAPS = [[-116, -20, 5], [-108, -16, 3], [-124, -14, 3.4], [98, -18, 5], [106, -13, 3.4], [-70, -86, 4], [-76, -78, 3], [72, -96, 4], [79, -88, 3], [70, -84, 2.6]] as const

// Night gathers under the crown, the sky glows on the left flank
const dusk = (layer: Layer) => layer.each((color, x, y) => {
  const [dx, dy] = [x - CX, y - CY]
  const high = Math.max(0, Math.min(1, (-dy - 130) / 110))
  const glow = dy > -112 && dx < -30 ? 0.12 * Math.max(0, 1 - Math.abs(dx + 90) / 90) : 0
  const cool = mix(color, INK, (Math.round(high * 5) / 5) * 0.6)
  return glow ? mix(cool, LIGHT, glow) : cool
})

const behind = piece('tree-back', W, H, [CX, CY], (layer) => {
  for (const item of BEHIND) strand(layer, item, BARK, MOSS)
  dusk(layer)
  hollow(layer)
})
const SPIRAL_AT = SPIRAL.map((point): Point => { const [x, y] = at(point); return [x - CX, y - CY] })
// Drawn over whoever waits in the hollow
const front = piece('tree', W, H, [CX, CY], (layer) => {
  for (let i = 0; i < 4; i++) {
    strand(layer, LEFT[i]!, BARK, MOSS)
    strand(layer, RIGHT[i]!, BARK, MOSS)
  }
  dusk(layer)
  carving(layer)
  mushrooms(layer, CAPS)
}, { spiral: SPIRAL_AT, caps: CAPS.map(([x, y, size]): Point => [x, y * 0.86 - size]) })

// Leaves over everything, dark enough to read against
const CROWN = { width: 820, height: 300, x: 410, y: 300 }
// High over the sea on both sides, low at the rims
const underside = (x: number) => {
  const side = Math.abs(x)
  const gap = Math.exp(-(((side - 158) / 46) ** 2)) * -34
  return 138 + Math.max(0, 1 - side / 96) * 20 - Math.max(0, side - 220) * 0.42 - gap + Math.sin(x / 29) * 6 + Math.sin(x / 11) * 3
}
const crown = piece('crown', CROWN.width, CROWN.height, [CROWN.x, CROWN.y], (layer) => {
  const next = random('crown')
  const row = (rise: number, step: number, r: number): Ball[] => Array.from({ length: Math.ceil(CROWN.width / step) }, (_, i) => {
    const x = -CROWN.x + i * step + (next() - 0.5) * step * 0.6
    return { x: CROWN.x + x, y: CROWN.y - underside(x) - rise - r * 0.6 + (next() - 0.5) * 8, r: r * (0.8 + next() * 0.45), flat: 0.72 }
  })
  layer.fill(0, 0, CROWN.width - 1, CROWN.height - 1, (x, y) => (y < CROWN.y - underside(x - CROWN.x) - 34 ? LEAF[0]! : undefined))
  foliage(layer, row(96, 40, 32), LEAF.slice(0, 2), 'c4')
  foliage(layer, row(60, 34, 28), LEAF.slice(0, 3), 'c3')
  foliage(layer, row(28, 28, 23), LEAF.slice(0, 5), 'c2')
  foliage(layer, row(0, 21, 15), LEAF.slice(1, 7), 'c1', { lift: 0.04 })
})

export const TREE = [behind, front, crown]
