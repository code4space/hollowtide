import { facets, noise, random, spot } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import { curve, Layer, type Point } from '../kit/layer.ts'
import { leaves, tuft } from '../kit/nature.ts'
import { sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

// Drawn in world coordinates, moved by these
export const CLIFF = { left: 1640, top: 24, width: 740, height: 292 }
const place = (points: readonly Point[]): Point[] => curve(points, 10).map(([x, y]) => [x - CLIFF.left, y - CLIFF.top])

const OUTSIDE = place([[1650, 316], [1654, 282], [1676, 262], [1680, 226], [1694, 214], [1696, 166], [1716, 150], [1724, 104], [1768, 92], [1786, 68], [1860, 62], [1900, 44], [1990, 40], [2060, 54], [2140, 50], [2200, 72], [2262, 78], [2288, 112], [2322, 126], [2330, 186], [2350, 206], [2354, 262], [2372, 278], [2376, 316]])
const OPENING = place([[1744, 316], [1752, 252], [1772, 196], [1812, 158], [1880, 136], [1980, 124], [2090, 130], [2184, 146], [2246, 178], [2282, 228], [2296, 280], [2298, 316]])
const WINDOW = place([[2086, 236], [2094, 214], [2084, 196], [2106, 182], [2116, 164], [2146, 158], [2166, 170], [2192, 172], [2206, 196], [2200, 216], [2214, 234], [2188, 246], [2150, 242], [2120, 250], [2086, 236]])

const mask = (points: readonly Point[]) => {
  const layer = new Layer(CLIFF.width, CLIFF.height)
  layer.poly(points, [0, 0, 0])
  return layer
}
const [body, hollow, hole] = [mask(OUTSIDE), mask(OPENING), mask(WINDOW)]
const crest = Array.from({ length: CLIFF.width }, (_, x) => { for (let y = 0; y < CLIFF.height; y++) if (body.has(x, y)) return y; return CLIFF.height })
const face = facets(13, 21, 81)
const wall = facets(22, 34, 82)
const small = facets(5, 8, 83)

// How far a point lies from the edge of a mask, up to `reach`
function rimOf(shape: Layer, x: number, y: number, reach: number) {
  for (let r = 1; r <= reach; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]] as const) if (!shape.has(x + dx, y + dy) && y + dy < CLIFF.height - 1) return r
  return reach + 1
}

function rockFace(mood: Mood, x: number, y: number) {
  const cell = face(x, y)
  const deep = y - crest[x]!
  const slope = ((crest[Math.min(CLIFF.width - 1, x + 6)] ?? 0) - (crest[Math.max(0, x - 6)] ?? 0)) / 12
  const layerLine = Math.sin((y + noise(x / 52, 1, 84) * 34) / 8.2) > 0.82 ? 0.16 : 0
  const tone = 0.68 - slope * 0.16 - deep / 640 + (cell.luck - 0.5) * 0.36 + (small(x, y).luck - 0.5) * 0.12 - (cell.edge < 0.03 ? 0.1 : 0) - layerLine
  const color = pick(mood.stone, tone)
  // Turf hangs over the top
  if (deep < 5 + noise(x / 7, 2, 85) * 13) return pick(mood.hill, 0.74 - deep * 0.035 + (spot(x, y, 86) - 0.5) * 0.24)
  return y > CLIFF.height - 24 && noise(x / 9, y / 6, 87) > 0.5 ? mix(color, mood.weed[1]!, 0.5) : color
}

function innerWall(mood: Mood, x: number, y: number) {
  const cell = wall(x, y)
  const glow = Math.max(0, 1 - Math.hypot(x + CLIFF.left - 2146, (y + CLIFF.top - 212) * 1.2) / 130)
  const mouth = Math.max(0, 1 - Math.min(x + CLIFF.left - 1746, 2300 - x - CLIFF.left) / 70)
  const strata = Math.sin((y + noise(x / 60, 1, 88) * 40) / 10) > 0.84 ? 0.1 : 0
  const tone = 0.44 + (cell.luck - 0.5) * 0.26 + (small(x, y).luck - 0.5) * 0.14 - strata + glow * 0.3
  const dark = 0.62 - glow * 0.26 - mouth * 0.22 + Math.max(0, 180 - y - CLIFF.top) / 300
  const step = Math.round((dark + (bayer(x, y) - 0.5) * 0.09) * 12) / 12
  return mix(pick(mood.stone, tone), mix(mood.ink, mood.wave[1]!, 0.22), step)
}

// Teeth of stone along the upper edge of the opening
function teeth(layer: Layer, mood: Mood) {
  const next = random('teeth')
  for (let x = 1792; x < 2262; x += 9 + next() * 20) {
    const px = Math.round(x - CLIFF.left)
    let top = 0
    while (top < CLIFF.height && !hollow.has(px, top)) top++
    const [long, wide] = [8 + next() ** 2 * 44, 3 + next() * 5]
    layer.poly([[px - wide, top - 5], [px + wide, top - 5], [px + wide * 0.2, top + long * 0.6], [px, top + long]], (sx, sy) =>
      mix(pick(mood.stone, 0.66 - (sx - px + wide) / (wide * 5) - ((sy - top) / long) * 0.2), mood.ink, 0.3 + ((sy - top) / long) * 0.16))
  }
}

const cliff = sprite('cliff', CLIFF.width, CLIFF.height, [0, 0], (layer, mood) => {
  layer.fill(0, 0, CLIFF.width - 1, CLIFF.height - 1, (x, y) => {
    if (!body.has(x, y) || hole.has(x, y)) return undefined
    return hollow.has(x, y) ? innerWall(mood, x, y) : rockFace(mood, x, y)
  })
  layer.fill(0, 0, CLIFF.width - 1, CLIFF.height - 1, (x, y) => {
    if (!layer.has(x, y)) return undefined
    if (hollow.has(x, y)) {
      if (rimOf(hole, x, y, 0) === 0) return undefined
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0]].some(([dx, dy]) => hole.has(x + dx!, y + dy!))
      return near ? mix(layer.color(x, y), mood.rim, 0.5) : undefined
    }
    // The cut edge of the rock, bright then dark
    const near = [1, 2, 3].find((r) => hollow.has(x + r, y) || hollow.has(x - r, y) || hollow.has(x, y + r))
    return near ? mix(layer.color(x, y), near === 1 ? mood.ink : mood.rim, near === 1 ? 0.5 : 0.36) : undefined
  })
  teeth(layer, mood)
  const next = random('cliff top')
  for (let i = 0; i < 26; i++) {
    const x = 70 + next() * 600
    tuft(layer, x, crest[Math.round(x)]! + 3, 6 + next() * 9, i % 3 ? mood.weed : mood.bush, `top${i}`, (next() - 0.5) * 5)
  }
  leaves(layer, [{ x: 150, y: 42, r: 13, flat: 0.8 }, { x: 168, y: 37, r: 15, flat: 0.8 }, { x: 186, y: 40, r: 11, flat: 0.8 }], mood.bush, 'top bush')
  leaves(layer, [{ x: 556, y: 40, r: 12, flat: 0.8 }, { x: 572, y: 46, r: 11, flat: 0.8 }], mood.bush, 'top bush b')
  // Roots that came through the ceiling
  for (const [x, long] of [[352, 40], [368, 26], [480, 34]] as const) {
    let top = 0
    while (!hollow.has(x, top)) top++
    layer.line(curve([[x, top - 4], [x + 3, top + long * 0.5], [x - 2, top + long]], 6), mix(mood.wood[1]!, mood.ink, 0.3), (t) => 2.4 - t * 1.6)
  }
})

export const CLIFFS = [cliff]
