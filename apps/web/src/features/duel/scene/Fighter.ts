import type { Ctx } from '../../../stage/canvas'
import { loadCreature, POSES, type CreatureArt } from '../../../stage/creature'
import { drawShadow } from '../../../stage/glow'

const JUMP = 0.62
export interface Stance { flip?: boolean; dark?: number; lift?: number }

// One driftkin in a corner, breathing, sometimes jumping
export class Fighter {
  private art: CreatureArt | null = null
  private age: number
  private jump = -1

  constructor(readonly sprite: string, index: number) {
    this.age = index * 0.83
    void loadCreature(sprite).then((art) => { this.art = art }).catch(() => undefined)
  }

  get jumping() {
    return this.jump >= 0 && this.jump < JUMP
  }

  cheer(delay = 0) {
    this.jump = -delay - 0.001
  }

  settle() {
    this.jump = JUMP
    this.age = 0
  }

  step(dt: number) {
    this.age += dt
    if (this.jump < JUMP) this.jump += dt
  }

  draw(ctx: Ctx, x: number, y: number, { flip = false, dark = 0, lift = 0 }: Stance = {}) {
    const air = this.jumping ? Math.sin((this.jump / JUMP) * Math.PI) * 13 : 0
    const frame = this.jumping ? (dark ? 0 : POSES.cast) : this.age % 4.7 > 4.52 ? POSES.blink : Math.floor(this.age * 5) % 6
    drawShadow(ctx, x, y, 25 - air * 0.6, 3, '#1c0f2c', 0.45)
    this.art?.draw(ctx, x, y - air - lift, { frame, flip, dark })
  }
}
