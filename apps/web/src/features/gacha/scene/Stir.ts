import type { Charm } from '@hollowtide/contracts'
import type { Ctx, Random, RGB, Spot } from '../../../stage/canvas'
import { drawRing } from '../../../stage/glow'
import { Motes } from '../../../stage/motes'
import { CHARM_COLORS } from './Bait'
import { css, lifted } from './tierLight'

interface Ring { x: number; y: number; age: number; size: number }

const LEAF_INKS = ['#8fae66', '#cdd085', '#5c8d59']
const DUST = ['#b9a676', '#928466', '#dcc98e']
const DROPS = ['#eafbe8', '#9fe0cc', '#4f9a94']
const SHARDS = ['#e6fbff', '#9fd8f0', '#6fa3f0', '#ffffff']
const RING_LIFE = 1.4

// Leaves, dust, drops and rings: whatever flies up for a moment
export class Stir {
  private readonly motes: Motes
  private rings: Ring[] = []
  private shake = 0
  private leafWait = 2

  constructor(private readonly random: Random) {
    this.motes = new Motes(random)
  }

  get jolt() {
    return this.shake > 0 ? Math.round(Math.sin(this.shake * 60) * 2) : 0
  }

  private ripple(x: number, y: number, size: number, count = 1, wait = 0) {
    for (let i = 0; i < count; i++) this.rings.push({ x, y, age: -i * wait, size })
  }

  private leafInk = () => LEAF_INKS[Math.floor(this.random() * LEAF_INKS.length)]!

  // Somebody lands, heavy ones shake the ground
  land([x, y]: Spot, heavy: number) {
    this.shake = 0.1 + heavy * 0.24
    this.ripple(x, y, 56 + heavy * 50)
    this.motes.burst(x, y + 2, 10 + Math.round(heavy * 16), DUST, { force: 50 + heavy * 30, life: 0.6, pull: 60, up: 0.25 })
    this.motes.burst(x, y - 10, 8 + Math.round(heavy * 14), LEAF_INKS, { force: 60 + heavy * 40, life: 1.2, pull: 50 })
  }

  // Bits of light fall from the carving
  spill([x, y]: Spot, light: RGB) {
    this.motes.burst(x, y, 7, [css(light), css(lifted(light, 0.6))], { force: 34, life: 0.8, pull: 70, up: 0.4 })
  }

  // Rings over water that never moved
  still() {
    this.ripple(0, 6, 260, 4, 0.22)
  }

  chord() {
    this.ripple(0, 4, 190, 2, 0.3)
  }

  shards(count: number) {
    for (let i = 0; i < Math.min(24, 8 + count * 3); i++) {
      this.motes.add({ x: (this.random() - 0.5) * 70, y: -96 - this.random() * 30, vx: (this.random() - 0.5) * 26, vy: 30 + this.random() * 40, life: 1 + this.random() * 0.5, size: 2, color: SHARDS[i % SHARDS.length]!, pull: 90 })
    }
  }

  // A handful of bait, thrown wide over the grass
  scatter(charm: Charm, [fx, fy]: Spot, reach: number) {
    for (let i = 0; i < 26; i++) {
      const way = (this.random() * 2 - 1) * reach
      const life = 0.5 + this.random() * 0.45
      this.motes.add({ x: fx, y: fy, vx: (way - fx) / life, vy: (-10 - fy) / life - 100 * life, life: life + 0.5, size: i % 4 ? 2 : 3, color: CHARM_COLORS[charm][i % 3]!, pull: 200 })
    }
  }

  // Its element seeps out of the hollow before it does
  seep(inks: readonly string[], power: number, dt: number) {
    if (this.random() > dt * 46 * power) return
    this.motes.add({ x: (this.random() - 0.5) * 44, y: -12 - this.random() * 36, vx: (this.random() - 0.5) * 26, vy: -14 - this.random() * 24, life: 1 + this.random() * 0.7, size: 2, color: inks[Math.floor(this.random() * inks.length)]!, sway: 12 })
  }

  celebrate(light: RGB, charm: Charm) {
    this.shake = 0.2
    this.motes.burst(0, -40, 44, [css(light), css(lifted(light, 0.6)), ...CHARM_COLORS[charm]], { force: 130, life: 1.3, pull: 110, size: 2 })
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2
      this.motes.add({ x: Math.cos(angle) * 46, y: Math.sin(angle) * 11, vx: 0, vy: -46 - this.random() * 40, life: 0.9 + this.random() * 0.8, size: 2, color: i % 2 ? '#fff3b0' : css(light) })
    }
    this.ripple(0, 0, 130, 3, 0.14)
  }

  splash([x, y]: Spot) {
    this.motes.burst(x, y, 20, DROPS, { force: 62, life: 0.7, pull: 170, up: 1.1 })
    this.ripple(x, y, 40, 3, 0.16)
  }

  sneeze() {
    this.motes.burst(-150, -30, 9, ['#fff6dd', '#cdd085'], { force: 20, life: 0.6, pull: 0 })
  }

  crumbs(charm: Charm) {
    this.motes.burst(-18, -32, 18, CHARM_COLORS[charm], { force: 56, life: 0.8, pull: 150 })
  }

  // Bits thrown up by whatever moves through the reeds
  rustle(x: number) {
    this.motes.add({ x, y: -44 - this.random() * 10, vx: (this.random() - 0.5) * 50, vy: -26 - this.random() * 26, life: 0.9, size: 1, color: this.leafInk(), pull: 80, sway: 10 })
  }

  // A leaf now and then, a ring on the pool
  breeze(dt: number, across: number, top: number, [px, py]: Spot) {
    this.leafWait -= dt
    if (this.leafWait > 0) return
    this.leafWait = 1.4 + this.random() * 3
    this.motes.add({ x: (this.random() - 0.4) * across * 2, y: top, vx: -9 - this.random() * 8, vy: 13 + this.random() * 7, life: 9, size: 2, color: this.leafInk(), sway: 16 })
    if (this.random() < 0.5) this.ripple(px - 20 + this.random() * 44, py - 2 + this.random() * 6, 22)
  }

  step(dt: number) {
    this.shake = Math.max(0, this.shake - dt)
    this.motes.step(dt)
    for (const ring of this.rings) ring.age += dt
    this.rings = this.rings.filter(({ age }) => age < RING_LIFE)
  }

  clear() {
    this.motes.clear()
    this.rings = []
    this.shake = 0
  }

  drawRings(ctx: Ctx, x: number, y: number) {
    for (const { x: rx, y: ry, age, size } of this.rings) {
      if (age <= 0) continue
      const share = age / RING_LIFE
      const reach = 4 + size * (1 - (1 - share) ** 2)
      drawRing(ctx, x + rx, y + ry, reach, reach * 0.25, '#fff3c4', 0.85 * (1 - share), share > 0.45 ? 9 : 0)
    }
  }

  drawMotes(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    this.motes.draw(ctx)
    ctx.restore()
  }
}
