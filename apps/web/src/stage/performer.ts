import type { Shown } from '../life/body'
import { speak } from '../life/calls'
import { Living, type LivingOptions } from '../life/living'
import { Signs } from '../life/signs'
import type { Soul } from '../life/temper'
import type { Ctx } from './canvas'
import { loadCreature, type CreatureArt } from './creature'

// As often as useStage paints
const STILL = 0.16

// 1 is a shape in the dark
export interface Limelight { flip?: boolean; dark?: number; lift?: number }

// A living creature on the canvas of a scene
export class Performer {
  readonly living: Living
  private art: CreatureArt | null = null
  private readonly signs = new Signs()

  constructor(soul: Soul, options: LivingOptions = {}) {
    this.living = new Living(soul, {
      onCall: (call) => speak({ form: soul.form, call, pan: 0, own: false }),
      onSign: (sign, { shown, height }) => this.signs.add(sign, shown.dx, -height - shown.lift - 6),
      ...options,
    })
    void loadCreature(soul.form).then((art) => {
      this.art = art
      this.living.height = art.height
    }).catch(() => undefined)
  }

  get here() {
    return this.art !== null
  }

  step(dt: number, calm = false): Shown {
    this.living.calm = calm
    this.signs.step(dt)
    return this.living.step(dt)
  }

  // Reduced motion paints a quiet picture now and then
  settle() {
    this.step(STILL, true)
  }

  // x, y is the ground between the feet
  draw(ctx: Ctx, x: number, y: number, { dark = 0, lift = 0 }: Limelight = {}) {
    const { shown } = this.living
    this.art?.draw(ctx, x + shown.dx, y - lift - shown.lift, { ...shown, wide: shown.wide * shown.thin, dark })
    if (dark) return
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y - lift))
    this.signs.draw(ctx)
    ctx.restore()
  }
}
