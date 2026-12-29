import { during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import { wordsAfter } from '../join/partScript'
import { gradeOf } from '../show/script'
import type { Moment } from './Eye'
import { Iris } from './Iris'

// From far outside to right around its light
const [WIDE_OPEN, OPENED] = [150, 260]
const SNUG = -8

interface Ring { radius: number; power: number }
const GONE: Ring = { radius: OPENED, power: 0 }

// The dark: around whoever decides, shut before a joining, gone otherwise
export class Shade {
  private readonly iris = new Iris()
  private ring = GONE

  constructor(private readonly now: Moment) {}

  get isSeen() { return this.ring.power > 0.02 }

  private get goal(): Ring {
    const { act, t, company } = this.now
    if (act.kind === 'decide' && act.plan.thoughts.length) {
      return { radius: WIDE_OPEN + (company.middle.glow + SNUG - WIDE_OPEN) * glide(during(t, 0, act.plan.end * 0.8)), power: Math.min(0.9, 0.42 + gradeOf(act.guest.species.tier) * 0.11) }
    }
    if (act.kind === 'answer' && act.result.escaped && t < wordsAfter(act.guest.nature)) return { radius: 120, power: 0.4 }
    return GONE
  }

  // Cut is the second in which another picture takes over
  step(dt: number, cut: number | null) {
    const { ring, now: { t } } = this
    if (cut !== null) {
      this.ring = { radius: Math.min(ring.radius, WIDE_OPEN) * (t >= cut ? 0 : 1 - during(t, 0, cut) ** 2), power: Math.max(ring.power, during(t, 0, cut * 0.5)) }
      return
    }
    const { goal } = this
    const share = 1 - Math.exp(-dt * 5)
    this.ring = { radius: ring.radius + (goal.radius - ring.radius) * share, power: ring.power + (goal.power - ring.power) * share }
  }
  settle() {
    this.ring = this.now.act.kind === 'decide' ? this.goal : GONE
  }
  // Nothing can be seen until it opens again
  shut() {
    this.ring = { radius: 0, power: 1 }
  }

  draw(ctx: Ctx, at: Spot) {
    this.iris.draw(ctx, this.now.view, at, this.ring.radius, this.ring.power)
  }
}
