import { hex } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { pick, spread } from '../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../scenes/kit/layer.ts'
import { INK, paint, type Pieces, veil, VELLUM, WASH } from './kit.ts'

const PERIOD = 256
const DEEP = spread(7, '#15294f', '#1f4a74', '#33768f', '#6fb0ab', '#b9d9c4')

const FOAM = hex('#fff9e8')

// One curling crest, x from its back to its lip
const CREST: readonly Point[] = [[-44, 57], [-30, 42], [-17, 24], [-3, 10], [12, 4], [26, 6], [35, 14], [37, 24], [32, 31]]
const CURL: readonly Point[] = [[32, 31], [30, 24], [24, 19], [16, 20], [10, 27], [8, 37], [13, 48], [26, 57]]

function crest(layer: Layer, left: number, floor: number, size: number, seed: number) {
  const at = ([x, y]: Point): Point => [left + x * size, floor - (56 - y) * size]
  const back = curve(CREST.map(at), 9)
  const inner = curve(CURL.map(at), 9)
  // The dark barrel below the lip
  layer.poly(inner, (_x, y) => pick(DEEP, 0.24 - ((floor - y) / (50 * size)) * 0.2))
  layer.poly([...back, ...inner], (x, y) => {
    const up = (floor - y) / (50 * size)
    const flow = Math.sin((x - left) / (3.1 * size) + up * 4.2 + noise(x / 9, y / 9, seed) * 2.4)
    return pick(DEEP, 0.12 + up * 0.52 + flow * 0.15 + (x - left > 6 * size ? -0.12 : 0))
  })
  // Engraved lines follow the pull of the water
  for (let i = 1; i < 6; i++) {
    const t = i / 6
    const line = CREST.slice(0, 7).map(([x, y], n): Point => {
      const [cx, cy] = [...CURL].reverse()[Math.min(CURL.length - 1, n + 1)]!
      return at([x + (cx - x) * t, y + (cy - y) * t])
    })
    curve(line, 9).forEach(([x, y], n) => { if (layer.has(Math.round(x), Math.round(y)) && noise(n / 5, i, seed) > 0.3) layer.dot(x, y, i % 2 ? DEEP[5]! : DEEP[0]!) })
  }
  layer.line(back, INK, 1.8)
  layer.line(inner, INK, 1)
  // Claws of foam that have hung there for forty years
  const lip = back.slice(Math.floor(back.length * 0.36))
  const lumps = lip.map(([x, y], i) => ({ x, y, r: (1.1 + noise(i / 1.7, 7, seed) * 2.7 * Math.sin((i / lip.length) * Math.PI * 0.86 + 0.42)) * size }))
  // Fingers reach down and never land
  lumps.forEach(({ x, y, r }, i) => {
    if (i % 5 !== 2 || i < lip.length * 0.3) return
    const long = (3 + noise(i, 3, seed) * 4) * size
    layer.line([[x, y], [x - long * 0.7, y + long]], INK, r + 1.6)
    layer.line([[x, y], [x - long * 0.62, y + long * 0.86]], FOAM, Math.max(1, r * 0.8))
  })
  for (const { x, y, r } of lumps) layer.ellipse(x, y, r + 1, r + 1, INK)
  for (const { x, y, r } of lumps) layer.ellipse(x, y, r, r, FOAM)
  lumps.forEach(({ x, y, r }, i) => { if (i % 3 === 0) layer.dot(x + r * 0.4, y + r * 0.6, WASH[3]!) })
  for (let i = 0; i < 5; i++) layer.dot(left + (30 + noise(i, 5, seed) * 14) * size, floor - (56 - 34 - noise(i, 6, seed) * 12) * size, i % 2 ? FOAM : INK)
}

const held = () => paint(PERIOD, 58, (layer) => {
  // Standing wall behind the crests
  layer.fill(0, 20, PERIOD - 1, 57, (x, y) => {
    const top = 25 + Math.round((noise(x / 32, 2, 5, 8) - 0.5) * 7)
    if (y < top) return undefined
    if (y === top) return INK
    if (y < top + 3) return VELLUM[5]!
    const bars = Math.sin((x * Math.PI * 2) / 8 + noise(x / 16, y / 18, 9, 16) * 5)
    return pick(DEEP, 0.52 - ((y - top) / 34) * 0.36 + bars * 0.09)
  })
  const crests = [[214, 0.72, 4], [62, 0.8, 1], [150, 0.86, 3], [104, 1, 2], [10, 0.92, 5]] as const
  for (const [x, size, seed] of crests) for (const shift of [-PERIOD, 0, PERIOD]) crest(layer, x + shift, 57, size, seed)
  // The foot thins out into waterlines, nobody measured it
  for (let y = 44; y < 58; y++) for (let x = 0; x < PERIOD; x++) {
    const fade = (y - 43) / 14
    if (noise(x / 8, Math.floor(y / 2) * 3, 12, 32) < fade * (y % 2 ? 1.25 : 0.62)) layer.set(x, y, [0, 0, 0], 0)
  }
})

// After the story: a sea like any other
const calm = () => paint(PERIOD, 58, (layer) => {
  for (let row = 0; row < 4; row++) for (let i = 0; i < 16; i++) {
    const [x, y] = [i * 16 + (row % 2) * 8, 18 + row * 9]
    const share = 0.75 - row * 0.15
    for (let dx = 0; dx < 14; dx++) {
      const rise = Math.round(Math.sin((dx / 13) * Math.PI) * 3 - (dx > 9 ? (dx - 9) * 0.8 : 0))
      if (noise((x + dx) / 6, row, 15, 0) > 0.2) veil(layer, (x + dx) % PERIOD, y - rise, WASH[row > 1 ? 2 : 1]!, share)
      if (dx > 2 && dx < 11) veil(layer, (x + dx) % PERIOD, y - rise + 1, WASH[3]!, share * 0.5)
    }
  }
})

export const WAVES: Pieces = { 'wave-held': held, 'wave-calm': calm }
