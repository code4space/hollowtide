import type { Charm } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import type { Manner } from './cues'
import { dimmed } from './tierLight'

const SIZE = 32
const LANDS: Spot = [-36, 4]
const GLOW = [150, 120, 60] as const
const GOLD = '#ffe9a0'
const pictures = new Map<Charm, HTMLImageElement>()

function pictureOf(charm: Charm) {
  const known = pictures.get(charm)
  if (known) return known
  const image = new Image()
  image.src = resourceIcon(charm)
  pictures.set(charm, image)
  return image
}
export const CHARM_COLORS: Record<Charm, readonly string[]> = {
  reed: ['#eee39a', '#e0604f', '#9ea257'], shell: ['#ffe2d2', '#ea8a78', '#fff6ea'], pearl: ['#ffffff', '#e6e2f2', '#a397c8'], moon: ['#ffe9a4', '#fffbe0', '#d39b45'],
}

type Act = 'none' | 'fly' | 'bond' | 'give' | Manner

// One charm on its way to somebody
export class Offer {
  private charm: Charm = 'reed'
  private act: Act = 'none'
  private age = 0
  private lasts = 1
  private beats = 0
  private from: Spot = [0, 0]
  private pool: Spot = [0, 0]

  get busy() {
    return this.act !== 'none'
  }

  look(from: Spot, pool: Spot) {
    for (const charm of Object.keys(CHARM_COLORS) as Charm[]) pictureOf(charm)
    this.from = from
    this.pool = pool
  }

  private begin(act: Act, lasts: number) {
    Object.assign(this, { act, lasts, age: 0 })
  }
  fly(charm: Charm, lasts: number) {
    this.charm = charm
    this.beats = 0
    this.begin('fly', lasts)
  }
  bond(charm: Charm, beat: number, lasts: number) {
    this.charm = charm
    this.beats = beat
    this.begin('bond', lasts)
  }
  give = () => this.begin('give', 0.5)
  refuse = (manner: Manner) => this.begin(manner, manner === 'bite' ? 0.62 : 0.8)
  clear = () => this.begin('none', 1)

  // Tells what just ended
  step(dt: number): Act | null {
    this.age += dt
    if (this.act === 'none' || this.act === 'bond' || this.act === 'fly' || this.age < this.lasts) return null
    const ended = this.act
    this.clear()
    return ended
  }

  private place(): { x: number; y: number; turn: number } {
    const t = Math.min(1, this.age / this.lasts)
    const [lx, ly] = LANDS
    if (this.act === 'fly') return { x: this.from[0] + (lx - this.from[0]) * t, y: this.from[1] + (ly - this.from[1]) * t - Math.sin(t * Math.PI) * 92, turn: Math.floor(t * 8) }
    if (this.act === 'bond') return { x: lx + 3, y: ly - 22 - Math.round(Math.sin(t * Math.PI) * 4), turn: 0 }
    if (this.act === 'give') return { x: lx + (6 - lx) * glide(t), y: ly - 22 - glide(t) * 24, turn: 0 }
    const off = during(t, this.act === 'bite' ? 0.45 : 0.22, 1)
    if (this.act === 'kick') return { x: lx + (this.pool[0] - lx) * off, y: ly - 20 + (this.pool[1] - ly + 20) * off - Math.sin(off * Math.PI) * 46, turn: Math.floor(off * 7) }
    if (this.act === 'sneeze') return { x: lx - off * 190, y: ly - 20 - Math.sin(off * 2.4) * 34, turn: Math.floor(off * 11) }
    return { x: lx + 14 * during(t, 0, 0.3), y: ly - 22 - 10 * during(t, 0, 0.3), turn: 0 }
  }

  drawLight(ctx: Ctx, x: number, y: number, time: number) {
    if (this.act !== 'bond') return
    const t = Math.min(1, this.age / this.lasts)
    for (let i = 1; i <= this.beats; i++) {
      const fresh = i === this.beats
      const reach = fresh ? 66 - glide(Math.min(1, t * 2)) * 22 : 44
      drawRing(ctx, x, y + 1, reach + i * 3, (reach + i * 3) * 0.24, fresh ? '#fffbe0' : GOLD, fresh ? 0.4 + t * 0.6 : 0.75, fresh && t < 0.5 ? 7 : 0)
    }
    const { x: cx, y: cy } = this.place()
    ctx.fillStyle = GOLD
    for (let i = 0; i <= 14; i++) {
      const share = i / 14
      if ((i + Math.floor(time * 14)) % 4 > 1) continue
      ctx.fillRect(Math.round(x + cx + (2 - cx) * share), Math.round(y + cy + (-34 - cy) * share + Math.sin(share * Math.PI) * 9), 1, 1)
    }
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.act === 'none') return
    const image = pictureOf(this.charm)
    if (!image.complete || !image.naturalWidth) return
    const { x: cx, y: cy, turn } = this.place()
    const beat = this.act === 'bond' ? 0.6 + Math.sin(Math.min(1, this.age / this.lasts) * Math.PI) * 0.4 : 0.5
    drawGlow(ctx, x + cx, y + cy, 26, dimmed(GLOW, 0.9), beat)
    ctx.save()
    ctx.translate(Math.round(x + cx), Math.round(y + cy))
    ctx.rotate((turn % 4) * (Math.PI / 2))
    ctx.drawImage(image, -SIZE / 2, -SIZE / 2)
    ctx.restore()
  }

}
