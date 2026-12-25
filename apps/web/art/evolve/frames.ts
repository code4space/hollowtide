import { hex, type RGB } from '../kit/color.ts'
import { noise, spot } from '../scenes/kit/chance.ts'
import { mix, pick, spread, type Ramp } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'

// A tile: lintel with star sockets, window, plate for name and rarity
export const TILE = { width: 56, height: 79, window: { x: 4, y: 8, size: 48 }, plate: { y: 57, height: 19 } }
const INK = hex('#17142e')

interface Material { body: Ramp; plate: Ramp; nail: Ramp; grain: 'wood' | 'hammered' | 'glaze' | 'night'; trim?: (layer: Layer, body: Ramp, nail: Ramp) => void }

const GOLD = spread(5, '#4a2a0c', '#8a5518', '#d8942d', '#ffcf73', '#fff6cf')
const SILVER = spread(5, '#3b3a5c', '#6f7296', '#a9b0c9', '#dfe5ef', '#ffffff')
const IRON = spread(5, '#17142e', '#322f4e', '#5a5878', '#9a9ab4', '#dcdce6')

const corners = (layer: Layer, rows: readonly string[], inks: Record<string, RGB>) => {
  const { width, height } = TILE
  const size = rows.length
  for (const [right, low] of [[false, false], [true, false], [false, true], [true, true]] as const) rows.forEach((row, y) => [...row].forEach((letter, x) => {
    const ink = inks[letter]
    if (ink) layer.dot(right ? width - 1 - x : x, low ? height - 1 - y : y, ink)
  }))
  return size
}
const bracket = (layer: Layer, metal: Ramp) => corners(layer, ['iiiiiii.', 'iabbbci.', 'ibcccdi.', 'ibciiii.', 'ibci....', 'icdi....', 'iiii....'], { i: INK, a: metal[4]!, b: metal[3]!, c: metal[2]!, d: metal[1]! })
const studs = (layer: Layer, metal: Ramp) => {
  for (const y of [12, 32, 52]) for (const x of [1, TILE.width - 3]) {
    layer.dot(x, y, metal[4]!)
    layer.dot(x + 1, y, metal[2]!)
    layer.dot(x, y + 1, metal[2]!)
    layer.dot(x + 1, y + 1, metal[0]!)
  }
}

const MATERIALS: Record<number, Material> = {
  // Driftwood
  1: { body: spread(6, '#5a4b4a', '#7c6a62', '#9c8a78', '#b9a88f', '#d4c6a8', '#ece2c6'), plate: spread(3, '#a4947a', '#cbbd9d', '#e6dbbd'), nail: IRON, grain: 'wood' },
  // Slate with iron nails
  2: { body: spread(6, '#33455e', '#4c6680', '#6c8a9d', '#8facb6', '#b4cbcd', '#dbe8e2'), plate: spread(3, '#7f9ca8', '#adc6ca', '#d2e2df'), nail: IRON, grain: 'hammered', trim: studs },
  // Copper gone green
  3: { body: spread(6, '#1f4a3e', '#2f6d51', '#4a9468', '#6fb97a', '#a0d796', '#d5f1bd'), plate: spread(3, '#5fa870', '#90cd8c', '#c1e8ae'), nail: spread(5, '#4a2517', '#8a4a2a', '#c87a48', '#f0b078', '#ffe2b4'), grain: 'hammered', trim: studs },
  // Blue enamel, silver corners
  4: { body: spread(6, '#1c2f6e', '#2c4b9c', '#4470cc', '#6c9bee', '#a2c6fa', '#dcecff'), plate: spread(3, '#5b88de', '#8bb2f4', '#bcd7fd'), nail: SILVER, grain: 'glaze', trim: (layer, _, nail) => bracket(layer, nail) },
  // Amethyst, silver corners
  5: { body: spread(6, '#3d1f6b', '#603294', '#8a50c0', '#b27fe6', '#d5b0f8', '#f3e0ff'), plate: spread(3, '#a26fd8', '#c79bf0', '#e4c9fb'), nail: SILVER, grain: 'glaze', trim: (layer, _, nail) => bracket(layer, nail) },
  // Brass
  6: { body: spread(6, '#5a300c', '#945a18', '#d08a26', '#f2b444', '#ffd77e', '#fff4c8'), plate: spread(3, '#e0a035', '#f7c65e', '#ffe298'), nail: spread(5, '#3d2208', '#7a2418', '#c8402c', '#ff8a5c', '#ffe0b8'), grain: 'glaze', trim: (layer, _, nail) => bracket(layer, nail) },
  // Red coral, pearls
  7: { body: spread(6, '#6b1c2c', '#a83236', '#e05848', '#f58a6c', '#ffb898', '#ffe4d0'), plate: spread(3, '#ec7a5e', '#fba486', '#ffceb4'), nail: spread(5, '#7a5a78', '#b59cb4', '#e6d6dc', '#fff6ee', '#ffffff'), grain: 'glaze', trim: (layer, _, nail) => { bracket(layer, GOLD); pearls(layer, nail) } },
  // Night glass with stars in it
  8: { body: spread(6, '#0f0c22', '#1e1a42', '#332d64', '#4f468f', '#8478cc', '#c6bdff'), plate: spread(3, '#17142e', '#211d42', '#332d5e'), nail: GOLD, grain: 'night', trim: (layer) => bracket(layer, GOLD) },
}

function pearls(layer: Layer, inks: Ramp) {
  for (const y of [20, 32, 44]) for (const x of [0, TILE.width - 4]) {
    layer.sprite(['.ii.', 'iabi', 'ibci', '.ii.'], { i: INK, a: inks[4]!, b: inks[2]!, c: inks[1]! }, x, y)
  }
}

const inWindow = (x: number, y: number) => {
  const { x: left, y: top, size } = TILE.window
  return x >= left && x < left + size && y >= top && y < top + size
}

function grainAt({ grain, nail }: Material, x: number, y: number, along: number, across: number, seed: number) {
  if (grain === 'wood') return (noise(along / 11, across * 1.4, seed) - 0.5) * 0.42
  if (grain === 'hammered') return (noise(x / 2.6, y / 2.6, seed) - 0.5) * 0.34
  if (grain === 'night') return spot(x, y, seed) > 0.95 && nail ? 0.7 : (noise(x / 9, y / 9, seed) - 0.5) * 0.3
  return (x + y) % 23 < 3 ? 0.2 : 0
}

export function tileFrame(tier: number, lit = false): Layer {
  const { width, height, window: { y: top, size }, plate } = TILE
  const material = MATERIALS[tier]!
  const { body } = material
  const layer = new Layer(width, height)
  layer.rect(0, 0, width, height, (x, y) => {
    if (inWindow(x, y)) return undefined
    const cut = Math.min(x, width - 1 - x) + Math.min(y, height - 1 - y)
    if (cut < 1) return undefined
    const edge = Math.min(x, y, width - 1 - x, height - 1 - y)
    if (edge === 0 || cut === 1) return INK
    const [near, below] = [inWindow(x + 1, y) || inWindow(x, y + 1), inWindow(x - 1, y) || inWindow(x, y - 1)]
    if (near || below) return INK
    const flat = y < top || y > top + size
    const value = 0.52 + grainAt(material, x, y, flat ? x : y + 91, flat ? y : x * 2, tier * 7)
    if (edge === 1) return pick(body, (x === 1 || y === 1 ? 0.98 : 0.12))
    return pick(body, value - (x > width - 4 || y > height - 4 ? 0.18 : 0))
  })
  // The plate that carries the name
  layer.rect(4, plate.y, width - 8, plate.height, (x, y) => {
    const [dx, dy] = [x - 4, y - plate.y]
    const edge = Math.min(dx, dy, width - 9 - dx, plate.height - 1 - dy)
    if (edge === 0) return dx + dy === 0 || dx === width - 9 || dy === plate.height - 1 ? body[0]! : body[1]!
    return dy === 1 ? material.plate[2]! : dy === plate.height - 2 ? material.plate[0]! : material.plate[1]!
  })
  // Five sockets for stars
  for (let i = 0; i < 5; i++) {
    const left = 9 + i * 8
    layer.rect(left - 1, 2, 8, 5, (x, y) => (y === 2 ? body[0]! : mix(body[0]!, INK, 0.45 + (x === left - 1 ? 0.3 : 0))))
  }
  material.trim?.(layer, body, material.nail)
  if (tier === 1) for (const [x, y] of [[2, 3], [52, 3], [2, 53], [52, 53]] as const) layer.sprite(['ab', 'bc'], { a: IRON[4]!, b: IRON[2]!, c: IRON[0]! }, x, y)
  return lit ? glad(layer) : layer
}

// The same frame under a lamp
function glad(layer: Layer) {
  layer.each((color) => (color.every((c, i) => c === INK[i]) ? undefined : mix(color, hex('#fff8dc'), 0.32)))
  return layer
}

export const SHADOW = 2
export const FRAMES = Object.keys(MATERIALS).map(Number)
