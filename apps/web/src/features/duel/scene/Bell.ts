import type { Art } from '../../../stage/art'
import type { Ctx, RGB } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'

const SWING = 5.4
const SHINE: RGB = [120, 84, 30]

// Keeps swinging while somebody is called
export class Bell {
  private time = 0
  private power = 0
  private waves: number[] = []
  calling = false

  constructor(private readonly art: Art) {}

  get busy() {
    return this.power > 0.12
  }

  strike() {
    this.power = 1
    this.time = 0
    this.waves = [0, -0.22, -0.44]
  }

  settle() {
    this.power = 0
    this.waves = []
  }

  step(dt: number) {
    const before = Math.sin(this.time * SWING)
    this.time += dt
    this.power = Math.max(this.calling ? 0.62 : 0, this.power - dt * 0.24)
    this.waves = this.waves.map((age) => age + dt).filter((age) => age < 1)
    // Each time it passes the middle, it sounds
    if (this.calling && before < 0 && Math.sin(this.time * SWING) >= 0) this.waves.push(0)
  }

  draw(ctx: Ctx, x: number, y: number) {
    const [hx, hy] = this.art.marks('gallows', 'hook')[0]!
    this.art.draw(ctx, 'gallows', x, y)
    const lean = Math.sin(this.time * SWING) * this.power
    const middle = y + hy + 24
    drawGlow(ctx, x, middle, 46, SHINE, 0.5 + this.power * 0.5)
    this.art.draw(ctx, `bell-${2 + Math.round(lean * 2)}`, x + hx, y + hy)
    for (const age of this.waves) if (age > 0) drawRing(ctx, x, middle, 24 + age * 46, 22 + age * 40, '#ffe6a0', (1 - age) * 0.8, 5)
  }
}
