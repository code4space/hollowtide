import { noise, random, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { rock, tuft } from '../kit/nature.ts'
import { lantern } from '../kit/built.ts'
import { box, coil, cord, grain, pile, sprite } from './kit.ts'
import type { Mood } from './moods.ts'

const fire = sprite('fire-back', 78, 74, [39, 68], (layer, mood) => {
  // Tripod
  for (const [x, y, tip] of [[8, 66, 43], [70, 66, 35], [44, 56, 39]] as const) layer.line([[tip, 0], [39, 7], [x, y]], mood.iron[1]!, 3)
  layer.line([[38, 6], [8, 65]], mood.iron[3]!, 1)
  layer.line([[39, 6], [69, 65]], mood.iron[2]!, 1)
  coilBinding(layer, mood, 39, 8)
  for (let y = 14; y < 27; y++) layer.dot(39 + (y % 3 === 0 ? 1 : 0), y, mood.iron[y % 3 ? 3 : 1]!)
  layer.ellipse(39, 60, 21, 7, mood.iron[0]!)
  layer.ellipse(39, 60, 18, 5.4, mix(mood.iron[0]!, mood.coral[0]!, 0.6))
  for (const [ax, ay, bx, by] of [[25, 62, 50, 54], [54, 62, 30, 54], [30, 65, 49, 64]] as const) {
    layer.line([[ax, ay], [bx, by]], mood.wood[0]!, 6)
    layer.line([[ax, ay - 1], [bx, by - 1]], mood.wood[2]!, 4)
    layer.line([[ax, ay - 2], [bx, by - 2]], mood.wood[4]!, 1)
    layer.ellipse(ax, ay - 0.5, 2, 2.4, mood.wood[5]!)
  }
})
const coilBinding = (layer: Layer, mood: Mood, x: number, y: number) => {
  for (let i = 0; i < 3; i++) layer.rect(x - 2, y + i * 2 - 3, 5, 1, mood.sand[1]!)
}
const kettle = sprite('kettle', 34, 30, [17, 28], (layer, mood) => {
  layer.line(curve([[6, 13], [8, 3], [17, 1], [26, 3], [28, 13]], 8), mood.iron[1]!, 2)
  layer.line(curve([[27, 20], [31, 15], [33, 10]], 6), mood.iron[2]!, 3)
  layer.ellipse(17, 19, 12, 9.4, (x, y) => pick(mood.iron, 0.86 - ((x - 8) / 20) * 0.6 - ((y - 12) / 18) * 0.34 + (x > 9 && x < 12 && y > 12 && y < 20 ? 0.3 : 0)))
  layer.ellipse(17, 11, 8, 2.4, mood.iron[1]!)
  layer.ellipse(17, 10.4, 7, 1.8, mood.iron[3]!)
  layer.rect(16, 7, 3, 3, mood.gold[3]!)
  layer.rect(6, 26, 22, 2, mix(mood.iron[0]!, mood.coral[1]!, 0.4))
})
const fireFront = sprite('fire-front', 50, 16, [25, 11], (layer, mood) => {
  layer.fill(0, 0, 49, 15, (x, y) => {
    const [u, v] = [(x - 24.5) / 23, (y - 3) / 8]
    if (v < 0 && Math.abs(u) < 0.86) return undefined
    const [rim, low] = [Math.hypot(u, v), Math.hypot(u, (y - 7) / 8)]
    if (low > 1 || (rim < 0.86 && y < 9)) return undefined
    if (rim < 1 && rim >= 0.86) return mood.iron[3]!
    return pick(mood.iron, 0.52 - u * 0.24 - ((x + 40) % 8 === 0 ? 0.3 : 0))
  })
})

const LAMPS: Point[] = [[8, 28], [112, 28]]
function awning(layer: Layer, mood: Mood) {
  const [left, right, high, low] = [4, 116, 3, 27]
  const eave = (x: number) => low + Math.sin(((x - left) / (right - left)) * Math.PI) * 3
  layer.poly([[left + 9, high], [right - 9, high + 1], [right, low], [left, low]], (x, y) => {
    const v = (y - high) / (low - high)
    const u = (x - left - 9 * (1 - v)) / (right - left - 18 * (1 - v))
    const stripe = Math.floor(u * 9)
    const cloth: Ramp = stripe % 2 ? mood.cream : mood.coral
    const fold = Math.sin(u * 9 * Math.PI) * 0.09 + (noise(x / 8, y / 11, 15) - 0.5) * 0.16
    const patch = (u > 0.18 && u < 0.29 && v > 0.36 && v < 0.78) || (u > 0.71 && u < 0.8 && v > 0.12 && v < 0.5)
    const hem = patch && ((x + y) % 3 === 0) && (u < 0.2 || u > 0.275)
    return hem ? mood.ink : pick(patch ? mood.teal : cloth, 0.86 - v * 0.24 + fold - (u > 0.5 ? (u - 0.5) * 0.3 : 0))
  })
  layer.rect(left + 9, high - 1, right - left - 17, 1, mood.cream.at(-1)!)
  for (let i = 0; i < 9; i++) {
    const [from, to] = [left + (i * (right - left)) / 9, left + ((i + 1) * (right - left)) / 9]
    const mid = (from + to) / 2
    layer.fill(from, low, to - 0.5, low + 12, (x, y) => {
      const drop = 8.5 - (Math.abs(x - mid) / (to - from)) * 9
      if (y > eave(x) + drop || y < low) return undefined
      return pick(i % 2 ? mood.cream : mood.coral, 0.62 - (y > eave(x) + drop - 1.4 ? 0.3 : 0) - (y < low + 2 ? 0.22 : 0))
    })
  }
}
const shelter = sprite('awning', 120, 132, [60, 130], (layer, mood) => {
  for (const x of [6, 108]) {
    pile(layer, x, 26, 130, 6, mood.wood, x)
    layer.rect(x - 2, 128, 10, 3, mood.stone[1]!)
    layer.rect(x - 1, 126, 8, 3, mood.stone[4]!)
    for (let i = 0; i < 3; i++) layer.rect(x - 1, 42 + i * 2, 8, 1, mood.sand[i % 2 ? 1 : 4]!)
  }
  awning(layer, mood)
  for (const [x, y] of LAMPS) {
    layer.rect(x, y + 7, 1, 6, mood.iron[0]!)
    lantern(layer, x, y + 13, mood.lamp)
  }
}, { lamps: LAMPS.map(([x, y]): Point => [x - 60, y + 16 - 130]) })
const shelterBack = sprite('awning-back', 108, 90, [54, 88], (layer, mood) => {
  for (const x of [6, 97]) pile(layer, x, 2, 88, 5, mood.wood.slice(0, 5), x)
  // Washed blankets on a line
  cord(layer, [[8, 26], [54, 33], [100, 26]], mood.sand, 1)
  for (const [x, w, h, name] of [[20, 24, 34, 'teal'], [48, 16, 24, 'gold'], [68, 25, 38, 'plum']] as const) {
    const ramp = mood[name]
    layer.fill(x, 30, x + w - 1, 30 + h, (px, py) => {
      const v = (py - 30) / h
      if (py < 30 + Math.sin(px / 30) * 2) return undefined
      if (v > 0.9) return px % 2 ? pick(ramp, 0.3) : undefined
      const band = (v > 0.16 && v < 0.22) || (v > 0.68 && v < 0.78)
      return pick(band ? mood.cream : ramp, 0.46 + Math.sin(px / 2.6 + v * 2) * 0.12 - v * 0.12)
    })
  }
})

const rug = sprite('rug', 124, 34, [62, 17], (layer, mood) => {
  layer.fill(0, 1, 123, 32, (x, y) => {
    const v = (y - 1) / 31
    const inset = (1 - v) * 9
    const u = (x - inset) / (123 - inset * 2)
    if (u < 0 || u > 1) return undefined
    const edge = Math.min(u * 11, (1 - u) * 11, v * 5, (1 - v) * 5)
    if ((u < 0.03 || u > 0.97)) return y % 2 ? mood.cream[2]! : undefined
    const wave = Math.abs(((u * 7 + 0.5) % 1) - 0.5) * 2
    const lozenge = wave + Math.abs(v - 0.5) * 2.6 < 0.9
    const heart = wave + Math.abs(v - 0.5) * 2.6 < 0.42
    const weave = (x + y) % 2 ? 0.06 : 0
    if (edge < 0.7) return pick(mood.coral, 0.34 + weave)
    if (edge < 1.1) return pick(mood.gold, 0.62 + weave)
    return heart ? pick(mood.coral, 0.6 + weave) : lozenge ? pick(mood.cream, 0.6 + weave) : pick(mood.teal, 0.36 + weave + (noise(x / 9, y / 4, 5) - 0.5) * 0.2)
  })
  layer.fill(0, 33, 123, 33, (x) => (layer.has(x, 32) ? mood.shade : undefined))
})

const crate = sprite('crate', 52, 48, [22, 46], (layer, mood) => {
  box(layer, { x: 2, y: 46, width: 38, height: 30, depth: 9, wood: mood.wood, iron: mood.iron, seed: 3 })
  // The almanac, open, with a ribbon
  layer.poly([[8, 14], [13, 8], [24, 9], [21, 15]], (x, y) => pick(mood.cream, 0.95 - (y % 2 && x > 11 && x < 21 ? 0.36 : 0)))
  layer.poly([[21, 15], [24, 9], [36, 8], [35, 14]], (x, y) => pick(mood.cream, 0.8 - (y % 2 && x > 25 && x < 34 ? 0.34 : 0)))
  layer.line([[8, 15], [21, 16], [35, 15]], mood.coral[1]!, 1)
  layer.line([[22, 9], [21, 18]], mood.coral[3]!, 1)
})
const barrel = sprite('barrel', 34, 44, [17, 42], (layer, mood) => {
  layer.fill(0, 4, 33, 42, (x, y) => {
    const v = (y - 4) / 38
    const half = 12 + Math.sin(v * Math.PI) * 3.4
    const u = (x - 16.5) / half
    if (Math.abs(u) > 1) return undefined
    const sag = (1 - u * u) * 2.2
    const hoop = [0.12, 0.3, 0.72, 0.9].some((at) => Math.abs((y - sag - 4) / 38 - at + 0.03) < 0.035)
    if (hoop) return pick(mood.iron, 0.78 - (u + 1) * 0.3)
    const stave = Math.floor((Math.asin(Math.max(-1, Math.min(1, u))) / Math.PI + 0.5) * 8)
    const seam = ((Math.asin(Math.max(-1, Math.min(1, u))) / Math.PI + 0.5) * 8) % 1 < 0.14
    return grain(mood.wood, 0.86 - (u + 1) * 0.34 - (seam ? 0.2 : 0) + (spot(stave, 1, 4) - 0.5) * 0.1, y, x, 12)
  })
  layer.ellipse(16.5, 5, 12, 3.6, mood.wood[1]!)
  layer.ellipse(16.5, 5, 10.4, 2.7, (x) => grain(mood.wood, 0.78, x, 3, 13))
})
// The Undertow begins here
const divingBell = sprite('diving-bell', 48, 62, [24, 58], (layer, mood) => {
  layer.fill(0, 8, 47, 52, (x, y) => {
    const down = (y - 9) / 40
    if (down < 0 || down > 1) return undefined
    const u = (x - 23.5) / (8 + Math.sqrt(Math.min(1, down * 1.6)) * 11 + down ** 4 * 2)
    if (Math.abs(u) > 1) return undefined
    return pick(mood.gold, 0.66 - u * 0.34 - u * u * 0.24 + (Math.abs(u + 0.46) < 0.07 ? 0.3 : 0) - (Math.floor(y - 9) % 13 === 0 ? 0.26 : 0))
  })
  layer.rect(1, 48, 46, 4, (x, y) => pick(mood.gold, 0.8 - Math.abs(x - 16) / 52 - (y - 48) * 0.1))
  for (let x = 5; x < 46; x += 6) layer.dot(x, 50, mood.gold.at(-1)!)
  for (const x of [6, 24, 41]) { layer.line([[x, 52], [x, 58]], mood.iron[1]!, 2); layer.ellipse(x, 58, 3, 1.4, mood.iron[0]!) }
  layer.ellipse(23.5, 32, 12, 12, mood.iron[0]!)
  layer.ellipse(23.5, 32, 11, 11, (x, y) => pick(mood.gold, 0.8 - (x + y - 55) / 40))
  layer.ellipse(23.5, 32, 8.4, 8.4, (x, y) => pick(mood.teal, 0.16 + (x + y < 50 ? 0.4 : 0) + (Math.abs(x + y - 46) < 1.5 ? 0.3 : 0)))
  layer.ellipse(23.5, 6, 5, 5, mood.iron[1]!)
  layer.ellipse(23.5, 5.4, 4, 4, mood.iron[3]!)
  layer.each((_, x, y) => { if (Math.hypot(x - 23.5, y - 6) < 2.4) layer.set(x, y, mood.iron[0]!, 0); return undefined })
})
const crates = sprite('crates', 96, 76, [44, 74], (layer, mood) => {
  box(layer, { x: 44, y: 70, width: 38, height: 30, depth: 9, wood: mood.pale, iron: mood.iron, seed: 9 })
  box(layer, { x: 3, y: 74, width: 44, height: 34, depth: 10, wood: mood.wood, iron: mood.iron, seed: 7 })
  box(layer, { x: 13, y: 38, width: 42, height: 26, depth: 9, wood: mood.wood.slice(1), iron: mood.iron, seed: 8, slats: 3 })
  // Painted paw of the ferry company
  for (const [x, y, r] of [[25, 60, 4], [19, 53, 1.8], [24, 50, 1.8], [30, 51, 1.8]] as const) layer.ellipse(x, y, r, r * 0.86, mood.coral[2]!)
})

const net = sprite('net', 92, 36, [46, 33], (layer, mood) => {
  const heap = (x: number) => 12 + 17 * Math.exp(-(((x - 38) / 24) ** 2)) + 9 * Math.exp(-(((x - 70) / 13) ** 2)) - 6 * Math.max(0, Math.abs(x - 46) / 46 - 0.7) * 3
  layer.fill(1, 0, 90, 34, (x, y) => {
    const tall = heap(x) * Math.min(1, Math.min(x, 91 - x) / 9)
    const from = 33 - tall
    if (y < from || y > 33 + Math.sin(x / 9)) return undefined
    const [a, b] = [x + (y - from) * 1.3 + Math.sin(y / 5) * 2, x - (y - from) * 1.3 + Math.sin(x / 9) * 2]
    const knot = Math.abs(a % 6) < 1.2 || Math.abs((b + 400) % 6) < 1.2
    const light = 0.74 - ((y - from) / (tall + 1)) * 0.5 - (x / 92) * 0.16
    return knot ? pick(mood.net, light + 0.2) : pick(mood.net, light - 0.34)
  })
  for (const [x, y] of [[16, 24], [30, 9], [47, 16], [63, 25], [76, 19], [84, 31]] as const) {
    layer.ellipse(x, y, 4, 3.4, (px, py) => pick(mood.coral, 0.8 - (px - x + 4) * 0.06 - (py - y + 3) * 0.07))
    layer.dot(x - 2, y - 1, mood.cream.at(-1)!)
  }
  cord(layer, [[2, 33], [14, 30], [34, 34], [58, 31], [89, 34]], mood.sand, 2)
})

const stone = sprite('stone', 92, 26, [46, 21], (layer, mood) => {
  rock(layer, [[3, 14], [14, 5], [36, 2], [66, 3], [84, 8], [90, 15], [82, 22], [52, 25], [18, 24], [5, 20]], mood.pale, { seed: 31, grain: 9, tall: 0.5, cap: 0.5, rough: 0.2, crack: 0.05 })
  layer.fill(0, 0, 91, 25, (x, y) => (layer.has(x, y) && y > 15 + noise(x / 9, 1, 3) * 3 ? mix(layer.color(x, y), mood.stone[1]!, 0.45) : undefined))
  for (const [x, y] of [[20, 9], [60, 6], [72, 11]] as const) layer.rect(x, y, 5, 1, mood.weed[3]!)
})
const log = sprite('log', 84, 24, [42, 21], (layer, mood) => {
  layer.line(curve([[6, 14], [26, 12], [52, 14], [76, 13]], 10), mood.pale[0]!, 14)
  layer.line(curve([[6, 13], [26, 11], [52, 13], [76, 12]], 10), (x, y) => grain(mood.pale, 0.86 - (y - 6) * 0.055, x, y, 18), 12)
  layer.line(curve([[50, 9], [57, 4], [61, 1]], 5), mood.pale[2]!, 4)
  layer.ellipse(78, 12.5, 4, 6, mood.pale[2]!)
  layer.ellipse(78, 12.5, 2.8, 4.4, mood.pale[4]!)
  layer.ellipse(78, 12.5, 1.2, 2, mood.pale[2]!)
  tuft(layer, 12, 21, 7, mood.weed, 'log')
})

// Broken flags, the sea moved in. Water comes from the engine.
const poolEdge = (x: number, y: number) => {
  const [u, v] = [(x - 62) / 56, (y - 17) / 13]
  return Math.hypot(u, v) + (noise(x / 9, y / 5, 51) - 0.5) * 0.24
}
const pool = sprite('pool', 124, 36, [62, 18], (layer, mood) => {
  layer.fill(0, 0, 123, 35, (x, y) => {
    const at = poolEdge(x, y)
    if (at < 0.82 || at > 1.06) return undefined
    const cell = noise(x / 6, y / 4, 52)
    return pick(mood.stone, (y < 17 ? 0.32 : 0.82) + (cell - 0.5) * 0.3 - (at > 0.98 ? 0.2 : 0))
  })
  const next = random('pool')
  for (let i = 0; i < 15; i++) {
    const angle = next() * Math.PI * 2
    const [x, y, r] = [62 + Math.cos(angle) * 55, 17 + Math.sin(angle) * 13, 2.5 + next() * 3.6]
    layer.ellipse(x, y + 1, r * 1.2, r * 0.8, mood.stone[0]!)
    layer.ellipse(x, y, r * 1.1, r * 0.72, (px, py) => pick(mood.stone, 0.86 - (px - x + r) * 0.05 - (py - y + r) * 0.07))
  }
  for (const [x, y] of [[14, 20], [106, 24], [92, 8], [36, 30]] as const) tuft(layer, x, y, 8, mood.weed, `pool${x}`)
  layer.sprite(['.a.a.', 'aabaa', '.bcb.', 'aabaa', '.a.a.'], { a: mood.coral[3]!, b: mood.coral[4]!, c: mood.gold[4]! }, 97, 24)
})

const board = sprite('board', 54, 72, [27, 70], (layer, mood) => {
  for (const x of [5, 44]) pile(layer, x, 6, 70, 5, mood.wood, x)
  layer.poly([[1, 11], [27, 1], [53, 11], [53, 15], [27, 5], [1, 15]], (x, y) => pick(mood.roofB, 0.8 - (x > 27 ? 0.3 : 0) - ((x + y) % 5 === 0 ? 0.2 : 0)))
  layer.rect(6, 16, 42, 34, mood.wood[0]!)
  layer.rect(7, 17, 40, 32, (x, y) => grain(mood.wood, 0.5 - ((y - 17) % 8 === 0 ? 0.24 : 0), x, y, 21))
  const papers = [[9, 19, 12, 15, 'cream'], [23, 18, 10, 11, 'gold'], [35, 20, 11, 14, 'cream'], [22, 31, 12, 15, 'cream'], [10, 37, 10, 10, 'coral'], [36, 37, 9, 10, 'teal']] as const
  for (const [x, y, w, h, name] of papers) {
    layer.rect(x + 1, y + 1, w, h, mood.wood[0]!)
    layer.rect(x, y, w, h, (px, py) => (py > y + 3 && py < y + h - 1 && (py - y) % 3 === 1 && px > x + 1 && px < x + w - 2 - ((py * 5) % 4) ? mix(mood[name].at(-2)!, mood.ink, 0.55) : pick(mood[name], 0.84)))
    layer.rect(x + Math.floor(w / 2), y, 2, 2, mood.coral[1]!)
  }
})

const bollard = sprite('bollard', 16, 26, [8, 24], (layer, mood) => {
  layer.rect(3, 6, 10, 19, (x) => pick(mood.iron, 0.8 - ((x - 3) / 10) * 0.62))
  layer.rect(1, 2, 14, 6, (x, y) => pick(mood.iron, 0.96 - ((x - 1) / 14) * 0.6 - (y - 2) * 0.06))
  layer.rect(1, 23, 14, 2, mood.iron[0]!)
  for (let i = 0; i < 3; i++) layer.rect(2, 12 + i * 3, 12, 2, (x) => pick(mood.sand, 0.82 - (x / 16) * 0.5 - ((x + i) % 3 === 0 ? 0.24 : 0)))
})
const lampPost = sprite('lamp-post', 24, 112, [8, 110], (layer, mood) => {
  layer.rect(6, 12, 4, 98, (x) => pick(mood.iron, 0.72 - (x - 6) * 0.16))
  layer.rect(3, 104, 10, 6, (x) => pick(mood.iron, 0.7 - (x - 3) * 0.05))
  layer.line(curve([[8, 14], [10, 6], [17, 5], [19, 10]], 8), mood.iron[1]!, 2)
  layer.rect(4, 9, 8, 3, mood.iron[3]!)
  box8(layer, mood, 14, 11)
}, { lamps: [[11, -91]] })
function box8(layer: Layer, mood: Mood, x: number, y: number) {
  const { iron, glass, core } = mood.lamp
  layer.rect(x + 1, y - 1, 8, 2, iron)
  layer.rect(x, y + 1, 10, 13, iron)
  layer.rect(x + 1, y + 2, 8, 10, glass)
  layer.rect(x + 3, y + 4, 4, 7, core)
  layer.rect(x + 4, y + 2, 1, 10, mix(iron, glass, 0.5))
}
const cushion = sprite('cushion', 58, 20, [29, 14], (layer, mood) => {
  layer.ellipse(29, 12, 28, 7.4, mood.coral[0]!)
  layer.ellipse(29, 9.4, 27, 7.2, (x, y) => pick(mood.coral, 0.74 - (x / 58) * 0.3 - (y / 20) * 0.3 + (Math.abs(x - 29) + Math.abs(y - 9) * 2.4 < 5 ? -0.3 : 0)))
  for (const x of [2, 55]) layer.ellipse(x, 10, 2, 2, mood.gold[3]!)
  layer.dot(29, 9, mood.gold[4]!)
})
const ropeCoil = sprite('coil', 34, 22, [17, 18], (layer, mood) => coil(layer, 17, 14, 13, mood.sand))

export const CAMP = [fire, kettle, fireFront, shelter, shelterBack, rug, crate, barrel, divingBell, crates, net, stone, log, pool, board, bollard, lampPost, cushion, ropeCoil]
