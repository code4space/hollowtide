import type { Ctx } from '../../../stage/canvas'
import { drawShadow } from '../../../stage/glow'
import { Performer, type Limelight } from '../../../stage/performer'

// One driftkin in a corner, restless in its own way
export class Fighter {
  private readonly performer: Performer
  private waits = -1

  // Pixels each second while it walks past
  pace = 0

  constructor(readonly sprite: string, index: number, hidden = false) {
    this.performer = new Performer({ form: sprite, seed: `corner ${index}` }, { scene: { place: 'battle' }, ...(hidden && { onCall: () => undefined }) })
  }

  // Something quick happens
  get jumping() {
    return this.performer.living.busy
  }

  cheer(delay = 0) {
    this.waits = Math.max(delay, 0.001)
  }

  settle() {
    this.waits = -1
    this.performer.settle()
  }

  step(dt: number) {
    const { living } = this.performer
    if (this.waits > 0 && (this.waits -= dt) <= 0) living.perform('cheer')
    if (this.pace && living.mayWalk()) living.travel(this.pace * dt)
    this.performer.step(dt)
  }

  draw(ctx: Ctx, x: number, y: number, { flip = false, dark = 0 }: Limelight = {}) {
    const { living } = this.performer
    living.face(flip ? 1 : -1)
    drawShadow(ctx, x + living.shown.dx, y, 25 - living.shown.lift * 0.6, 3, '#1c0f2c', 0.45)
    this.performer.draw(ctx, x, y, { dark })
  }
}
