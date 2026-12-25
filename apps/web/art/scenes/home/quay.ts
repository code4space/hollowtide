import { noise, random, spot } from '../kit/chance.ts'
import { mix, pick } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { facets } from '../kit/chance.ts'
import { ground, pebbles, tuft } from '../kit/nature.ts'
import { grain, pile, sprite } from './kit.ts'
import type { Mood } from './moods.ts'

export const QUAY = { width: 880, back: 6, front: 124, height: 196 }
const MIDDLE = QUAY.width / 2
// Where stone gives way to timber
const seamAt = (y: number) => 566 + (y - QUAY.back) * 0.42

const ROWS = Array.from({ length: 11 }, (_, i) => Math.round(QUAY.back + 5 + 113 * ((i / 10) * 0.72 + (i / 10) ** 2 * 0.28)))

function paving(layer: Layer, mood: Mood) {
  const speck = facets(3, 2, 91)
  for (let row = 0; row < ROWS.length - 1; row++) {
    const [top, bottom] = [ROWS[row]!, ROWS[row + 1]!]
    const spread = 0.86 + (row / 10) * 0.3
    const next = random(`paving${row}`)
    let left = -560 + next() * 30
    while (left < 460) {
      const wide = 24 + next() * 30
      const luck = next()
      const [from, to] = [left, left + wide]
      const lean = (x: number, y: number) => MIDDLE + x * (spread + ((y - top) / (bottom - top)) * 0.03)
      layer.poly([[lean(from, top), top], [lean(to, top), top], [lean(to, bottom), bottom], [lean(from, bottom), bottom]], (x, y) => {
        const [near, right] = [y >= bottom - 1, x >= lean(to, y) - 1.4]
        if (near || right) return mood.joint[near ? 0 : 1]!
        const lit = y === top || x < lean(from, y) + 0.8
        const worn = noise(x / 11, y / 6, 14) - 0.5
        const cell = speck(x, y)
        const chip = cell.luck > 0.93 ? -0.1 : cell.luck < 0.05 ? 0.08 : 0
        const side = Math.max(0, Math.abs(x - 470) / 440 - 0.35) * 0.3
        return pick(mood.flag, 0.66 + (luck - 0.5) * 0.2 + worn * 0.2 + chip + (lit ? 0.12 : 0) - side - (row / 10) * 0.05)
      })
      left = to
    }
  }
}

function decking(layer: Layer, mood: Mood) {
  let y = QUAY.back + 5
  for (let row = 0; y < QUAY.front; row++) {
    const tall = Math.round(7 + row * 0.55)
    const joint = (spot(row, 4, 6) * 90) | 0
    layer.fill(500, y, QUAY.width - 1, Math.min(y + tall - 1, QUAY.front), (x, py) => {
      if (x < seamAt(py)) return undefined
      const part = py - y
      const board = Math.floor((x + joint) / 96)
      if (part === tall - 1) return mood.deck[0]!
      if ((x + joint) % 96 === 0) return mood.deck[1]!
      const nail = part === Math.floor(tall / 2) && ((x + joint) % 96 === 3 || (x + joint) % 96 === 93)
      if (nail) return mood.iron[1]!
      return grain(mood.deck, 0.62 + (spot(board, row, 8) - 0.5) * 0.24 + (part === 0 ? 0.14 : 0) - Math.max(0, x - 700) / 900, x + board * 57, part, row)
    })
    y += tall
  }
  layer.fill(560, QUAY.back + 5, 640, QUAY.front, (x, py) => (Math.abs(x - seamAt(py)) < 1.5 ? mood.iron[1]! : Math.abs(x - seamAt(py) - 2.4) < 1 ? mood.deck.at(-1)! : undefined))
}

// Loose sand the wind leaves in corners, grass in the joints
function drift(layer: Layer, mood: Mood) {
  layer.fill(0, QUAY.back + 4, QUAY.width - 1, QUAY.front, (x, y) => {
    const heap = noise(x / 46, y / 13, 33) * 0.7 + noise(x / 9, y / 4, 34) * 0.3
    const edge = Math.max(0, 1 - (y - QUAY.back) / 20) * 0.12 + Math.max(0, (y - 108) / 16) * 0.08
    return heap + edge > 0.74 ? mix(layer.color(x, y), pick(mood.sand, 0.4 + heap * 0.4), heap + edge > 0.8 ? 0.7 : 0.4) : undefined
  })
  for (const [x, row, size] of [[70, 3, 7], [214, 6, 6], [352, 2, 5], [470, 7, 7], [528, 1, 5], [160, 9, 8], [398, 9, 6], [300, 4, 5]] as const) tuft(layer, x, ROWS[row]!, size, mood.weed, `grass${x}`)
}

function face(layer: Layer, mood: Mood) {
  const { front, height, width } = QUAY
  layer.fill(0, front, width - 1, front + 7, (x, y) => {
    const timber = x > seamAt(front)
    const block = Math.floor((x + 13) / 47)
    if (y === front) return (timber ? mood.deck : mood.flag).at(-1)!
    if (!timber && (x + 13) % 47 === 0) return mood.joint[0]!
    return timber ? grain(mood.deck, 0.44, x, y, 71) : pick(mood.flag, 0.56 + (spot(block, 1, 72) - 0.5) * 0.18 - (y > front + 5 ? 0.24 : 0))
  })
  layer.fill(0, front + 8, width - 1, height - 1, (x, y) => {
    const deep = (y - front - 8) / (height - front - 8)
    const timber = x > seamAt(front)
    const row = Math.floor((y - front - 8) / 12)
    const block = Math.floor((x + (row % 2) * 19) / 38)
    const seam = (y - front - 8) % 12 === 0 || (x + (row % 2) * 19) % 38 === 0
    const damp = noise(x / 13, 3, 73) * 0.35 + deep > 0.62
    if (timber) return pick(mood.iron, 0.14 + noise(x / 30, y / 9, 74) * 0.18)
    const tone = 0.44 + (spot(block, row, 75) - 0.5) * 0.2 - deep * 0.3 - (seam ? 0.2 : 0) - (y < front + 11 ? 0.2 : 0)
    return damp ? mix(pick(mood.stone, tone), mood.weed[noise(x / 4, y / 3, 76) > 0.55 ? 2 : 1]!, 0.55) : pick(mood.stone, tone)
  })
  for (let x = 632; x < width; x += 62) pile(layer, x, front + 6, height, 15, mood.wood, x)
  for (const x of [118, 306, 498]) {
    const ring = curve([[x - 5, front + 18], [x - 7, front + 27], [x, front + 33], [x + 7, front + 27], [x + 5, front + 18]], 6)
    layer.rect(x - 7, front + 14, 14, 5, mood.iron[2]!)
    layer.line(ring, mood.iron[1]!, 3)
    layer.line(ring, mood.iron[3]!, 1)
  }
}

const quay = sprite('quay', QUAY.width, QUAY.height, [0, 0], (layer, mood) => {
  paving(layer, mood)
  decking(layer, mood)
  drift(layer, mood)
  // Kerb along the sea
  layer.fill(0, QUAY.back, QUAY.width - 1, QUAY.back + 4, (x, y) => {
    const timber = x > seamAt(y)
    const block = Math.floor((x + 9) / 34)
    if (y === QUAY.back) return (timber ? mood.deck : mood.flag).at(-1)!
    if (y === QUAY.back + 4) return (timber ? mood.deck : mood.joint)[0]!
    return timber ? grain(mood.deck, 0.8, x, y, 60) : pick(mood.flag, 0.8 + (spot(block, 2, 61) - 0.5) * 0.2 - ((x + 9) % 34 === 0 ? 0.4 : 0))
  })
  face(layer, mood)
})

const FLATS = { width: 880, height: 58 }
// The bed the sea left, holes stay open for the water below
const inSheet = (x: number, y: number) => {
  const near = y / FLATS.height
  const depth = 60 / (y + 16)
  const field = noise(((x - 400) * depth) / 40 + 20, depth * 7 + 6, 41) * 0.6 + noise(((x - 400) * depth) / 15 + 20, depth * 15 + 6, 42) * 0.4
  const channel = 1 - Math.abs(x - (452 + Math.sin(near * 4.4) * 46 * (0.4 + near))) / (70 + near * 90)
  return field + Math.max(-0.3, channel * 0.36) + (near < 0.12 ? 0.6 : 0) > 0.52
}
const flats = sprite('flats', FLATS.width, FLATS.height, [0, 0], (layer, mood) => {
  ground(layer, mood.sand, { top: 2, horizon: -30, seed: 14, scale: 1.3, stretch: 1.1, bias: 0.52, edge: 0.2, flat: 0.8 }, (x, y) => !inSheet(x, y))
  layer.each((color, x, y) => {
    if (!layer.has(x, y + 1) && y < FLATS.height - 1) return mix(color, mood.shade, 0.42)
    if (!layer.has(x, y - 1)) return mix(color, mood.rim, 0.5)
    return Math.sin((60 / (y + 14)) * 40 + noise(x / 30, y / 14, 3) * 7) > 0.88 && noise(x / 40, y / 10, 8) > 0.52 ? mix(color, mood.sand[0]!, 0.3) : undefined
  })
  pebbles(layer, 70, 14, mood.pebble, 'flats', (x, y) => layer.has(Math.round(x), Math.round(y)), 0.7)
})

export const GROUND = [flats, quay]
