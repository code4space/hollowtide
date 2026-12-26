import { hex, type RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, mix, pick, type Ramp } from '../../scenes/kit/color.ts'
import type { Layer, Point } from '../../scenes/kit/layer.ts'
import type { Ball } from '../../scenes/kit/nature.ts'

interface Roll { top: (x: number) => number; bottom: (x: number) => number; seed: number; lip: Ramp }
// One long cloud on its side, lit from under its lip
export function roll(layer: Layer, ramp: Ramp, { top, bottom, seed, lip }: Roll) {
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (x, y) => {
    const [a, b] = [top(x), bottom(x)]
    const ragged = (noise(x / 8, y / 4, seed + 1) - 0.5) * 5
    if (y < a + ragged || y > b + ragged) return undefined
    const across = clamp((y - a) / (b - a), 0, 1)
    // Combed along its length, as if it were turning
    const combed = fbm(x / 74 + across * 1.4, y / 6 + x / 60, seed) - 0.5
    const round = 0.6 - Math.abs(across - 0.28) * 0.95 + combed * 0.75
    if (across > 0.8 + combed * 0.5) return pick(lip, (across - 0.7) * 2.6 + combed * 0.8)
    return pick(ramp, clamp(round + (bayer(x, y) - 0.5) * 0.05, 0, 0.99))
  })
}

// Heaps that catch their light from below
export function bellies(layer: Layer, balls: readonly Ball[], ramp: Ramp, seed: number, wrap = 0) {
  const all = wrap ? balls.flatMap((ball) => [-wrap, 0, wrap].map((by) => ({ ...ball, x: ball.x + by }))) : balls
  const across = wrap || Infinity
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (x, y) => {
    let [best, height]: [Ball | undefined, number] = [undefined, -Infinity]
    const rough = (noise((x % across) / 5, y / 4, seed, wrap ? wrap / 5 : 0) - 0.5) * 3
    for (const ball of all) {
      const flat = ball.flat ?? 0.8
      const inside = 1 - ((x - ball.x) / (ball.r + rough)) ** 2 - ((y - ball.y) / ((ball.r + rough) * flat)) ** 2
      if (inside <= 0) continue
      const near = Math.sqrt(inside) * ball.r + ball.y * 0.5
      if (near > height) [best, height] = [ball, near]
    }
    if (!best) return undefined
    const [dx, dy] = [(x - best.x) / best.r, (y - best.y) / (best.r * (best.flat ?? 0.8))]
    const tone = 0.4 + dy * 0.34 - dx * 0.1 + rough * 0.03 + (y / layer.height - 0.6) * 0.3
    return pick(ramp, clamp(tone + (bayer(x, y) - 0.5) * 0.07, 0, 0.99))
  })
}

// Rain so far away that it stands still
export function curtain(layer: Layer, x: number, top: number, bottom: number, width: number, color: RGB, lean: number, amount: number) {
  layer.fill(0, top, layer.width - 1, bottom, (px, py) => {
    const down = (py - top) / (bottom - top)
    const u = (px - x - lean * down) / (width * (0.8 + down * 0.4))
    if (Math.abs(u) > 0.5) return undefined
    const veil = (1 - Math.abs(u) * 2) * amount * (0.5 + noise((px - lean * down) / 5, 3, 8) * 0.9)
    return veil + (bayer(px, py) - 0.5) * 0.14 > 0.12 ? mix(layer.color(px, py), color, Math.min(0.8, veil)) : undefined
  })
}

interface Plateau { stone: Ramp; edge: RGB; light: RGB; water: (x: number, y: number) => RGB; pools: number; from: number; eye: number }
const CELL = 16
// Columns seen from above: six sides each, and no two of the same height
export function columns(layer: Layer, { stone, edge, light, water, pools, from, eye }: Plateau) {
  const groundOf = (x: number, y: number): Point => { const far = 4600 / (y - eye); return [((x - layer.width / 2) * far) / 62, far * 3] }
  const cellAt = (x: number, y: number) => {
    const [gx, gz] = groundOf(x, y)
    const [q, r] = [(gx * 0.577 - gz / 3) / CELL, (gz * 2) / 3 / CELL]
    let [rq, rr] = [Math.round(q), Math.round(r)]
    const rs = Math.round(-q - r)
    const [dq, dr, ds] = [Math.abs(rq - q), Math.abs(rr - r), Math.abs(rs + q + r)]
    if (dq > dr && dq > ds) rq = -rr - rs
    else if (dr > ds) rr = -rq - rs
    return { id: `${rq},${rr}`, luck: noise(rq * 1.37 + 50, rr * 2.11 + 50, 17), high: noise(rq * 3.1 + 80, rr * 1.7 + 80, 29) }
  }
  const drop = (luck: number) => Math.round((luck - 0.5) * 9)
  layer.fill(0, from, layer.width - 1, layer.height - 1, (x, y) => {
    const near = (y - from) / (layer.height - from)
    const here = cellAt(x, y)
    // The far rim breaks off column by column
    if (y < from + 9 && y < from + 4 + drop(here.high)) return undefined
    const [above, left, right, below] = [cellAt(x, y - 1), cellAt(x - 1, y), cellAt(x + 1, y), cellAt(x, y + 1 + Math.round(near * 3))]
    const wet = here.high < pools && y > from + 12
    if (above.id !== here.id) return above.high > here.high + 0.08 ? edge : mix(stone.at(-1)!, light, 0.45)
    if (left.id !== here.id || right.id !== here.id) return mix(stone[1]!, edge, 0.5)
    if (below.id !== here.id && below.high < here.high - 0.06) return pick(stone, 0.12 + here.luck * 0.1)
    if (wet) return water(x, y)
    const grain = (noise(x / (2 + near * 5), y / 2.4, 5) - 0.5) * 0.2
    return pick(stone, clamp(0.34 + here.luck * 0.42 + grain - near * 0.12 + (bayer(x, y) - 0.5) * 0.05, 0, 0.99))
  })
}

// A wall of cloud, and nothing at all in the middle of it
export function whirl(layer: Layer, ramp: Ramp, { x: cx, y: cy, rx, ry, seed }: { x: number; y: number; rx: number; ry: number; seed: number }) {
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (x, y) => {
    const [dx, dy] = [(x - cx) / rx, (y - cy) / ry]
    const far = Math.hypot(dx, dy)
    const turn = Math.atan2(dy, dx)
    const arms = turn / (Math.PI * 2) * 5 + Math.log(far + 0.05) * 2.1
    // Read on a circle, so it closes without a seam
    const [ca, sa] = [Math.cos(turn + Math.log(far + 0.05) * 1.6), Math.sin(turn + Math.log(far + 0.05) * 1.6)]
    const cloudy = fbm(ca * 3.4 + 9, sa * 3.4 + far * 5.5 + 9, seed)
    const rim = 1 + (cloudy - 0.5) * 0.3
    if (far < rim) return undefined
    const lip = Math.max(0, 1 - (far - rim) * 5.5)
    const band = Math.sin(arms * Math.PI * 2) * 0.13
    return pick(ramp, clamp(0.5 + band + (cloudy - 0.5) * 1.3 - (far - 1) * 0.16 + lip * 0.42 - dy * 0.05 + (bayer(x, y) - 0.5) * 0.06, 0, 0.99))
  })
}

export const heap = (seed: string, count: number, width: number, [low, high]: readonly [number, number], [small, large]: readonly [number, number]): Ball[] => {
  const next = random(seed)
  return Array.from({ length: count }, (_, i) => ({ x: ((i + next() * 0.8) / count) * width, y: low + (high - low) * next(), r: small + (large - small) * next() ** 1.4, flat: 0.66 + next() * 0.24 }))
}
export const INK = hex('#080a20')
