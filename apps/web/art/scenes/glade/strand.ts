import { clamp } from '../../kit/math.ts'
import { noise } from '../kit/chance.ts'
import { pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { lit } from '../kit/nature.ts'

export interface Strand {
  path: readonly Point[]
  // Half width from the first point to the last
  girth: readonly number[]
  seed: number
  shade?: number
  // Share of the upward side that is overgrown
  moss?: number
}

const along = (stops: readonly number[], t: number) => {
  const at = clamp(t) * (stops.length - 1)
  const low = Math.min(Math.floor(at), stops.length - 2)
  return stops[low]! + (stops[low + 1]! - stops[low]!) * (at - low)
}

// A grown limb: round, grooved along its length, edges in shadow
export function strand(layer: Layer, { path, girth, seed, shade = 0, moss = 0 }: Strand, bark: Ramp, green: Ramp) {
  const spine = curve(path, 14)
  const walked = [0]
  spine.slice(1).forEach(([x, y], i) => walked.push(walked[i]! + Math.hypot(x - spine[i]![0], y - spine[i]![1])))
  const total = walked.at(-1)!
  const widest = Math.max(...girth) + 1
  const [xs, ys] = [spine.map(([x]) => x), spine.map(([, y]) => y)]
  layer.fill(Math.min(...xs) - widest, Math.min(...ys) - widest, Math.max(...xs) + widest, Math.max(...ys) + widest, (x, y) => {
    let best = { gap: Infinity, side: 0, at: 0, nx: 0, ny: 0 }
    for (let i = 0; i < spine.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [spine[i]!, spine[i + 1]!]
      const [dx, dy] = [bx - ax, by - ay]
      const long = Math.hypot(dx, dy) || 1
      const part = clamp(((x - ax) * dx + (y - ay) * dy) / (long * long))
      const [ox, oy] = [x - ax - dx * part, y - ay - dy * part]
      const gap = Math.hypot(ox, oy)
      if (gap < best.gap) best = { gap, side: Math.sign(ox * dy - oy * dx) || 1, at: walked[i]! + long * part, nx: dy / long, ny: -dx / long }
    }
    const wide = along(girth, best.at / total)
    if (best.gap > wide) return undefined
    const u = (best.gap / wide) * best.side
    const tone = lit(best.nx * u * 0.95, best.ny * u * 0.95)
    const groove = noise(best.at / 15 + seed, u * 2.7 + 9, seed) - 0.5
    const crack = noise(best.at / 22 + 3, u * 4.4 + 30, seed + 5) > 0.7 ? 0.14 : 0
    const edge = Math.abs(u) > 1 - 1.3 / wide ? 0.2 : 0
    if (moss && best.ny * u < -0.25 && noise(x / 5, y / 3.4, seed + 2) + moss * 0.5 > 0.82) return pick(green, tone + 0.06 + (noise(x / 1.7, y / 1.4, seed) - 0.5) * 0.5 - shade)
    return pick(bark, tone * 0.86 + groove * 0.42 - crack - edge - shade)
  })
}
