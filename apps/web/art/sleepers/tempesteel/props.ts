import { hex } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { mix, spread, tones } from '../../scenes/kit/color.ts'
import { Layer, type Point } from '../../scenes/kit/layer.ts'
import { lumps, type Ball } from '../../scenes/kit/nature.ts'

const cells = (w: number, h: number, count: number, paint: (cell: Layer, i: number) => void) => {
  const sheet = new Layer(w * count, h)
  for (let i = 0; i < count; i++) {
    const cell = new Layer(w, h)
    paint(cell, i)
    sheet.stamp(cell, i * w, 0)
  }
  return sheet
}

// A cloud for one person only. Dark, lit, and both again in gold when the eel is next
const CLOUDLET = { w: 64, h: 36 }
const HEAPS: Ball[] = [{ x: 14, y: 22, r: 9 }, { x: 24, y: 14, r: 10 }, { x: 36, y: 11, r: 10 }, { x: 48, y: 17, r: 10 }, { x: 32, y: 22, r: 11 }, { x: 44, y: 23, r: 8 }, { x: 55, y: 24, r: 6 }, { x: 21, y: 25, r: 7 }]
function cloudlet() {
  const dark = [spread(7, '#171a3d', '#2b3163', '#4c578f', '#8794c4', '#c9d3ee'), spread(7, '#4a2a3e', '#8a4f3e', '#c98a48', '#f2c867', '#fff3bd')]
  return cells(CLOUDLET.w, CLOUDLET.h, 4, (cell, i) => {
    const gold = i > 1
    const flashes = i % 2 === 1
    lumps(cell, HEAPS, dark[gold ? 1 : 0]!, { seed: 7, grain: 3 })
    if (flashes) cell.each((color, x, y) => {
      const near = 1 - Math.hypot((x - 33) / 22, (y - 24) / 12)
      return near > 0 ? mix(color, hex(near > 0.45 ? '#fffbe0' : '#ffe06a'), Math.min(0.94, near * 1.5)) : undefined
    })
    cell.each((color, x, y) => (cell.has(x, y + 1) ? undefined : mix(color, hex(gold ? '#fff0a0' : '#ffd84a'), flashes ? 0.95 : 0.55)))
    cell.outline(hex('#0e0f29'))
  })
}

// Straight from the top of the sky, and never the same way twice
const BOLT = { w: 88, h: 300, tip: 44 }
function bolt() {
  const inks = tones('#ff9d2e', '#ffd84a', '#fff6b8', '#ffffff')
  return cells(BOLT.w, BOLT.h, 3, (cell, i) => {
    const next = random(`bolt${i}`)
    const path: Point[] = [[BOLT.tip + (next() - 0.5) * 40, -4]]
    for (let y = 14 + next() * 14; y < BOLT.h - 16; y += 12 + next() * 24) {
      const left = path.length % 2 ? 1 : -1
      const room = 25 * (1 - (y / BOLT.h) ** 3)
      path.push([BOLT.tip + left * (0.3 + next() * 0.7) * room, y])
    }
    path.push([BOLT.tip, BOLT.h - 3])
    const twigs = path.slice(1, -2).filter((_, at) => at % 2 === 0).map(([x, y]): Point[] => {
      const way = x > BOLT.tip ? 1 : -1
      return [[x, y], [x + way * (6 + next() * 8), y + 10 + next() * 8], [x + way * (5 + next() * 10), y + 24 + next() * 14]]
    })
    for (const [ink, main, thin] of [[inks[0]!, 9, 5], [inks[1]!, 7, 3], [inks[2]!, 4, 1], [inks[3]!, 2, 0]] as const) {
      if (thin) for (const twig of twigs) cell.line(twig, ink, (t) => Math.max(1, thin * (1 - t * 0.8)))
      cell.line(path, ink, (t) => main * (0.75 + t * 0.35))
    }
  })
}

// The hair of the ground stands up
const RING = { w: 92, h: 30 }
const ring = () => cells(RING.w, RING.h, 3, (cell, i) => {
  const [cx, cy] = [RING.w / 2, 17]
  for (let a = 0; a < 200; a++) {
    const angle = (a / 200) * Math.PI * 2
    const jag = (noise(a / 5, i * 9, 4) - 0.5) * 7
    const [x, y] = [cx + Math.cos(angle) * (39 + jag * 0.6), cy + Math.sin(angle) * (10 + jag * 0.4)]
    cell.fill(x, y, x + 1, y, hex(noise(a / 3, i, 8) > 0.5 ? '#fff6b8' : '#ffd84a'))
    if ((a + i * 7) % 23 === 0) cell.line([[x, y], [x + (a % 2 ? 2 : -2), y - 4], [x + (a % 2 ? -1 : 1), y - 8]], hex('#fff6b8'))
  }
})

const WET = { w: 192, h: 192 }
function rain() {
  const layer = new Layer(WET.w, WET.h)
  const next = random('rain')
  const inks = tones('#5f8ba0', '#8fc0cc', '#d5f3ee')
  for (let i = 0; i < 66; i++) {
    const [x, y, long] = [next() * WET.w, next() * WET.h, 7 + next() * 10]
    for (let s = 0; s < long; s++) layer.set(Math.floor(x - s * 0.34 + WET.w) % WET.w, Math.floor(y + s) % WET.h, inks[i % 9 === 0 ? 2 : i % 2]!)
  }
  return layer
}
// Rain that has stopped where it was, and thinks about going back
function drops() {
  const layer = new Layer(WET.w, WET.h)
  const next = random('drops')
  for (let i = 0; i < 30; i++) {
    const [x, y, big] = [4 + next() * (WET.w - 8), 5 + next() * (WET.h - 10), i % 4 === 0]
    layer.ellipse(x, y, big ? 2.4 : 1.5, big ? 3 : 2, hex('#7fc4ec'))
    layer.ellipse(x - 0.4, y - 0.6, big ? 1.3 : 0.8, big ? 1.7 : 1, hex('#d8f6ff'))
    layer.dot(x - 0.8, y - 1, hex('#ffffff'))
  }
  return layer
}

const PUFF = { w: 40, h: 36 }
const puffs = () => cells(PUFF.w, PUFF.h, 3, (cell, i) => {
  const next = random(`puff${i}`)
  const balls = Array.from({ length: 6 }, (): Ball => ({ x: 20 + (next() - 0.5) * 20, y: 19 + (next() - 0.5) * 14, r: 6 + next() * 6 }))
  lumps(cell, balls, spread(6, '#4a557f', '#7482a8', '#a9b5cf', '#eef4fb'), { seed: i + 2, grain: 3 })
  cell.outline(hex('#1a1d40'))
})

// One half of a wall of cloud, ragged where it meets the other. Goes on above and below
const HALF = { w: 600, h: 400, edge: 60 }
function half() {
  const { w, h, edge } = HALF
  const layer = new Layer(w, h)
  layer.fill(0, 0, w - edge, h - 1, hex('#93abd0'))
  const next = random('half')
  const row = (many: number, x: number, wander: number, r: number): Ball[] => Array.from({ length: many }, (_, i) => {
    const ball = { x: x + (next() - 0.5) * wander, y: ((i + next() * 0.7) / many) * h, r: r * (0.7 + next() * 0.6) }
    return [ball, { ...ball, y: ball.y - h }, { ...ball, y: ball.y + h }]
  }).flat()
  const inks = spread(8, '#5d79a8', '#8ea9d0', '#bed3ea', '#f1f9ff')
  for (let x = 10; x < w - edge * 2; x += 38) lumps(layer, row(11, x, 40, 34), inks, { seed: x, grain: 5 })
  lumps(layer, [...row(12, w - 74, 26, 30), ...row(20, w - 46, 24, 15)], inks, { seed: 12, grain: 4 })
  return layer
}

// Air on its way to the middle
const TIGHT = { w: 480, h: 360 }
function tight() {
  const layer = new Layer(TIGHT.w, TIGHT.h)
  const next = random('tight')
  const inks = tones('#8fb4e4', '#c8e2ff', '#ffffff')
  for (let i = 0; i < 120; i++) {
    const angle = (i / 120) * Math.PI * 2 + next() * 0.05
    const [from, long] = [0.5 + next() * 0.34, 0.1 + next() * 0.24]
    const at = (far: number): Point => { const turn = angle + (1 - far) * 0.5; return [TIGHT.w / 2 + Math.cos(turn) * far * TIGHT.w * 0.56, TIGHT.h / 2 + Math.sin(turn) * far * TIGHT.h * 0.56] }
    layer.line([at(from), at(from + long / 2), at(from + long)], inks[i % 7 === 0 ? 2 : i % 2]!, i % 7 === 0 ? 2 : 1)
  }
  return layer
}

export const PROP_PICTURES: Record<string, () => Canvas> = { cloudlet, bolt, ring, rain, drops, puffs, half, tight }
