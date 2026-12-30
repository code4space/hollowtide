import { noise, random, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { fern, leaves, lumps, ridge, rock, shadow, tuft, type Ball } from '../kit/nature.ts'
import { grain, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

interface Stand { count: number; base: number; tall: number; seed: number; heads?: boolean; ramp: Ramp }
// Reeds from one line, tallest in the middle
export function reeds(layer: Layer, mood: Mood, { count, base, tall, seed, heads = false, ramp }: Stand) {
  for (let i = 0; i < count; i++) {
    const [luck, sway] = [spot(i, 1, seed), spot(i, 2, seed) - 0.5]
    const x = 4 + (i / (count - 1)) * (layer.width - 9)
    const high = tall * (0.56 + luck * 0.44) * (0.74 + 0.26 * Math.sin((i / count) * Math.PI))
    const path = curve([[x, base], [x + sway * 5, base - high * 0.6], [x + sway * 17, base - high]], 8)
    layer.line(path, pick(ramp, 0.16 + spot(i, 3, seed) * 0.66), (t) => (t < 0.6 && tall > 44 ? 2 : 1))
    if (!heads || i % 3) continue
    const [hx, hy] = path.at(-1)!
    layer.line([[hx, hy], [hx - sway * 3, hy + 8]], pick(mood.wood, 0.4 + luck * 0.24), 2.6)
  }
}

const thicket = sprite('thicket', 96, 118, [48, 114], (layer, mood) => {
  reeds(layer, mood, { count: 44, base: 113, tall: 98, seed: 5, ramp: mood.reed.slice(0, 3) })
  reeds(layer, mood, { count: 34, base: 115, tall: 84, seed: 6, heads: true, ramp: mood.reed.slice(0, 5) })
  reeds(layer, mood, { count: 30, base: 117, tall: 52, seed: 7, ramp: mood.reed.slice(1) })
})
const sedge = sprite('sedge', 58, 58, [29, 55], (layer, mood) => {
  reeds(layer, mood, { count: 24, base: 55, tall: 48, seed: 15, ramp: mood.reed.slice(0, 4) })
  reeds(layer, mood, { count: 20, base: 57, tall: 40, seed: 16, heads: true, ramp: mood.reed.slice(1) })
})
const beachGrass = sprite('beach-grass', 40, 26, [20, 23], (layer, mood) => {
  tuft(layer, 20, 24, 19, mood.reed.slice(2), 'beach grass')
  tuft(layer, 11, 24, 11, mood.reed.slice(1, 5), 'beach grass b')
  tuft(layer, 29, 24, 12, mood.reed.slice(1, 5), 'beach grass c')
})

function trunk(layer: Layer, mood: Mood, path: readonly Point[], width: (t: number) => number, seed: number) {
  const line = curve(path, 12)
  const [wide] = [Math.max(width(0), width(1), width(0.5))]
  const middle = new Map<number, number>()
  for (const [x, y] of line) middle.set(Math.round(y), x)
  layer.line(line, (x, y) => {
    const side = (x - (middle.get(y) ?? x)) / wide
    return grain(mood.wood.slice(0, 6), 0.5 - side * 0.72, y, x * 1.6, seed)
  }, width)
}

const crowns: Record<string, readonly Ball[]> = {
  a: [{ x: 40, y: 52, r: 27 }, { x: 74, y: 34, r: 31 }, { x: 108, y: 50, r: 27 }, { x: 74, y: 58, r: 28 }],
  b: [{ x: 30, y: 38, r: 22 }, { x: 58, y: 28, r: 25 }, { x: 78, y: 44, r: 19 }],
}
const treeA = sprite('tree-a', 144, 168, [74, 163], (layer, mood) => {
  trunk(layer, mood, [[74, 164], [70, 126], [78, 92], [74, 60]], (t) => 17 - t * 8, 3)
  trunk(layer, mood, [[74, 108], [54, 84], [44, 62]], (t) => 8 - t * 4, 4)
  trunk(layer, mood, [[76, 98], [94, 80], [106, 60]], (t) => 7 - t * 4, 5)
  leaves(layer, crowns.a!, mood.bush, 'tree a')
})
const treeB = sprite('tree-b', 104, 126, [56, 122], (layer, mood) => {
  trunk(layer, mood, [[56, 122], [60, 92], [52, 66], [56, 40]], (t) => 12 - t * 6, 6)
  leaves(layer, crowns.b!, mood.hill, 'tree b')
})

const bush = sprite('bush', 76, 46, [38, 42], (layer, mood) => {
  leaves(layer, [{ x: 20, y: 28, r: 15 }, { x: 42, y: 21, r: 19 }, { x: 60, y: 30, r: 13 }], mood.bush, 'low bush')
  for (const [x, y] of [[24, 22], [40, 12], [52, 24], [34, 30], [62, 28]] as const) layer.rect(x, y, 3, 3, mood.cream[4]!)
})
const plum = sprite('plum', 92, 82, [46, 77], (layer, mood) => {
  trunk(layer, mood, [[45, 78], [43, 60], [47, 40]], (t) => 7 - t * 2, 8)
  trunk(layer, mood, [[45, 66], [30, 52], [24, 40]], (t) => 4 - t * 2, 9)
  leaves(layer, [{ x: 24, y: 38, r: 19 }, { x: 48, y: 25, r: 23 }, { x: 70, y: 38, r: 18 }, { x: 46, y: 46, r: 20 }], mood.hill, 'plum')
  for (const [x, y] of [[18, 40], [30, 26], [44, 42], [57, 20], [66, 44], [76, 32], [52, 55], [34, 54], [22, 52]] as const) {
    layer.ellipse(x, y + 0.5, 4, 4.4, mood.plum[0]!)
    layer.ellipse(x, y, 3.4, 3.8, (px, py) => pick(mood.plum, 0.62 - (px - x) * 0.08 - (py - y) * 0.06))
    layer.dot(x - 1, y - 2, mood.plum.at(-1)!)
  }
})

// Big enough to stand in, somebody does
const hollowTree = sprite('hollow-tree', 176, 214, [88, 206], (layer, mood) => {
  const outline = curve([[40, 208], [54, 190], [60, 150], [58, 112], [66, 84], [112, 84], [120, 112], [116, 152], [124, 190], [142, 208]], 10)
  layer.poly(outline, (x, y) => {
    const twist = Math.sin(y / 19) * 5
    const u = (x - 60 - twist) / 60
    const ridgeLine = Math.sin((x + twist) * 0.62 + noise(x / 14, y / 30, 7) * 5)
    return grain(mood.wood.slice(0, 6), 0.74 - u * 0.5 + ridgeLine * 0.12, y, x, 21)
  })
  for (const [path, w] of [[[[74, 96], [46, 72], [30, 50]], 15], [[[104, 96], [128, 70], [146, 56]], 13], [[[88, 92], [90, 62], [84, 40]], 17]] as const) trunk(layer, mood, path, (t) => w - t * w * 0.6, w)
  leaves(layer, [
    { x: 34, y: 52, r: 30 }, { x: 66, y: 32, r: 31 }, { x: 104, y: 32, r: 30 }, { x: 140, y: 52, r: 29 }, { x: 88, y: 58, r: 30 }, { x: 118, y: 66, r: 20 }, { x: 52, y: 70, r: 20 },
  ], mood.bush, 'hollow crown')
  const door = curve([[72, 202], [70, 172], [76, 150], [89, 142], [102, 150], [108, 172], [107, 202]], 8)
  layer.poly(door, (x, y) => mix(mood.ink, mood.wood[0]!, y > 188 ? 0.5 : 0.18 + spot(x, y, 4) * 0.04))
  layer.line(door, mood.wood[5]!, 2)
  // Shelf fungus and moss
  for (const [x, y, r] of [[58, 160, 7], [61, 149, 5], [118, 132, 6]] as const) {
    layer.ellipse(x, y, r, 2.4, mood.gold[1]!)
    layer.ellipse(x, y - 1, r - 1, 1.6, mood.gold[3]!)
  }
  layer.each((color, x, y) => (y > 180 && noise(x / 7, y / 5, 9) > 0.56 && !(x > 72 && x < 106) ? mix(color, mood.weed[2]!, 0.7) : undefined))
  tuft(layer, 48, 209, 11, mood.weed, 'root a')
  tuft(layer, 134, 210, 12, mood.weed, 'root b')
}, { eyes: [[-5, -38], [6, -38]] })

const menhirs = ([[24, 46, 41], [30, 38, 42], [22, 34, 43]] as const).map(([w, h, seed], i) => sprite(`menhir-${i}`, w + 12, h + 8, [w / 2 + 6, h + 4], (layer, mood) => {
  rock(layer, [[8, h + 4], [7, h * 0.4], [10, 7], [w * 0.55, 3], [w + 2, 9], [w + 4, h * 0.5], [w + 5, h + 4]], mood.stone, { seed, grain: 7, tall: 1.5, cap: 0.14, rough: 0.24 })
  layer.fill(0, 0, w + 11, h + 7, (x, y) => (layer.has(x, y) && noise(x / 5, y / 4, seed) + (y / h) * 0.3 > 0.82 ? mix(layer.color(x, y), mood.weed[3]!, 0.65) : undefined))
  // An old mark, the ring lights it
  const [cx, cy] = [w / 2 + 6, h * 0.5]
  layer.line(curve([[cx - 4, cy - 3], [cx, cy - 6], [cx + 4, cy - 2], [cx, cy + 3], [cx - 2, cy]], 6), mood.stone[1]!, 1)
}, { rune: [[0, Math.round(-h * 0.5 - 5)]] }))

const ferns = sprite('fern', 52, 40, [26, 38], (layer, mood) => fern(layer, 26, 38, 26, mood.weed, 'cove fern'))
const mushrooms = sprite('mushrooms', 28, 20, [14, 18], (layer, mood) => {
  for (const [x, y, r] of [[8, 12, 4.4], [18, 9, 6], [23, 15, 3.4]] as const) {
    layer.rect(x - 1, y, 3, 18 - y, mood.cream[3]!)
    layer.ellipse(x, y, r, r * 0.66, (px, py) => (py > y + 1 ? undefined : pick(mood.coral, 0.66 - (px - x) * 0.05)))
    layer.dot(x - 2, y - 1, mood.cream.at(-1)!)
    layer.dot(x + 1, y - 2, mood.cream.at(-1)!)
  }
})
const flowers = sprite('flowers', 30, 20, [15, 18], (layer, mood) => {
  tuft(layer, 15, 19, 12, mood.weed, 'flowers')
  for (const [x, y, name] of [[6, 6, 'coral'], [14, 3, 'gold'], [22, 7, 'cream'], [18, 11, 'coral']] as const) {
    layer.sprite(['.a.', 'aba', '.a.'], { a: mood[name].at(-2)!, b: mood.gold.at(-1)! }, x, y)
  }
})

const hillFar = sprite('hill', 520, 128, [260, 126], (layer, mood) => {
  const pale = mood.hill.map((color) => mix(color, mood.mist, 0.42))
  ridge(layer, [[0, 122], [52, 92], [118, 60], [196, 40], [262, 26], [330, 34], [404, 62], [470, 96], [519, 126]], 127, pale, { seed: 31, grain: 11, rough: 0.2 })
  const next = random('far wood')
  for (let i = 0; i < 24; i++) {
    const x = 80 + next() * 350
    const y = 74 + Math.abs(x - 262) * 0.2 + next() * 34
    lumps(layer, [{ x, y, r: 6 + next() * 6 }], pale.slice(0, 4), { seed: i, grain: 3 })
  }
  shadow(layer, 262, 126, 250, 9, mood.shade, 0.2)
})

export const GROVE = [thicket, sedge, beachGrass, treeA, treeB, bush, plum, hollowTree, ...menhirs, ferns, mushrooms, flowers]
export const HILLS = [hillFar]
