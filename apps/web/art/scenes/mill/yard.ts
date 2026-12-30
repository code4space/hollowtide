import { spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { bunting } from '../kit/built.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { tuft } from '../kit/nature.ts'
import { box, cord, grain, pile, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

// One stands ready for everybody who may work here
const stool = sprite('stool', 40, 26, [20, 22], (layer, mood) => {
  for (const [x, y] of [[8, 22], [31, 22], [13, 18], [27, 18]] as const) layer.line([[20 + (x - 20) * 0.7, 10], [x, y]], mood.wood[y > 20 ? 2 : 1]!, 3)
  layer.ellipse(19.5, 10.5, 17, 5.4, mood.wood[0]!)
  layer.ellipse(19.5, 9, 17, 5, (x, y) => grain(mood.wood, 0.86 - (x / 40) * 0.24, x, y, 21))
  layer.ellipse(19.5, 8, 12, 3.2, (x, y) => pick(mood.coral, 0.72 - (x / 40) * 0.3 + (y < 7 ? 0.14 : 0)))
})

const WARES = ['plum', 'kelp', 'post', 'empty'] as const
function basket(layer: Layer, mood: Mood, ware: (typeof WARES)[number]) {
  layer.line(curve([[4, 14], [6, 4], [15, 1], [24, 4], [26, 14]], 6), mood.wood[1]!, 2)
  if (ware === 'plum') for (const [x, y] of [[9, 11], [15, 9], [21, 11], [12, 12], [18, 12]] as const) { layer.ellipse(x, y, 3.4, 3.4, mood.coral[2]!); layer.dot(x - 1, y - 1, mood.coral[5]!) }
  if (ware === 'kelp') for (const x of [8, 11, 14, 17, 20, 22]) layer.line([[x, 13], [x + (x % 3) - 1, 4 + (x % 4)]], mood.weed[1 + (x % 3)]!, 2)
  if (ware === 'post') for (const [x, y] of [[7, 5], [13, 3], [18, 6]] as const) { layer.rect(x, y, 8, 9, mood.cream[4]!); layer.rect(x, y, 8, 1, mood.cream[1]!); layer.dot(x + 4, y + 3, mood.coral[2]!) }
  layer.fill(3, 13, 27, 24, (x, y) => {
    const v = (y - 13) / 11
    const half = 12 - v * 2.6
    if (Math.abs(x - 15) > half) return undefined
    const weave = (Math.floor(x / 2) + Math.floor(y / 2)) % 2
    return pick(mood.sand, 0.72 - ((x - 3) / 24) * 0.3 - v * 0.2 - weave * 0.26)
  })
  layer.rect(2, 12, 27, 3, (x, y) => pick(mood.sand, 0.86 - (y - 12) * 0.2 - (x % 3 === 0 ? 0.24 : 0)))
}
const baskets = WARES.map((ware) => sprite(`basket-${ware}`, 30, 27, [15, 24], (layer, mood) => {
  basket(layer, mood, ware)
  layer.outline(mood.ink)
}))

const sacks = sprite('sacks', 74, 54, [36, 50], (layer, mood) => {
  const sack = (x: number, y: number, r: number, ramp: Ramp) => {
    layer.ellipse(x, y - r * 0.8, r, r * 0.86, (px, py) => pick(ramp, 0.78 - ((px - x + r) / (r * 2)) * 0.36 - ((py - y + r * 1.6) / (r * 1.7)) * 0.24 + (spot(px >> 1, py >> 1, 3) - 0.5) * 0.12))
    layer.poly([[x - 4, y - r * 1.6], [x - 6, y - r * 2.1], [x + 5, y - r * 2.1], [x + 4, y - r * 1.6]], pick(ramp, 0.7))
    layer.rect(x - 4, y - r * 1.62, 9, 2, mood.coral[1]!)
  }
  sack(52, 46, 15, mood.pale)
  sack(20, 50, 16, mood.sand)
  sack(38, 51, 13, mood.pale)
})
const wares = sprite('wares', 84, 64, [40, 60], (layer, mood) => {
  box(layer, { x: 4, y: 60, width: 38, height: 26, depth: 9, wood: mood.wood, iron: mood.iron, seed: 5, slats: 3 })
  box(layer, { x: 42, y: 58, width: 30, height: 20, depth: 8, wood: mood.pale, iron: mood.iron, seed: 6, slats: 3 })
  for (const [x, y, r, ramp] of [[14, 29, 4, mood.coral], [22, 27, 4, mood.coral], [31, 29, 4, mood.gold], [18, 32, 4, mood.gold], [27, 32, 4, mood.coral], [50, 34, 3, mood.weed], [57, 33, 4, mood.weed], [64, 35, 3, mood.weed]] as const) {
    layer.ellipse(x, y, r, r * 0.9, (px, py) => pick(ramp, 0.8 - (px + py - x - y + r) * 0.06))
  }
})
const planks = sprite('old-planks', 82, 34, [40, 30], (layer, mood) => {
  for (const [x, y, w, turn, seed] of [[6, 30, 66, 0, 1], [10, 24, 58, -3, 2], [2, 19, 62, 2, 3], [16, 13, 46, -5, 4]] as const) {
    layer.line([[x, y], [x + w, y + turn]], mood.wood[0]!, 6)
    layer.line([[x, y - 1], [x + w, y + turn - 1]], (px, py) => grain(seed % 2 ? mood.pale : mood.wood, 0.62, px, py, seed), 4)
  }
  tuft(layer, 72, 31, 8, mood.weed, 'planks')
})
const bucket = sprite('bucket', 26, 28, [13, 25], (layer, mood) => {
  layer.line(curve([[4, 9], [8, 1], [18, 1], [22, 9]], 6), mood.iron[2]!, 1)
  layer.fill(2, 8, 24, 25, (x, y) => {
    const v = (y - 8) / 17
    if (Math.abs(x - 13) > 10 - v * 2.4) return undefined
    return v < 0.16 || Math.abs(v - 0.66) < 0.07 ? pick(mood.iron, 0.8 - x / 40) : pick(mood.teal, 0.66 - (x / 26) * 0.36 - (x % 5 === 0 ? 0.14 : 0))
  })
  layer.ellipse(13, 8.5, 9, 2.4, mood.ink)
  layer.line([[17, 9], [23, 0]], mood.wood[4]!, 2)
})
const weeds = sprite('weeds', 50, 24, [25, 21], (layer, mood) => {
  for (const [x, size, ramp] of [[10, 12, mood.weed], [24, 15, mood.reed], [38, 11, mood.weed]] as const) tuft(layer, x, 21, size, ramp, `weeds${x}`)
})
const flowers = sprite('flowerpot', 34, 40, [17, 36], (layer, mood) => {
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 2.8
    const tall = 9 + spot(i, 1, 14) * 11
    layer.line([[17 + (x - 17) * 0.5, 24], [x, 24 - tall]], mood.weed[2]!, 1)
    layer.ellipse(x, 23 - tall, 2.6, 2.4, mood[i % 3 ? 'coral' : 'gold'][4]!)
    layer.dot(x, 23 - tall, mood.gold[4]!)
  }
  layer.poly([[6, 24], [28, 24], [25, 37], [9, 37]], (x, y) => pick(mood.roofA, 0.7 - (x / 34) * 0.4 - (y < 27 ? -0.16 : 0)))
})

const lamps = [false, true].map((lit) => sprite(lit ? 'mill-lamp' : 'mill-lamp-old', 26, 112, [9, 108], (layer, mood) => {
  layer.rect(7, 14, 4, 94, (x) => (lit ? pick(mood.iron, 0.72 - (x - 7) * 0.16) : grain(mood.wood, 0.6 - (x - 7) * 0.12, x, 4, 3)))
  layer.rect(4, 102, 10, 6, (x) => pick(mood.iron, 0.7 - (x - 4) * 0.05))
  layer.line(curve([[9, 16], [11, 8], [17, 7], [19, 12]], 8), mood.iron[1]!, 2)
  const { iron, glass, core } = mood.lamp
  const [x, y] = [14, 13]
  layer.rect(x + 1, y - 1, 8, 2, iron)
  layer.rect(x, y + 1, 10, 13, iron)
  layer.rect(x + 1, y + 2, 8, 10, lit ? glass : mix(iron, mood.stone[3]!, 0.5))
  if (lit) layer.rect(x + 3, y + 4, 4, 7, core)
  layer.rect(x + 4, y + 2, 1, 10, mix(iron, glass, 0.4))
}, { lamp: [[10, -88]] }))

const pennants = (['coral', 'gold', 'teal'] as const).map((name) => sprite(`pennant-${name}`, 34, 16, [0, 8], (layer, mood) => {
  layer.poly([[0, 0], [32, 7], [0, 15]], (x, y) => pick(x < 6 ? mood.cream : mood[name], y > 8 ? 0.42 : 0.68))
}))
const mast = sprite('flag-mast', 10, 96, [5, 94], (layer, mood) => {
  layer.rect(3, 4, 3, 90, (x) => pick(mood.wood, 0.9 - (x - 3) * 0.24))
  layer.ellipse(4, 3, 3, 3, mood.gold[3]!)
})
const strings = ([['mill-bunting', 132, 20], ['mill-bunting-short', 74, 12]] as const).map(([name, width, sag]) => sprite(name, width, sag + 16, [0, 2], (layer, mood) => {
  bunting(layer, [0, 2], [width - 1, 4], sag, mood.ink, [mood.coral.slice(2, 5), mood.gold.slice(1, 4), mood.teal.slice(1, 5), mood.cream.slice(1)], 7, 11)
}))

// Turns on the roof: a small gold wave
const vane = sprite('vane', 42, 40, [20, 38], (layer, mood) => {
  layer.rect(19, 8, 2, 30, mood.iron[1]!)
  layer.line([[6, 26], [34, 26]], mood.iron[1]!, 2)
  layer.line(curve([[4, 18], [12, 18], [18, 13], [23, 6], [30, 5], [32, 10], [28, 13]], 8), mood.gold[1]!, 4)
  layer.line(curve([[4, 17], [12, 17], [18, 12], [23, 5], [30, 4], [32, 9], [28, 12]], 8), mood.gold[3]!, 2)
})
const bell = sprite('song-bell', 18, 26, [9, 1], (layer, mood) => {
  layer.rect(8, 0, 2, 6, mood.iron[1]!)
  layer.fill(1, 6, 16, 21, (x, y) => {
    const v = (y - 6) / 15
    return Math.abs(x - 8.5) > 2.6 + v ** 1.8 * 5.4 ? undefined : pick(mood.gold, 0.78 - (x / 18) * 0.5 - (v > 0.86 ? -0.2 : 0))
  })
  layer.ellipse(8.5, 22.5, 2, 2, mood.iron[1]!)
})
const cat = sprite('mill-cat', 40, 18, [20, 16], (layer, mood) => {
  layer.ellipse(19, 11, 13, 6, (x, y) => pick(mood.iron, 0.72 - (y - 5) * 0.06 + (x % 5 === 0 ? 0.1 : 0)))
  layer.ellipse(8, 9, 6, 5, mood.iron[2]!)
  layer.poly([[3, 6], [4, 1], [7, 5]], mood.iron[1]!)
  layer.poly([[9, 5], [12, 1], [12, 6]], mood.iron[1]!)
  layer.line([[5, 10], [7, 10]], mood.iron[0]!)
  layer.line(curve([[30, 13], [36, 12], [34, 16], [22, 16]], 6), mood.iron[1]!, 3)
})
const posts = sprite('mill-post', 12, 40, [6, 37], (layer, mood) => {
  pile(layer, 2, 4, 38, 8, mood.wood, 12)
  cord(layer, [[1, 15], [6, 17], [11, 15]], mood.sand, 2)
})

export const YARD = [stool, sacks, wares, planks, bucket, weeds, flowers, ...lamps, mast, posts]
export const SMALL = [...baskets, ...pennants, ...strings, vane, bell, cat]
