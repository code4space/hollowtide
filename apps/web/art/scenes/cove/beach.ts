import { noise, random, spot } from '../kit/chance.ts'
import { boat } from '../kit/built.ts'
import { mix, pick } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { rock, tuft } from '../kit/nature.ts'
import { CAMP } from '../home/camp.ts'
import { coil, cord, grain, pile, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'
import { NEAR } from '../home/near.ts'

const known = [...CAMP, ...NEAR]
export const borrowed = (...names: string[]) => names.map((name) => known.find((one) => one.name === name)!)

const [BOAT_W, BOAT_H] = [164, 96]
const HOLE: Point[] = [[84, 62], [92, 55], [101, 58], [110, 53], [118, 60], [115, 70], [106, 76], [96, 72], [88, 74]]
// It got you here, only just
const ship = sprite('boat', BOAT_W, BOAT_H, [82, 86], (layer, mood) => {
  boat(layer, { x: 82, y: 86, length: 138, turn: -7, hull: mood.coral, trim: mood.cream[3]!, inside: mood.wood[1]!, stripe: mood.cream[3]! })
  layer.poly(HOLE.map(([x, y]): Point => [x, y]), mood.ink)
  layer.poly(HOLE.map(([x, y]): Point => [x + 1, y + 2]), (x) => (x % 11 < 3 ? mood.wood[2]! : mix(mood.ink, mood.wood[0]!, 0.4)))
  for (const [ax, ay, bx, by] of [[84, 62, 95, 66], [101, 57, 104, 66], [118, 60, 108, 65], [96, 73, 99, 66]] as const) layer.line([[ax, ay], [bx, by]], mood.coral[4]!, 2)
  // Three nails and a plank, somebody tried
  layer.poly([[58, 56], [92, 50], [93, 56], [59, 63]], (x, y) => grain(mood.pale, 0.62, x, y, 5))
  for (const [x, y] of [[62, 58], [76, 56], [88, 53]] as const) layer.rect(x, y, 2, 2, mood.iron[1]!)
  // Sand has started on it
  layer.fill(8, 76, BOAT_W - 8, BOAT_H - 1, (x, y) => {
    const heap = 86 - 6 * Math.sin((x - 8) / 47) ** 2 - noise(x / 13, 1, 8) * 4
    return y > heap && y < 90 + noise(x / 9, 2, 8) * 3 ? pick(mood.sand, 0.74 - (y - heap) / 22) : undefined
  })
  tuft(layer, 22, 90, 10, mood.reed.slice(2), 'boat a')
  tuft(layer, 146, 90, 8, mood.reed.slice(2), 'boat b')
}, { cat: [[-34, -44]] })

const bell = sprite('bell', 52, 46, [26, 40], (layer, mood) => {
  const lip = 38
  layer.line(curve([[20, 7], [23, 1], [30, 1], [32, 8]], 6), mood.gold[0]!, 4)
  layer.line(curve([[20, 7], [23, 1], [30, 1], [32, 8]], 6), mood.gold[2]!, 2)
  layer.poly(curve([[14, 12], [20, 6], [33, 7], [38, 14], [40, 26], [47, 37], [44, 41], [6, 40], [5, 36], [12, 26]], 8), (x, y) => {
    const u = (x - 6) / 40
    const band = Math.abs(y - 15 - u * 2) < 1.2 || Math.abs(y - 31 - u) < 1.2
    const green = noise(x / 6, y / 7, 12) > 0.6
    const color = pick(mood.gold, 0.74 - u * 0.62 + (band ? 0.2 : 0) - (y > lip - 2 ? 0.12 : 0) + (x > 15 && x < 18 ? 0.2 : 0))
    return green ? mix(color, mood.teal[3]!, 0.55) : color
  })
  layer.fill(0, 34, 51, 45, (x, y) => (y > 39 - Math.sin(x / 16.5) * 4 + noise(x / 6, 1, 13) * 2 && y < 44 ? pick(mood.sand, 0.66 - (y - 38) / 18) : undefined))
})

const bottle = sprite('bottle', 26, 16, [13, 12], (layer, mood) => {
  layer.poly([[2, 7], [4, 4], [15, 4], [18, 6], [22, 6], [22, 9], [18, 10], [15, 12], [4, 12], [2, 10]], (_x, y) => pick(mood.teal, 0.94 - (y - 4) * 0.09))
  layer.rect(6, 6, 8, 4, mood.cream[4]!)
  layer.rect(6, 8, 8, 1, mood.cream[1]!)
  layer.rect(22, 6, 3, 4, mood.wood[4]!)
  layer.rect(5, 5, 8, 1, mood.teal.at(-1)!)
  layer.fill(0, 11, 25, 14, (x, y) => (y > 11 + noise(x / 5, 3, 3) * 2 ? pick(mood.sand, 0.5) : undefined))
})

// Two sets of steps. One of them stops.
const prints = sprite('prints', 156, 46, [78, 23], (layer, mood) => {
  const step = (x: number, y: number, small: boolean) => {
    layer.ellipse(x, y, small ? 2.6 : 3.4, small ? 1.4 : 1.8, mix(mood.sand[0]!, mood.shade, 0.24))
    layer.ellipse(x + (small ? 0 : 3), y + (small ? 0 : -0.6), small ? 1.4 : 2, 1.2, mix(mood.sand[0]!, mood.shade, 0.24))
    layer.rect(x - 2, y + (small ? 1 : 2), small ? 4 : 6, 1, mood.sand.at(-1)!)
  }
  for (let i = 0; i < 9; i++) step(10 + i * 16, 36 - i * 3.2 + (i % 2) * 7, false)
  for (let i = 0; i < 5; i++) step(18 + i * 13, 25 - i * 2.4 + (i % 2) * 4, true)
})

// A root as big as a door, brought by a storm
const driftwood = sprite('driftwood', 138, 84, [69, 76], (layer, mood) => {
  const limb = (points: readonly Point[], w: number, seed: number) => {
    layer.line(curve(points, 12).map(([x, y]): Point => [x, y + 1.5]), mood.pale[0]!, (t) => w + 1 - t * w * 0.62)
    layer.line(curve(points, 12), (x, y) => grain(mood.pale, 0.86 - ((y - points[0]![1]) / 60 + 0.5) * 0.24 - ((x * 0.6 + y) % 9 < 1 ? 0.16 : 0), x + y, y - x * 0.3, seed), (t) => w - t * w * 0.62)
  }
  limb([[104, 66], [118, 50], [122, 30], [132, 16]], 13, 3)
  limb([[88, 62], [92, 38], [84, 20], [88, 6]], 14, 4)
  limb([[72, 62], [64, 40], [70, 24]], 10, 6)
  limb([[128, 70], [90, 62], [48, 66], [6, 58]], 25, 5)
  limb([[52, 66], [36, 48], [20, 44]], 10, 7)
  layer.ellipse(124, 69, 8, 11, mood.pale[1]!)
  layer.ellipse(124, 69, 6, 8.6, mood.pale[4]!)
  layer.ellipse(124, 69, 3.6, 5, mood.pale[2]!)
  layer.ellipse(124, 69, 1.4, 2, mood.pale[0]!)
  for (const [x, y] of [[60, 60], [84, 57], [32, 58]] as const) layer.ellipse(x, y, 3, 2, mood.pale[0]!)
  layer.fill(0, 68, 137, 83, (x, y) => (y > 75 - noise(x / 11, 1, 6) * 5 && y < 80 + noise(x / 9, 2, 6) * 2 && x > 6 && x < 134 ? pick(mood.sand, 0.66 - (y - 70) / 30) : undefined))
  tuft(layer, 14, 80, 9, mood.reed.slice(2), 'drift a')
  tuft(layer, 108, 82, 8, mood.reed.slice(2), 'drift b')
}, { perch: [[19, -70], [62, -60]] })

const boulders = ([[70, 46, 51], [48, 32, 52], [30, 20, 53]] as const).map(([w, h, seed], i) => sprite(`boulder-${i}`, w + 8, h + 8, [w / 2 + 4, h + 1], (layer, mood) => {
  rock(layer, [[4, h + 2], [5, h * 0.5], [w * 0.24, h * 0.16], [w * 0.55, 3], [w * 0.86, h * 0.24], [w + 3, h * 0.66], [w + 2, h + 3], [w * 0.5, h + 5]], mood.stone, { seed, grain: 8, cap: 0.3, rough: 0.26 })
  layer.fill(0, 0, w + 7, h + 7, (x, y) => (layer.has(x, y) && y > h - 6 - noise(x / 6, 1, seed) * 6 ? mix(layer.color(x, y), mood.weed[1]!, 0.5) : undefined))
  if (i === 0) for (let k = 0; k < 9; k++) layer.rect(12 + spot(k, 1, 3) * 48, 24 + spot(k, 2, 3) * 14, 2, 2, mood.cream[2]!)
}))

const ringOf = (name: string, rx: number, ry: number, seed: number, dress: (layer: Layer, mood: Mood) => void) => sprite(name, rx * 2 + 24, ry * 2 + 22, [rx + 12, ry + 11], (layer, mood) => {
  const next = random(name)
  const [cx, cy] = [rx + 12, ry + 11]
  const stones = Array.from({ length: Math.round(rx / 2.4) }, (_, i, all = Math.round(rx / 2.4)) => {
    const angle = ((i + next() * 0.4) / all) * Math.PI * 2
    return { x: cx + Math.cos(angle) * (rx + 3), y: cy + Math.sin(angle) * (ry + 3), r: 4 + next() * 4.4 }
  }).sort((a, b) => a.y - b.y)
  for (const { x, y, r } of stones) {
    layer.ellipse(x, y + 1.6, r * 1.2, r * 0.78, mood.stone[0]!)
    layer.ellipse(x, y, r * 1.12, r * 0.72, (px, py) => pick(mood.stone, 0.88 - (px - x + r) * 0.045 - (py - y + r) * 0.06 + (spot(px, py, seed) - 0.5) * 0.08))
  }
  dress(layer, mood)
})
const rockPool = ringOf('rock-pool', 44, 15, 6, (layer, mood) => {
  for (const [x, y] of [[8, 30], [100, 34], [84, 10]] as const) tuft(layer, x, y, 8, mood.weed, `rp${x}`)
  layer.sprite(['.a.a.', 'aabaa', '.bcb.', 'aabaa', '.a.a.'], { a: mood.coral[3]!, b: mood.coral[4]!, c: mood.gold[4]! }, 92, 26)
  layer.sprite(['a.a.a', '.bbb.', 'abbba', '.bbb.'], { a: mood.plum[3]!, b: mood.plum[2]! }, 14, 12)
})
const echoPool = ringOf('echo-pool', 70, 17, 7, (layer, mood) => {
  layer.each((color) => mix(color, mood.ink, 0.36))
  for (const [x, y] of [[20, 16], [146, 40]] as const) tuft(layer, x, y, 7, mood.teal.slice(1, 5), `ep${x}`)
})

const netPile = sprite('oldnet', 104, 50, [50, 45], (layer, mood) => {
  borrowed('net')[0]!.draw(layer, mood)
  coil(layer, 82, 40, 12, mood.sand)
  cord(layer, [[86, 44], [96, 46], [103, 42]], mood.sand, 2)
})
const mudSpot = sprite('mudflat', 66, 58, [33, 50], (layer, mood) => {
  pile(layer, 14, 8, 50, 6, mood.wood, 5)
  pile(layer, 46, 22, 52, 5, mood.wood, 9)
  cord(layer, [[16, 18], [30, 30], [48, 27]], mood.sand.slice(0, 4), 2)
  for (const [x, y, r] of [[28, 48, 11], [40, 50, 8], [20, 51, 7]] as const) layer.ellipse(x, y, r, r * 0.42, (px, py) => mix(pick(mood.sand, 0.4 - (py - y) * 0.06 - (px - x) * 0.01), mood.plum[1]!, 0.56))
  layer.poly([[24, 42], [31, 34], [38, 40], [35, 46], [27, 46]], (x) => pick(mood.iron, 0.8 - (x - 24) * 0.04))
  layer.rect(29, 37, 3, 2, mood.gold[2]!)
})

const signpost = sprite('sign', 46, 58, [22, 54], (layer, mood) => {
  pile(layer, 20, 8, 55, 5, mood.wood, 4)
  layer.poly([[2, 12], [38, 9], [44, 17], [39, 26], [3, 28]], (x, y) => grain(mood.wood, 0.72 - ((y - 10) % 8 === 0 ? 0.26 : 0), x, y, 6))
  layer.line([[2, 28], [39, 26], [44, 17]], mood.wood[0]!, 1)
  for (const [y, long] of [[15, 22], [19, 27], [23, 16]] as const) layer.line([[8, y + 0.6], [8 + long, y]], mix(mood.wood[0]!, mood.ink, 0.4), 1)
  layer.rect(5, 14, 2, 2, mood.iron[3]!)
  layer.rect(36, 12, 2, 2, mood.iron[3]!)
  tuft(layer, 16, 57, 7, mood.reed.slice(1), 'sign')
})

const SHELF_Y = [18, 40]
const shelf = sprite('shelf', 96, 68, [48, 64], (layer, mood) => {
  for (const x of [8, 84]) pile(layer, x, 4, 65, 5, mood.wood, x)
  layer.rect(12, 6, 73, 56, (x, y) => mix(grain(mood.wood, 0.3, y, x, 12), mood.ink, 0.28))
  for (const y of SHELF_Y) {
    layer.rect(4, y + 2, 89, 4, (x, py) => grain(mood.pale, 0.7 - (py - y - 2) * 0.12, x, y, y))
    layer.rect(4, y + 6, 89, 1, mood.pale[0]!)
  }
  layer.poly([[0, 7], [48, -1], [96, 7], [96, 10], [48, 3], [0, 10]], (x) => grain(mood.pale, 0.76 - x / 400, x, 2, 9))
  cord(layer, [[6, 12], [1, 24], [5, 34]], mood.sand, 1)
}, { slots: [...Array.from({ length: 5 }, (_, i): Point => [-32 + i * 16, SHELF_Y[0]! + 2 - 64]), ...Array.from({ length: 4 }, (_, i): Point => [-24 + i * 16, SHELF_Y[1]! + 2 - 64])] })

const hearth = sprite('hearth', 58, 28, [29, 18], (layer, mood) => {
  layer.ellipse(29, 17, 22, 7, mix(mood.iron[0]!, mood.sand[0]!, 0.2))
  for (const [ax, ay, bx, by] of [[17, 20, 40, 13], [42, 20, 20, 13]] as const) {
    layer.line([[ax, ay], [bx, by]], mood.wood[0]!, 6)
    layer.line([[ax, ay - 1], [bx, by - 1]], mood.wood[3]!, 3)
  }
  for (let i = 0; i < 13; i++) {
    const angle = (i / 13) * Math.PI * 2
    const [x, y] = [29 + Math.cos(angle) * 24, 17 + Math.sin(angle) * 8]
    layer.ellipse(x, y + 1, 4.6, 3.2, mood.stone[0]!)
    layer.ellipse(x, y, 4.2, 2.8, (px, py) => pick(mood.stone, 0.8 - (px - x) * 0.05 - (py - y) * 0.09))
  }
})
const bedroll = sprite('bedroll', 74, 26, [37, 18], (layer, mood) => {
  layer.poly(curve([[4, 14], [12, 8], [60, 6], [70, 12], [66, 21], [10, 23]], 6), (x, y) => pick(x % 14 < 4 ? mood.cream : mood.teal, 0.7 - (y - 6) * 0.03))
  layer.ellipse(13, 13, 9, 7, mood.coral[1]!)
  layer.ellipse(13, 12, 8, 5.6, (x, y) => pick(mood.coral, 0.7 - (x - 8) * 0.02 - (y - 8) * 0.05))
})

const shells = [['coral', 'cream'], ['plum', 'cream'], ['gold', 'cream'], ['teal', 'cream']] as const
const notes = shells.map(([name], i) => sprite(`shell-${i}`, 13, 11, [6, 9], (layer, mood) => {
  layer.sprite(['...aaaaa...', '..abababa..', '.ababababa.', '.ababababa.', '..abababa..', '...ababa...', '....ccc....'], { a: mood[name].at(-2)!, b: mood[name].at(-3)!, c: mood.cream[1]! }, 1, 1)
  layer.outline(mix(mood.sand[0]!, mood.shade, 0.5))
}))
const starfish = sprite('starfish', 13, 11, [6, 8], (layer, mood) => layer.sprite(['.....a.....', '.....ab....', 'aaaaabbbaab', '.aabbbbbab.', '..abbbbab..', '..aabbabb..', '.aab..abb..', '.ab....ab..'], { a: mood.coral[4]!, b: mood.coral[3]! }, 0, 1))
const castle = sprite('castle', 48, 36, [24, 32], (layer, mood) => {
  for (const [x, w, top] of [[6, 11, 14], [18, 13, 6], [32, 10, 16]] as const) {
    layer.rect(x, top, w, 32 - top, (px, py) => pick(mood.sand, 0.72 - ((px - x) / w) * 0.44 + (spot(px, py, 3) - 0.5) * 0.14))
    for (let i = 0; i < w; i += 4) layer.rect(x + i, top - 2, 2, 3, mood.sand[4]!)
  }
  layer.rect(23, 23, 4, 8, mix(mood.sand[0]!, mood.shade, 0.5))
  layer.line([[24, 5], [24, -1]], mood.wood[1]!, 1)
  layer.poly([[25, 0], [32, 2], [25, 5]], mood.coral[3]!)
  layer.fill(0, 28, 47, 35, (x, y) => (y > 31 - Math.sin(x / 15) * 2 && y < 34 ? pick(mood.sand, 0.56) : undefined))
})

// A twig and a rag, so nobody digs twice
const peg = sprite('peg', 26, 24, [10, 19], (layer, mood) => {
  layer.fill(0, 14, 25, 23, (x, y) => (Math.hypot((x - 11) / 11, (y - 19) / 4) < 0.8 + spot(x, y, 4) * 0.25 ? mix(pick(mood.sand, 0.3), mood.shade, 0.25) : undefined))
  layer.line([[10, 19], [11, 2]], mood.wood[2]!, 2)
  layer.line([[11, 9], [16, 6]], mood.wood[1]!, 1)
  layer.poly([[12, 3], [22, 5], [18, 7], [21, 10], [12, 9]], (x) => pick(mood.coral, 0.8 - (x - 12) / 24))
})

export const BEACH = [
  ship, bell, bottle, prints, driftwood, ...boulders, rockPool, echoPool, netPile, mudSpot, signpost, shelf, hearth, bedroll, ...notes, starfish, castle, peg,
  ...borrowed('log', 'barrel', 'crate', 'coil'),
]
