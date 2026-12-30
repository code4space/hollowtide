import type { SpeciesView } from '@hollowtide/contracts'
import { clamp, type Ctx, type RGB } from '../../../stage/canvas'
import { drawGlow, drawShadow } from '../../../stage/glow'
import type { Motes } from '../../../stage/motes'
import { Performer } from '../../../stage/performer'
import { MOTES, pastimeOf, type Mote } from './pastimes'

const WARM: RGB = [120, 96, 40]
const RATE: Record<Mote, number> = { sleep: 0.9, spark: 14, drop: 9, petal: 11, light: 12, puff: 3 }
const INKS: Record<Mote, readonly string[]> = {
  sleep: ['#fffdf2'], spark: ['#ffd25e', '#ff8a4a', '#fff2c0'], drop: ['#ffffff', '#a9dcf0'], petal: ['#ffc1cf', '#fff0c6', '#c8e08c'], light: ['#fff6c9', '#ffe08a'], puff: ['#fffdf2'],
}
const [PASTIME_EVERY, FIRST_AFTER] = [6.5, 1.2]

// One of the three on the landing stage
export class Friend {
  private readonly performer: Performer
  private readonly pastime
  private next: number
  private met = -1

  constructor(species: Pick<SpeciesView, 'sprite' | 'role'>, index: number) {
    this.performer = new Performer({ form: species.sprite, seed: `stage ${index}` }, { scene: { place: 'standing' } })
    this.performer.living.face(1)
    this.pastime = pastimeOf(species.sprite, species.role)
    this.next = FIRST_AFTER + index * 1.7
  }

  // In the middle of its hello
  get greeting() {
    return this.met >= 0 && this.performer.living.busy
  }

  choose(chosen: boolean) {
    if (chosen === this.met >= 0) return
    this.met = chosen ? 0 : -1
    this.performer.living.set({ place: chosen ? 'player' : 'standing' })
    if (chosen) this.performer.living.react('greet')
  }

  settle() {
    this.performer.settle()
  }

  step(dt: number, x: number, y: number, motes: Motes) {
    const { living } = this.performer
    if (this.met >= 0) this.met += dt
    this.next -= dt
    if (this.next <= 0 && this.met < 0 && !living.busy) {
      this.next = PASTIME_EVERY + motes.random() * 4
      living.perform(this.pastime)
    }
    const { lift, dx } = this.performer.step(dt)
    this.scatter(dt, x + dx, y - lift, motes)
  }

  private scatter(dt: number, x: number, y: number, motes: Motes) {
    const mote = MOTES[this.performer.living.act ?? 'breathe']
    if (!mote || motes.random() > RATE[mote] * dt) return
    const inks = INKS[mote]
    const side = motes.random() - 0.5
    motes.add({
      x: x + side * 44, y: y - (mote === 'puff' ? 0 : 34 + motes.random() * 24), vx: mote === 'spark' ? side * 90 : side * 26 + 5, vy: mote === 'sleep' || mote === 'light' ? -13 : -30,
      life: mote === 'sleep' ? 2.2 : 0.9, size: mote === 'petal' ? 2 : 1, color: inks[Math.floor(motes.random() * inks.length)]!, pull: mote === 'sleep' || mote === 'light' ? -2 : 80, sway: mote === 'sleep' || mote === 'petal' ? 14 : 0,
    })
  }

  draw(ctx: Ctx, x: number, y: number) {
    const { lift, dx } = this.performer.living.shown
    if (this.met >= 0) drawGlow(ctx, x, y - 4, 54, WARM, clamp(this.met / 0.3) * 0.8)
    drawShadow(ctx, x + dx + 2, y - 2, Math.max(16, 29 - lift * 0.5), 5, '#3a2a40', 0.4)
    this.performer.draw(ctx, x, y)
  }
}
