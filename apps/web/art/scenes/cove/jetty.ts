import { noise, spot } from '../kit/chance.ts'
import type { RGB } from '../../kit/color.ts'
import { mix, pick } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { cord, grain, pile, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

export const PLANK = 12
// Planks run away from us, worn where people walk
function planks(layer: Layer, mood: Mood, { left = 0, count, top, tall, seed, ragged = 3 }: { left?: number; count: number; top: number; tall: number; seed: number; ragged?: number }) {
  for (let i = 0; i < count; i++) {
    const x = left + i * PLANK
    const [luck, start, end] = [spot(i, 1, seed), Math.round(spot(i, 2, seed) * ragged), Math.round(spot(i, 3, seed) * ragged)]
    const bottom = top + tall + end
    layer.rect(x, top - start, PLANK - 1, bottom - top + start, (px, y) => {
      const part = (y - top) / tall
      const worn = Math.max(0, 1 - Math.abs(part - 0.52) * 3) * 0.12
      const edge = px === x ? 0.16 : px === x + PLANK - 2 ? -0.16 : 0
      return grain(mood.deck, 0.56 + (luck - 0.5) * 0.3 + worn + edge - Math.max(0, part - 0.8) * 0.3, y, px, i + seed)
    })
    layer.rect(x + PLANK - 1, top - start + 1, 1, bottom - top + start - 1, mix(mood.deck[0]!, mood.ink, 0.5))
    for (const y of [top + 4, bottom - 6]) { layer.dot(x + 3, y, mood.iron[1]!); layer.dot(x + 7, y, mood.iron[1]!) }
  }
}
function beam(layer: Layer, mood: Mood, x: number, y: number, wide: number) {
  layer.rect(x, y, wide, 7, (px, py) => grain(mood.wood, 0.42 - (py - y) * 0.05, px, py, 51))
  layer.rect(x, y + 7, wide, 2, mood.wood[0]!)
}

const DECK = { count: 11, tall: 84 }
const deck = sprite('deck', DECK.count * PLANK, 104, [0, 4], (layer, mood) => {
  beam(layer, mood, 0, 89, DECK.count * PLANK)
  planks(layer, mood, { count: DECK.count, top: 4, tall: DECK.tall, seed: 5 })
})
const board = sprite('board-loose', PLANK, 96, [0, 4], (layer, mood) => planks(layer, mood, { count: 1, top: 4, tall: DECK.tall, seed: 23 }))
const HEAD = { count: 20, tall: 136 }
const head = sprite('jetty-head', HEAD.count * PLANK, 160, [0, 4], (layer, mood) => {
  beam(layer, mood, 0, 141, HEAD.count * PLANK)
  planks(layer, mood, { count: HEAD.count, top: 4, tall: HEAD.tall, seed: 11 })
})
// The third plank snapped half way
const broken = sprite('deck-broken', 38, 104, [0, 4], (layer, mood) => {
  beam(layer, mood, 0, 89, 28)
  planks(layer, mood, { count: 2, top: 4, tall: DECK.tall, seed: 31 })
  layer.fill(25, 4, 35, 56, (x, y) => (y < 36 + noise(x / 2, 3, 32) * 18 ? grain(mood.wood, y > 32 + noise(x / 2, 3, 32) * 18 ? 0.9 : 0.6, y, x, 31) : undefined))
})

const wet = (layer: Layer, mood: Mood, from: number) => layer.each((color, x, y) => (y > from + noise(x / 2, y / 3, 8) * 8 ? mix(color, mood.weed[noise(x / 3, y / 2, 9) > 0.5 ? 2 : 1]!, 0.6) : undefined))
const leg = sprite('jetty-leg', 18, 74, [9, 0], (layer, mood) => {
  pile(layer, 3, 2, 72, 12, mood.wood.slice(0, 5), 41)
  wet(layer, mood, 34)
})
const bollard = sprite('jetty-post', 16, 44, [8, 40], (layer, mood) => {
  pile(layer, 3, 5, 42, 10, mood.wood, 43)
  for (let i = 0; i < 2; i++) layer.rect(2, 13 + i * 3, 12, 2, (x) => pick(mood.sand, 0.8 - x / 26 - ((x + i) % 3 === 0 ? 0.2 : 0)))
})

const crabPot = sprite('crab-pot', 58, 46, [29, 40], (layer, mood) => {
  layer.poly(curve([[6, 40], [7, 22], [16, 9], [42, 9], [51, 22], [52, 40]], 6), (x, y) => ((x + y) % 7 < 1.6 || (x - y + 90) % 7 < 1.6 ? pick(mood.net, 0.72 - y / 90) : mix(mood.net[0]!, mood.ink, 0.6)))
  layer.line(curve([[6, 40], [7, 22], [16, 9], [42, 9], [51, 22], [52, 40]], 6), mood.wood[2]!, 3)
  layer.line(curve([[24, 40], [24, 20], [30, 8]], 6), mood.wood[3]!, 2)
  layer.rect(4, 38, 50, 5, (x, y) => grain(mood.wood, 0.6 - (y - 38) * 0.08, x, y, 9))
  layer.ellipse(38, 28, 6, 7, mood.ink)
  cord(layer, [[42, 9], [52, 4], [56, 14]], mood.sand, 2)
  layer.ellipse(53, 20, 4, 4, (x, y) => pick(mood.coral, 0.8 - (x - 50) * 0.06 - (y - 17) * 0.07))
})
const POST = { width: 40, height: 122 }
const lanternPost = sprite('lantern-post', POST.width, POST.height, [12, 118], (layer, mood) => {
  pile(layer, 8, 6, 120, 8, mood.wood, 12)
  layer.line([[12, 14], [31, 10]], mood.wood[1]!, 4)
  layer.line([[12, 13], [31, 9]], mood.wood[4]!, 1)
  layer.line([[12, 28], [24, 12]], mood.wood[1]!, 2)
  layer.rect(30, 11, 1, 6, mood.iron[1]!)
  for (let i = 0; i < 3; i++) layer.rect(7, 60 + i * 3, 10, 2, mood.sand[i % 2 ? 1 : 3]!)
}, { lamp: [[18, -90]] })
const lamps = [0, 1].map((on) => sprite(on ? 'lantern-lit' : 'lantern', 16, 24, [8, 0], (layer, mood) => {
  const glass: RGB[] = on ? [[255, 178, 79], [255, 214, 120], [255, 246, 201]] : [mood.teal[1]!, mood.teal[2]!, mood.teal[3]!]
  layer.line([[8, 0], [8, 4]], mood.iron[1]!, 1)
  layer.poly([[8, 3], [13, 7], [3, 7]], mood.iron[1]!)
  layer.rect(4, 7, 9, 11, (x, y) => glass[Math.hypot(x - 8, y - 12.5) < 2.4 ? 2 : x < 7 ? 1 : 0]!)
  for (const x of [3, 8, 13]) if (x !== 8 || !on) layer.rect(x, 7, 1, 11, mood.iron[0]!)
  layer.rect(3, 18, 11, 2, mood.iron[1]!)
  layer.rect(5, 20, 7, 1, mood.iron[0]!)
}))

// A plank across two barrels
const stall = sprite('stall', 150, 128, [75, 122], (layer, mood) => {
  for (const x of [8, 136]) pile(layer, x, 26, 124, 5, mood.wood, x)
  layer.poly([[18, 4], [132, 4], [147, 30], [3, 30]], (x, y) => {
    const v = (y - 4) / 26
    const u = (x - 18 + 15 * v) / (114 + 30 * v)
    const stripe = Math.floor(u * 9)
    return pick(stripe % 2 ? mood.cream : mood.plum, 0.84 - v * 0.26 + Math.sin(u * 28) * 0.06 - (u > 0.6 ? 0.1 : 0))
  })
  for (let i = 0; i < 9; i++) {
    const from = 3 + i * 16
    layer.fill(from, 30, from + 15, 40, (x, y) => (y > 39 - (Math.abs(x - from - 7.5) / 8) * 7 ? undefined : pick(i % 2 ? mood.cream : mood.plum, y < 32 ? 0.34 : 0.56)))
  }
})
const counter = sprite('counter', 138, 54, [69, 49], (layer, mood) => {
  const barrel = (x: number) => layer.fill(x, 14, x + 27, 51, (px, y) => {
    const half = 10.5 + Math.sin(((y - 14) / 37) * Math.PI) * 3
    const u = (px - x - 13) / half
    if (Math.abs(u) > 1) return undefined
    return [19, 42].some((at) => Math.abs(y - at - (1 - u * u) * 2) < 1.4) ? pick(mood.iron, 0.7 - u * 0.24) : grain(mood.wood, 0.56 - u * 0.32, y, px, x)
  })
  barrel(12)
  barrel(98)
  layer.rect(2, 11, 134, 6, (x, y) => grain(mood.pale, 0.72 - (y - 11) * 0.1, x, y, 4))
  layer.rect(2, 9, 134, 3, (x, y) => grain(mood.pale, 0.9, x, y, 5))
  // Buttons in a bowl, a ribbon, three jars
  layer.poly([[20, 3], [42, 3], [37, 9], [25, 9]], (x) => pick(mood.teal, 0.7 - (x - 20) / 60))
  for (const [x, name] of [[23, 'coral'], [27, 'gold'], [31, 'cream'], [35, 'plum'], [38, 'coral']] as const) layer.rect(x, 1, 3, 2, mood[name].at(-2)!)
  for (const [x, name] of [[58, 'coral'], [70, 'weed'], [82, 'gold']] as const) {
    layer.rect(x, 0, 8, 9, (px, y) => (y < 3 ? mood.cream[2]! : pick(mood[name], 0.8 - (px - x) * 0.06)))
    layer.rect(x, 0, 8, 1, mood.wood[2]!)
  }
  layer.line(curve([[100, 8], [106, 3], [112, 8], [118, 4], [124, 9]], 6), mood.coral[3]!, 2)
})

const afloat = (['gold', 'coral', 'cream'] as const).map((hue, i) => sprite(`paper-${i}`, 20, 26, [10, 22], (layer, mood) => {
  layer.poly([[3, 5], [16, 5], [18, 20], [1, 20]], (x, y) => (x === 9 || y === 5 ? mood.wood[1]! : mix(mood[hue].at(-1)!, [255, 206, 112], 0.4 + (y - 5) / 30)))
  layer.rect(0, 20, 20, 2, mood.wood[1]!)
  layer.rect(2, 22, 16, 1, mood.wood[0]!)
  layer.rect(8, 13, 3, 6, [255, 250, 214])
}))

export const JETTY = [deck, board, head, broken, leg, bollard, crabPot, lanternPost, ...lamps, stall, counter, ...afloat]
