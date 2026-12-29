import type { Charm } from '@hollowtide/contracts'
import type { Ctx, Random, RGB, Spot } from '../../../../stage/canvas'
import { Motes } from '../../../../stage/motes'
import { CHARM_COLORS } from '../Bait'
import { css, lifted } from '../tierLight'
import { drawOval, FLAT } from './ripples'

interface Ring { x: number; y: number; age: number; size: number; life: number; power: number }

export const DROPS = ['#eafcff', '#9adfe8', '#4f9ba3'] as const
const [CREST, TROUGH] = ['#a8e4e4', '#04101c']
const LIFE = 2.4
const MOST = 26
const FALLS = 210

// The skin of the water: its rings, and everything that flies above it
export class Surface {
  private readonly motes: Motes
  private rings: Ring[] = []
  private shake = 0

  constructor(private readonly random: Random) {
    this.motes = new Motes(random)
  }

  get jolt() { return this.shake > 0 ? Math.round(Math.sin(this.shake * 60) * 2) : 0 }
  tremble(seconds: number) { this.shake = Math.max(this.shake, seconds) }

  // The oldest makes room
  ring([x, y]: Spot, size: number, { count = 1, wait = 0.24, life = LIFE, power = 1 } = {}) {
    for (let i = 0; i < count; i++) this.rings.push({ x, y, age: -i * wait, size, life, power })
    if (this.rings.length > MOST) this.rings.splice(0, this.rings.length - MOST)
  }

  splash([x, y]: Spot, force: number) {
    this.motes.burst(x, y, Math.round(6 + force * 22), DROPS, { force: 26 + force * 70, life: 0.5 + force * 0.5, pull: FALLS, up: 1.25 })
    this.ring([x, y], 22 + force * 70, { count: 1 + Math.round(force * 2) })
  }
  // A drop from the vault
  drop([x, y]: Spot) {
    this.ring([x, y], 15 + this.random() * 12, { life: 1.9, power: 0.8 })
    this.motes.burst(x, y, 3, DROPS, { force: 15, life: 0.34, pull: FALLS, up: 1.3 })
  }

  scatter(charm: Charm, [fx, fy]: Spot, reach: number) {
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2
      const far = reach * (0.35 + this.random() * 0.65)
      const [tx, ty] = [Math.cos(angle) * far, 12 + Math.sin(angle) * far * FLAT]
      const life = 0.42 + this.random() * 0.4
      this.motes.add({ x: fx, y: fy, vx: (tx - fx) / life, vy: (ty - fy) / life - (FALLS * life) / 2, life, size: i % 4 ? 2 : 3, color: CHARM_COLORS[charm][i % 3]!, pull: FALLS })
      if (i % 3 === 0) this.rings.push({ x: tx, y: ty, age: -life, size: 14, life: 1.4, power: 0.9 })
    }
  }

  celebrate(light: RGB, charm: Charm) {
    this.shake = 0.16
    this.motes.burst(0, -34, 40, [css(light), css(lifted(light, 0.6)), ...CHARM_COLORS[charm], ...DROPS], { force: 120, life: 1.3, pull: 130, size: 2 })
    this.ring([0, 16], 170, { count: 4, wait: 0.16 })
  }
  crumbs(charm: Charm) {
    this.motes.burst(-18, -32, 18, CHARM_COLORS[charm], { force: 56, life: 0.8, pull: 150 })
  }
  sneeze() {
    this.motes.burst(-20, -34, 10, DROPS, { force: 34, life: 0.6, pull: 60 })
  }
  // Air that rises out of the deep and bursts
  bubble([x, y]: Spot) {
    this.motes.add({ x, y, vx: 0, vy: -13 - this.random() * 8, life: 0.5 + this.random() * 0.4, size: 1, color: DROPS[1], sway: 9 })
  }
  mote(x: number, y: number, color: string, rise: number) {
    this.motes.add({ x, y, vx: 0, vy: -rise, life: 1 + this.random() * 0.8, size: this.random() > 0.7 ? 2 : 1, color, sway: 8 })
  }

  step(dt: number) {
    this.shake = Math.max(0, this.shake - dt)
    this.motes.step(dt)
    for (const ring of this.rings) ring.age += dt
    if (this.rings.some(({ age, life }) => age >= life)) this.rings = this.rings.filter(({ age, life }) => age < life)
  }
  clear() {
    this.motes.clear()
    this.rings = []
    this.shake = 0
  }

  drawRings(ctx: Ctx, x: number, y: number) {
    for (const { x: rx, y: ry, age, size, life, power } of this.rings) {
      if (age <= 0) continue
      const share = age / life
      const reach = 2 + size * (1 - (1 - share) ** 2)
      const rest = (1 - share) * power
      drawOval(ctx, x + rx, y + ry + 1, reach - 1, reach * FLAT, TROUGH, rest * 0.7)
      drawOval(ctx, x + rx, y + ry, reach, reach * FLAT, share < 0.16 ? '#ffffff' : CREST, rest * 0.95)
      if (size > 40 && share < 0.7) drawOval(ctx, x + rx, y + ry, reach * 0.72, reach * 0.72 * FLAT, CREST, rest * 0.4)
    }
  }
  drawMotes(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    this.motes.draw(ctx)
    ctx.restore()
  }
}
