import type { Art } from '../../../../stage/art'
import { clamp, during, glide, type Ctx, type Random, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import type { View } from '../../../../stage/view'
import { chance } from '../../../../stage/strokes'
import { bolt } from './bolt'
import type { Tinted } from './Tinted'

const { sin, round, exp, max, min, floor, abs } = Math

// The line where the clouds end, from the ground before the door
const HORIZON = -46
interface Sailor { name: string; high: number; pace: number; from: number }
// They pass at eye level, behind the dome and through the crack
const SAILORS: readonly Sailor[] = [
  { name: 'cloud-b', high: -64, pace: 3.4, from: 0.1 }, { name: 'cloud-c', high: -84, pace: 2.2, from: 0.52 }, { name: 'cloud-a', high: -40, pace: 6.5, from: 0.72 }, { name: 'cloud-c', high: -98, pace: 1.6, from: 0.9 }, { name: 'cloud-d', high: -18, pace: 10, from: 0.34 },
]
const FLASHES = { least: 3.5, most: 9 }
// Width of a strip of lit cloud
const STRIP = 4
// How far the sea of clouds comes up to the rim
const RISES = 34

export interface Weather { night: number; flood: number; wind: number }

// Everything outside: stars far above, a storm far below, and clouds in between
export class Heights {
  private drift = 0
  private flash = 0
  private spot = 0.2
  private next = 2.4
  private salt = 1

  constructor(private readonly art: Art, private readonly tinted: Tinted, private readonly random: Random) {}

  strike(power: number, at = this.random()) {
    this.flash = max(this.flash, power)
    this.spot = at
    this.salt = floor(this.random() * 900)
  }
  // Light from below, 0 to 1
  get glare() { return this.flash }

  step(dt: number, wind: number) {
    this.drift += dt * wind
    this.flash *= exp(-dt * 4.6)
    if ((this.next -= dt) > 0) return
    this.next = FLASHES.least + this.random() * (FLASHES.most - FLASHES.least)
    this.strike(0.6 + this.random() * 0.4)
  }
  settle() { this.flash = 0 }

  drawFar(ctx: Ctx, view: View, x: number, y: number, time: number, { night }: Weather, slide: (depth: number) => number) {
    const { art } = this
    art.paintSky(ctx, view.width, y + HORIZON + 14)
    art.draw(ctx, 'heaven', slide(1), y + HORIZON + 40)
    this.drawTwinkles(ctx, view, slide(1), y, time)
    if (night > 0.02) {
      ctx.globalAlpha = night
      ctx.globalCompositeOperation = 'lighter'
      art.draw(ctx, 'galaxy', slide(1) + 6, y - (view.tall ? 176 : 118))
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }
    this.tile(ctx, view, 'far', slide(2) - x, y + HORIZON, 1)
    this.drawStorm(ctx, view, y)
  }

  // Lightning far down, seen before anybody hears it
  private drawStorm(ctx: Ctx, view: View, y: number) {
    const { flash, spot, salt } = this
    this.tile(ctx, view, 'mid', 0, y - 20, 2.2)
    if (flash < 0.04) return
    this.lit(ctx, view, 'mid-lit', 0, y - 20, 2.2, [spot * view.width, 110 + flash * 70], flash)
    const x = spot * view.width
    drawGlow(ctx, x, y - 4, 90, [74, 58, 150], flash)
    if (flash > 0.55) bolt(ctx, [x, y - 34 - chance(salt, 1) * 20], [x + (chance(salt, 2) - 0.5) * 60, y + 26], salt, 16)
  }

  drawSailors(ctx: Ctx, view: View, x: number, y: number) {
    for (const { name, high, pace, from } of SAILORS) {
      const room = view.width + 220
      const at = (((from * room + this.drift * pace) % room) + room) % room
      this.tinted.draw(ctx, name, x - room / 2 + at, y + high + sin(this.drift * 0.4 + from * 9) * 2)
    }
  }

  // Before the dome, up to the rim of the floor
  drawNear(ctx: Ctx, view: View, y: number, { flood }: Weather) {
    const top = y + 44 - round(glide(flood) * RISES)
    this.tile(ctx, view, 'near', 0, top, 4, this.tinted)
    if (this.flash < 0.04) return
    this.lit(ctx, view, 'near-lit', 0, top, 4, [this.spot * view.width, 100 + this.flash * 80], this.flash * 0.8, this.tinted)
  }
  // Around the foot of the cliff
  drawBelow(ctx: Ctx, view: View, y: number, { flood }: Weather) {
    const top = y + 122 - round(glide(flood) * RISES * 1.1)
    if (top - 46 < view.height) this.tile(ctx, view, 'near', 190, top, 7, this.tinted)
  }

  // One tile after the other
  private tile(ctx: Ctx, view: View, name: string, shift: number, y: number, pace: number, from: Art | Tinted = this.art) {
    const { sheet, at: [sx, sy, width, height], foot } = from.info(name)
    for (let left = this.startOf(width, shift, pace); left < view.width; left += width) ctx.drawImage(from.sheet(sheet), sx, sy, width, height, left, round(y) - foot[1], width, height)
  }
  // The same tiles, shining around one place and fading to both sides
  private lit(ctx: Ctx, view: View, name: string, shift: number, y: number, pace: number, [middle, reach]: Spot, power: number, from: Art | Tinted = this.art) {
    const { sheet, at: [sx, sy, width, height], foot } = from.info(name)
    const start = this.startOf(width, shift, pace)
    const [first, last] = [max(0, round(middle - reach)), min(view.width, round(middle + reach))]
    for (let x = first; x < last;) {
      const inTile = (x - start) % width
      const wide = min(STRIP, last - x, width - inTile)
      ctx.globalAlpha = clamp(power) * glide(1 - abs(x + wide / 2 - middle) / reach)
      ctx.drawImage(from.sheet(sheet), sx + inTile, sy, wide, height, x, round(y) - foot[1], wide, height)
      x += wide
    }
    ctx.globalAlpha = 1
  }
  private startOf(width: number, shift: number, pace: number) { return round(-((((this.drift * pace + shift) % width) + width) % width)) }

  private drawTwinkles(ctx: Ctx, view: View, x: number, y: number, time: number) {
    const count = round(view.width / 11)
    for (let i = 0; i < count; i++) {
      const shine = sin(time * (0.7 + chance(i, 3)) + i * 1.7)
      if (shine < 0.1) continue
      const [px, py] = [round(x + (chance(i, 1) - 0.5) * view.width * 1.1), round(chance(i, 2) * (y - 70))]
      ctx.globalAlpha = clamp(shine)
      ctx.fillStyle = i % 5 ? '#e4dcff' : '#ffe9b8'
      ctx.fillRect(px, py, 1, 1)
      if (i % 6 === 0 && shine > 0.7) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        ctx.globalAlpha = during(shine, 0.7, 1) * 0.6
        ctx.fillRect(px + dx, py + dy, 1, 1)
      }
    }
    ctx.globalAlpha = 1
  }
}
