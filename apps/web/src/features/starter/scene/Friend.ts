import type { SpeciesView } from '@hollowtide/contracts'
import { CreatureArt, loadCreature, POSES } from '../../../stage/creature'
import { clamp, type Ctx, type RGB } from '../../../stage/canvas'
import { drawGlow, drawShadow } from '../../../stage/glow'
import type { Motes } from '../../../stage/motes'
import { pastimeOf, type Doing, type Mote, type Pastime } from './pastimes'

const HELLO = 0.9
const WARM: RGB = [120, 96, 40]
const RATE: Record<Mote, number> = { sleep: 0.9, spark: 26, drop: 9, petal: 11, light: 12, puff: 3 }
const INKS: Record<Mote, readonly string[]> = {
  sleep: ['#fffdf2'], spark: ['#ffd25e', '#ff8a4a', '#fff2c0'], drop: ['#ffffff', '#a9dcf0'], petal: ['#ffc1cf', '#fff0c6', '#c8e08c'], light: ['#fff6c9', '#ffe08a'], puff: ['#fffdf2'],
}

// One of the three on the landing stage
export class Friend {
  private art: CreatureArt | null = null
  private readonly pastime: Pastime
  private age: number
  private met = -1

  constructor(species: Pick<SpeciesView, 'sprite' | 'role'>, index: number) {
    this.pastime = pastimeOf(species.sprite, species.role)
    this.age = index * 1.7
    void loadCreature(species.sprite).then((art) => { this.art = art }).catch(() => undefined)
  }

  get greeting() {
    return this.met >= 0 && this.met < HELLO
  }

  choose(chosen: boolean) {
    if (chosen !== this.met >= 0) this.met = chosen ? 0 : -1
  }

  settle() {
    if (this.met >= 0) this.met = HELLO
    this.age = 0
  }

  private doing(): Doing {
    if (this.met < 0) return this.pastime.at((this.age / this.pastime.lasts) % 1)
    const t = this.met / HELLO
    if (t < 0.22) return { frame: 0, tall: 0.94 }
    if (t < 0.7) return { frame: POSES.cast, lift: Math.sin(((t - 0.22) / 0.48) * Math.PI) * 15 }
    if (t < 0.8) return { frame: 0, tall: 0.92, wide: 1.05 }
    return { frame: this.met % 4.3 > 4.15 ? POSES.blink : Math.floor((this.met / 1.2) * 6) % 6 }
  }

  step(dt: number, x: number, y: number, motes: Motes) {
    this.age += dt
    if (this.met >= 0) this.met += dt
    const { mote, lift = 0 } = this.doing()
    if (!mote || motes.random() > RATE[mote] * dt) return
    const inks = INKS[mote]
    const side = motes.random() - 0.5
    motes.add({
      x: x + side * 44, y: y - lift - (mote === 'puff' ? 0 : 34 + motes.random() * 24), vx: mote === 'spark' ? side * 90 : side * 26 + 5, vy: mote === 'sleep' || mote === 'light' ? -13 : -30,
      life: mote === 'sleep' ? 2.2 : 0.9, size: mote === 'petal' ? 2 : 1, color: inks[Math.floor(motes.random() * inks.length)]!, pull: mote === 'sleep' || mote === 'light' ? -2 : 80, sway: mote === 'sleep' || mote === 'petal' ? 14 : 0,
    })
  }

  draw(ctx: Ctx, x: number, y: number) {
    const { x: dx = 0, lift = 0, ...look } = this.doing()
    const near = clamp(this.met / 0.3)
    if (this.met >= 0) drawGlow(ctx, x, y - 4, 54, WARM, near * 0.8)
    drawShadow(ctx, x + dx + 2, y - 2, Math.max(16, 29 - lift * 0.5), 5, '#3a2a40', 0.4)
    this.art?.draw(ctx, x + dx, y - lift, look)
  }
}
