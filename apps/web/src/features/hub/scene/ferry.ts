import type { Atlas } from './atlas'
import type { Ctx } from './canvas'
import type { Spot } from './data'
import { drawGlow, FIRELIGHT, flicker } from './glow'
import type { Layout } from './layouts'
import type { Light } from './light'
import type { Windows } from './town'

// From the foot of the hull
const MAST: Spot = [150, -26]
const BOOM: Spot = [150, -48]

export class Ferry {
  constructor(private readonly atlas: Atlas, private readonly windows: Windows) {}

  private bob = (time: number, tide: boolean) => (tide ? Math.round(Math.sin(time * 0.8) * 1.4) : 0)

  draw(ctx: Ctx, layout: Layout, light: Light, left: number, top: number, time: number, tide: boolean) {
    const { atlas } = this
    const [x, y] = [layout.ferry.x - left, layout.ferry.y - top + this.bob(time, tide)]
    const gust = 0.6 + Math.sin(time * 0.37) * 0.4
    atlas.sway(ctx, 'ferry-sail', x + BOOM[0], y + BOOM[1], 7, (part) => Math.sin(time * 1.7 - part * 4) * (1 - part) * 3.2 * gust, { across: true })
    atlas.draw(ctx, 'mast', x + MAST[0], y + MAST[1])
    atlas.sway(ctx, 'pennant', x + MAST[0] + 1, y + MAST[1] - 198, 3, (part) => Math.sin(time * 5 - part * 6) * part * 2.6, { across: true })
    atlas.draw(ctx, 'ferry-back', x, y)
    this.windows.draw(ctx, 'ferry-back', x, y, light, time)
    atlas.draw(ctx, 'ferry', x, y)
    for (const [lx, ly] of atlas.marks('ferry', 'lamps')) drawGlow(ctx, x + lx, y + ly, 26, FIRELIGHT, light.lamps * flicker(time, 4))
  }
}
