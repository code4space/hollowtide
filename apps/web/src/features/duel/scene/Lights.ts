import type { Art } from '../../../stage/art'
import type { Ctx, RGB, Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import type { Mood } from './Challengers'

const WARM: RGB = [110, 70, 24]
const APART = 15
const CORD = '#171231'

// Cord of bulbs across the ring
export class Lights {
  mood: Mood = 'none'
  private time = 0

  constructor(private readonly art: Art) {}

  step(dt: number) {
    this.time += dt
  }

  draw(ctx: Ctx, width: number, bell: { x: number; y: number }) {
    const top = bell.y - 100
    this.span(ctx, [-8, top - 8], [bell.x - 26, top + 12], () => true)
    this.span(ctx, [bell.x + 26, top + 12], [width + 8, top - 8], this.mood === 'none' ? () => false : this.mood === 'search' ? (i) => (i + 60 - Math.floor(this.time * 7)) % 4 < 2 : () => true)
  }

  private span(ctx: Ctx, [ax, ay]: Spot, [bx, by]: Spot, isLit: (index: number) => boolean) {
    const long = bx - ax
    if (long < APART) return
    const count = Math.round(long / APART)
    const sag = Math.min(18, long * 0.08)
    const at = (t: number): Spot => [ax + long * t, ay + (by - ay) * t + Math.sin(t * Math.PI) * sag]
    ctx.fillStyle = CORD
    for (let x = 0; x < long; x++) ctx.fillRect(Math.round(ax + x), Math.round(at(x / long)[1]), 1, 1)
    for (let i = 0; i < count; i++) {
      const [x, y] = at((i + 0.5) / count)
      const lit = isLit(i)
      this.art.draw(ctx, lit ? 'bulb-lit' : 'bulb', x, y)
      if (lit) drawGlow(ctx, x, y + 3, 12, WARM, 0.8)
    }
  }
}
