import { clamp, type Ctx, type Random, type RGB, type Spot } from '../../../../stage/canvas'
import { Motes } from '../../../../stage/motes'
import { hoop } from '../../../../stage/strokes'
import { css } from '../tierLight'
import { bolt } from './bolt'
import { LEANS } from './space'

const { sin, cos, round, exp, max, min, PI, hypot } = Math

interface Gust { x: number; y: number; long: number; pace: number; age: number; life: number; bend: number; ink: string }
interface Arc { from: Spot; to: Spot; age: number; salt: number; sway: number; size: number }
interface Ring { at: Spot; reach: number; wait: number; age: number; life: number; ink: string }
const [ARC_LASTS, GUSTS] = [0.26, 14]
const BREEZE = 34

// Wind, sparks and dust: everything between the brass and the air
export class Wind {
  private gusts: Gust[] = []
  private arcs: Arc[] = []
  private rings: Ring[] = []
  private readonly motes: Motes
  // What the pointer does to it, in dots per second
  private pushed = 0
  private shaken = 0

  constructor(private readonly random: Random) { this.motes = new Motes(random) }

  // The floor trembles
  get jolt() { return this.shaken > 0.02 ? round(sin(this.shaken * 90) * min(4, this.shaken * 16)) : 0 }
  get speed() { return BREEZE + this.pushed }
  tremble(force: number) { this.shaken = max(this.shaken, force) }
  push(force: number) { this.pushed = clamp(this.pushed + force, -260, 260) }

  gust([x, y]: Spot, { long = 40, pace = 1, life = 0.9, bend = 6, ink = '#cfd6ff' } = {}) {
    if (this.gusts.length < GUSTS) this.gusts.push({ x, y, long, pace, age: 0, life, bend, ink })
  }
  arc(from: Spot, to: Spot, { sway = 12, size = 1 } = {}) {
    this.arcs.push({ from, to, age: 0, salt: Math.floor(this.random() * 999), sway, size })
  }
  ring(at: Spot, reach: number, color: RGB | string, { count = 1, wait = 0.14, life = 0.8 } = {}) {
    for (let i = 0; i < count; i++) this.rings.push({ at, reach: reach * (1 - i * 0.12), wait: i * wait, age: 0, life, ink: typeof color === 'string' ? color : css(color) })
  }
  spray([x, y]: Spot, count: number, inks: readonly string[], options?: Parameters<Motes['burst']>[4]) { this.motes.burst(x, y, count, inks, options) }
  mote(at: Spot, ink: string, { vx = 0, vy = 0, life = 1.4, size = 1, pull = 0, sway = 0 } = {}) { this.motes.add({ x: at[0], y: at[1], vx, vy, life, size, color: ink, pull, sway }) }

  step(dt: number) {
    this.pushed *= exp(-dt * 1.3)
    this.shaken *= exp(-dt * 5)
    for (const gust of this.gusts) {
      gust.age += dt
      gust.x += (this.speed * 1.5 + gust.pace * 40 * (this.speed < 0 ? -1 : 1)) * dt
    }
    this.gusts = this.gusts.filter(({ age, life }) => age < life)
    for (const arc of this.arcs) arc.age += dt
    this.arcs = this.arcs.filter(({ age }) => age < ARC_LASTS)
    for (const ring of this.rings) ring.age += dt
    this.rings = this.rings.filter(({ age, wait, life }) => age < wait + life)
    this.motes.step(dt)
  }
  clear() {
    this.gusts = []
    this.arcs = []
    this.rings = []
    this.motes.clear()
    this.pushed = this.shaken = 0
  }

  drawArcs(ctx: Ctx, x: number, y: number) {
    for (const { from, to, age, salt, sway, size } of this.arcs) {
      ctx.globalAlpha = age < 0.07 || (age > 0.11 && age < 0.17) ? 1 : 0.4
      bolt(ctx, [x + from[0], y + from[1]], [x + to[0], y + to[1]], salt + (age > 0.11 ? 7 : 0), min(sway, hypot(to[0] - from[0], to[1] - from[1]) * 0.4), size)
    }
    ctx.globalAlpha = 1
  }
  // They run over the floor
  drawRings(ctx: Ctx, x: number, y: number) {
    for (const { at, reach, wait, age, life, ink } of this.rings) {
      const share = (age - wait) / life
      if (share > 0) hoop({ ctx }, x + at[0], y + at[1], (1 - (1 - share) ** 2.4) * reach, ink, { flat: LEANS, alpha: (1 - share) * 1.1, size: share < 0.3 ? 2 : 1 })
    }
  }
  drawAir(ctx: Ctx, x: number, y: number) {
    const ahead = this.speed < 0 ? -1 : 1
    for (const { x: gx, y: gy, long, age, life, bend, ink } of this.gusts) {
      const share = age / life
      const reach = long * sin(min(1, share * 1.6) * PI * 0.5)
      ctx.fillStyle = ink
      for (let i = 0; i < reach; i++) {
        const back = i / reach
        ctx.globalAlpha = (1 - back) * sin(share * PI) * 0.8
        // It ends in a curl
        const curl = back < 0.18 ? (0.18 - back) * 30 : 0
        ctx.fillRect(round(x + gx - i * ahead - (curl ? sin(curl) * 3 * ahead : 0)), round(y + gy + sin(i * 0.07 + bend) * bend * 0.5 - (curl ? (1 - cos(curl)) * 2 : 0)), 1, 1)
      }
    }
    ctx.globalAlpha = 1
    ctx.save()
    ctx.translate(round(x), round(y))
    this.motes.draw(ctx)
    ctx.restore()
  }
}
