import type { Ctx, Spot } from '../../../../stage/canvas'
import { bar, chance } from '../../../../stage/strokes'

const { hypot, max, round } = Math

// White and violet lightning, thin as a thread or as thick as a trunk
export function bolt(ctx: Ctx, from: Spot, to: Spot, salt: number, sway: number, size = 1) {
  const long = hypot(to[0] - from[0], to[1] - from[1])
  const count = max(3, round(long / 9))
  const points = Array.from({ length: count + 1 }, (_, i): Spot => {
    const share = i / count
    const off = i === 0 || i === count ? 0 : 1
    return [from[0] + (to[0] - from[0]) * share + (chance(i, salt) - 0.5) * sway * off, from[1] + (to[1] - from[1]) * share + (chance(i, salt + 1) - 0.5) * sway * 0.5 * off]
  })
  for (const [ink, wide] of [['#6a4ee0', size + 2], ['#b9a2ff', size + 1], ['#ffffff', size]] as const) points.slice(1).forEach((point, i) => bar(ctx, points[i]!, point, ink, wide))
}
