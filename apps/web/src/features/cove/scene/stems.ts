import type { Atlas } from '../../hub/scene/atlas'
import type { Ctx } from '../../hub/scene/canvas'
import type { Thing } from '../coveMap'
import type { Guest, Sound } from './living'

const [WIDE, DEEP, SLICE] = [34, 14, 7]

// Reeds and grass, moved by the wind and by whoever pushes through
export class Stems {
  private readonly push = new Map<Thing, number>()
  private hush = 0

  constructor(private readonly atlas: Atlas, private readonly sound: Sound) {}

  step(dt: number, things: readonly Thing[], guests: readonly Guest[]) {
    this.hush -= dt
    const ease = 1 - Math.exp(-dt * 7)
    for (const thing of things) {
      const guest = guests.find(({ x, y }) => Math.abs(x - thing.x) < WIDE && Math.abs(y - thing.y) < DEEP)
      const aim = guest ? Math.sign(thing.x - guest.x || 1) * (1 - Math.abs(thing.x - guest.x) / WIDE) : 0
      const was = this.push.get(thing) ?? 0
      if (!aim && Math.abs(was) < 0.01) continue
      this.push.set(thing, was + (aim - was) * ease)
      if (!guest?.drifter || guest.speed < 30 || this.hush > 0) continue
      this.sound('wind', { pitch: 2.1 })
      this.hush = 0.5
    }
  }

  draw(ctx: Ctx, thing: Thing, time: number) {
    const { sprite, x, y, flip = false } = thing
    const push = (this.push.get(thing) ?? 0) * (flip ? -1 : 1)
    const wind = Math.sin(time * 0.35 + x * 0.004) * 0.6 + 1
    this.atlas.sway(ctx, sprite, x, y, SLICE, (part) => (1 - part) * (Math.sin(time * 1.1 + x * 0.05 + part * 1.4) * 2.2 * wind + push * 15), { flip })
  }
}
