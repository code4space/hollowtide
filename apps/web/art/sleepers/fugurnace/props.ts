import { hex } from '../../kit/color.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { bayer, pick, spread, tones } from '../../scenes/kit/color.ts'
import { Layer } from '../../scenes/kit/layer.ts'
import { lumps } from '../../scenes/kit/nature.ts'
import { drawBubble } from './bubble.ts'

const INK = hex('#2a0c1c')
const HOT = tones('#a82a22', '#e4502a', '#ff8a34', '#ffc04a', '#ffe88a', '#fffdf0')

// Bubbles that nobody has filled yet
const floating = (r: number, turn: number) => () => {
  const layer = new Layer(r * 2 + 12, r * 2 + 18)
  drawBubble(layer, r + 6, r + 12, r, { t: turn, size: 1, cold: 0, cracked: 0, dent: 0 })
  return layer
}

// Four ages of one puff, side by side
const PUFF = 32
const puff = (colours: string[]) => () => {
  const layer = new Layer(PUFF * 4, PUFF)
  const ramp = spread(5, ...colours)
  for (const age of [0, 1, 2, 3]) {
    const next = random(`puff ${age}`)
    const reach = 3 + age * 2.6
    const balls = Array.from({ length: 5 + age }, (_, i) => {
      const turn = (i / (5 + age)) * Math.PI * 2
      return { x: PUFF * (age + 0.5) + Math.cos(turn) * reach * 0.8, y: PUFF / 2 + Math.sin(turn) * reach * 0.7, r: 3.4 + age * 0.9 + next() * 1.4 }
    })
    lumps(layer, balls, ramp, { seed: age + 3, grain: 3, rough: 0.2 })
    // It comes apart from below
    if (age > 1) layer.each((color, x, y) => {
      if (x >= PUFF * age && noise(x / 4, y / 3, 6) > (age === 2 ? 0.7 : 0.48)) layer.set(x, y, color, 0)
      return undefined
    })
  }
  return layer
}

// Glass at full tilt, repeats both ways
const HAIL = 160
function hail(many: number, long: number, seed: string) {
  const layer = new Layer(HAIL, HAIL)
  const next = random(seed)
  const lean = 0.42
  const put = (x: number, y: number, ink: number) => layer.dot(((x % HAIL) + HAIL) % HAIL, ((y % HAIL) + HAIL) % HAIL, ink < 0 ? INK : HOT[ink]!)
  for (let i = 0; i < many; i++) {
    const [x, y, size] = [next() * HAIL, next() * HAIL, long * (0.5 + next() * 0.7)]
    const thick = 1.4 + next() * long * 0.09
    // Point first, with a tail of light
    for (let s = -size * 1.5; s <= size; s += 0.5) {
      const half = s < 0 ? 0.5 : thick * (1 - Math.abs(s / size - 0.3) / 0.8)
      if (s < 0 && bayer(Math.round(s) & 3, i) > 1 + s / (size * 1.6)) continue
      for (let w = -half - 1; w <= half + 1; w += 0.5) {
        const [px, py] = [Math.round(x - s + w * lean), Math.round(y + s * lean + w)]
        if (Math.abs(w) > half) { if (s > 0) put(px, py, -1) } else put(px, py, s < 0 ? 2 : w < -half * 0.2 ? 5 : w < half * 0.4 ? 4 : 3)
      }
    }
  }
  return layer
}

// Fire out of the ground, four frames
const SPOUT = { w: 72, h: 208 }
function spout() {
  const layer = new Layer(SPOUT.w * 4, SPOUT.h)
  for (const frame of [0, 1, 2, 3]) {
    const middle = SPOUT.w * (frame + 0.5)
    for (const [share, ink] of [[1, 1], [0.8, 2], [0.58, 3], [0.36, 4], [0.2, 5]] as const) layer.fill(SPOUT.w * frame, 0, SPOUT.w * (frame + 1) - 1, SPOUT.h - 1, (x, y) => {
      const up = (SPOUT.h - y) / (SPOUT.h * (0.62 + share * 0.38))
      if (up > 1) return undefined
      const lick = (noise(x / 9 + frame * 5, (y + frame * 26) / 22, 7) - 0.5) * 24 * (0.3 + up)
      const wide = 26 * share ** 0.7 * (1.1 - up * 0.75) + Math.max(0, 0.14 - up) ** 2 * 420 * share
      return Math.abs(x + 0.5 - middle + lick) < wide * (1 - up ** 5) ? HOT[ink]! : undefined
    })
    layer.fill(SPOUT.w * frame, 0, SPOUT.w * (frame + 1) - 1, 60, (x, y) => (noise(x / 3 + frame * 9, y / 4, 12) > 0.84 && Math.abs(x - middle) < 22 ? HOT[3 + (x & 1)]! : undefined))
  }
  return layer
}

// Air on its way in, repeats sideways never
function draught() {
  const layer = new Layer(56, 14)
  const inks = tones('#ff9a4a', '#ffd9a0', '#fffbea')
  layer.fill(0, 0, 55, 13, (x, y) => {
    const t = x / 55
    const middle = 3 + Math.sin(t * Math.PI) * 6
    const half = 0.4 + Math.sin(t * Math.PI) * 1.5
    return Math.abs(y - middle) < half && bayer(x, y) < 0.35 + t ? pick(inks, t) : undefined
  })
  return layer
}

export const PROP_PICTURES: Record<string, () => Layer> = {
  float1: floating(24, 0.1), float2: floating(15, 0.5), float3: floating(9, 0.8),
  'puff-dark': puff(['#1f1438', '#3c2850', '#6a4a70', '#9a7690']), 'puff-hot': puff(['#5a1424', '#a83428', '#f0803a', '#ffd67a']),
  hail: () => hail(46, 12, 'hail'), 'hail-near': () => hail(13, 30, 'near hail'), spout, draught,
}
