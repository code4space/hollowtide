import type { Element } from '@hollowtide/contracts'
import { clamp, during, glide, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { chance, dot, TURN } from '../../../../stage/strokes'
import { css, dimmed, lifted } from '../tierLight'
import type { OrreryLayout } from './layout'
import type { Pool } from './Mosaic'
import type { Band } from './Raster'
import { LEANS, MIDDLE, STANDS, type V3 } from './space'
import { bolt } from './bolt'

const { sin, cos, round, hypot, sqrt, abs, max, exp, floor } = Math

const MOON: RGB = [112, 104, 176]
interface Habit { color: RGB; at: number }
// Where on its rail the lens looks for whom, as shares of the way to the side
const HABITS: Partial<Record<Element, Habit>> = { gale: { color: [92, 226, 186], at: -0.92 }, spark: { color: [150, 112, 255], at: 0.46 }, lumen: { color: [255, 196, 92], at: 0.94 } }
const RESTS: Habit = { color: MOON, at: 0.72 }
const habitOf = (element: Element | null): Habit => (element && HABITS[element]) || RESTS

const RADIUS = 22
// Behind the light in the middle
const DEPTH = -34
// How far the foot of the light follows the lens
const FOLLOWS = 0.3
const FOOT = { wide: 56, narrow: 24 }
const YELLOW = '#ffe27a'

export interface Aim {
  // On the rail, from -1 to 1. Null is wherever it likes to be
  at: number | null
  // How narrow and bright its light is, 1 is a needle
  focus: number
  power: number
  // Its light has a new colour, once somebody is known
  color: RGB | null
}

// The great lens: a barrel of brass on a rail, and the light it lets fall
export class Lens {
  private element: Element | null = null
  private layout!: OrreryLayout
  private at = RESTS.at
  private speed = 0
  private focus = 0
  private power = 1
  private color: RGB = MOON
  private kick = 0

  look(layout: OrreryLayout) { this.layout = layout }
  turnTo(element: Element | null) { this.element = element }
  flare(force: number) { this.kick = max(this.kick, force) }

  private goal({ at, focus, power, color }: Aim) {
    const habit = habitOf(this.element)
    return { at: at ?? habit.at, focus, power, color: color ?? habit.color }
  }
  step(dt: number, aim: Aim) {
    const goal = this.goal(aim)
    // Heavy, so it swings past its mark and comes back
    this.speed += ((goal.at - this.at) * 26 - this.speed * 6.4) * dt
    this.at += this.speed * dt
    const share = 1 - exp(-dt * 5)
    this.focus += (goal.focus - this.focus) * share
    this.power += (goal.power - this.power) * share
    this.color = this.color.map((c, i) => c + (goal.color[i]! - c) * share) as unknown as RGB
    this.kick *= exp(-dt * 3.4)
  }
  settle(aim: Aim) {
    const goal = this.goal(aim)
    Object.assign(this, { at: goal.at, speed: 0, focus: goal.focus, power: goal.power, color: goal.color, kick: 0 })
  }

  private get angle() { return this.at * this.layout.aside }
  private get size() { return RADIUS * (0.55 + this.layout.size * 0.45) }
  // Middle of the glass, from the ground before the door
  get spot(): Spot {
    const { rail } = this.layout
    return [sin(this.angle) * rail, MIDDLE - cos(this.angle) * rail]
  }
  private get middle(): V3 {
    const [x, y] = this.spot
    return [x, (MIDDLE - y + DEPTH * LEANS) / STANDS, DEPTH]
  }
  get foot(): Spot { return [this.spot[0] * FOLLOWS, MIDDLE] }
  private get reach() { return FOOT.wide + (FOOT.narrow - FOOT.wide) * this.focus }

  get pool(): Pool {
    return { at: this.foot, reach: this.reach, color: this.color, element: this.element, power: clamp(this.power * (0.62 + this.focus * 0.5) + this.kick * 0.5, 0, 1.6) }
  }

  // Its brass, for the same picture as the rings
  get bands(): Band[] {
    const [x, y, z] = this.middle
    const [tx, ty, tz] = [this.foot[0] - x, -y, -z]
    const long = hypot(tx, ty, tz)
    const axis: V3 = [tx / long, ty / long, tz / long]
    const side = hypot(axis[1], axis[0]) || 1
    const from: V3 = [-axis[1] / side, axis[0] / side, 0]
    const { size } = this
    const glow = 0
    // From the glass back to the eye of whoever looks through
    return ([[0, 1, 2.4, 4], [-6, 0.8, 2, 3], [-12 - this.focus * 5, 0.62, 3, 3], [-18 - this.focus * 9, 0.44, 2.4, 3]] as const).map(([back, share, half, deep]) => ({
      middle: [x + axis[0] * back, y + axis[1] * back, z + axis[2] * back], radius: size * share, half, deep, axis, from, lit: 0, glow, ticks: share === 1 ? 30 : 0, warm: 0.9,
    }))
  }

  // A rail along the inside of the dome, with a scale
  drawRail(ctx: Ctx, x: number, y: number) {
    const { rail, aside } = this.layout
    const until = aside + 0.12
    const steps = round(until * 2 * rail * 1.4)
    for (let i = 0; i <= steps; i++) {
      const angle = -until + (i / steps) * until * 2
      const mark = i % 14 < 2
      for (const [out, ink] of [[0, '#2a1820'], [1, '#c99238'], [2, '#6d431f'], [mark ? 5 : 3, mark ? '#9b6a28' : '#2a1820']] as const) dot(ctx, x + sin(angle) * (rail + 4 + out), y + MIDDLE - cos(angle) * (rail + 4 + out), 1, ink)
    }
  }

  drawGlass(ctx: Ctx, x: number, y: number) {
    const [cx, cy] = this.spot
    const { size, color, power, kick, focus } = this
    // The glass lies across the way of the light
    const lean = Math.atan2(this.foot[0] - cx, MIDDLE - cy)
    const [wide, high] = [size - 3.6, (size - 3.6) * 0.42]
    const reach = Math.ceil(wide)
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const [u, v] = [(dx * cos(lean) - dy * sin(lean)) / wide, (dx * sin(lean) + dy * cos(lean)) / high]
      const far = u * u + v * v
      if (far > 1) continue
      const shine = abs(v + 0.1) < 0.5 && abs(u + 0.56 + v * 0.16) < 0.07
      ctx.fillStyle = shine ? '#ffffff' : css(far < 0.22 ? lifted(color, 0.55) : dimmed(color, 0.5 + (1 - far) * 0.5))
      ctx.globalAlpha = shine ? 0.9 : 0.86
      ctx.fillRect(round(x + cx) + dx, round(y + cy) + dy, 1, 1)
    }
    ctx.globalAlpha = 1
    drawGlow(ctx, x + cx, y + cy, round(size * 1.9), dimmed(color, 0.6), power * 0.5 + focus * 0.4 + kick * 0.6)
  }

  // From the glass down to the floor
  drawBeam(ctx: Ctx, x: number, y: number, time: number) {
    const { spot: [fx, fy], foot: [tx, ty], size, focus, color } = this
    const power = clamp(this.power * (0.8 + focus * 0.3) + this.kick * 0.5, 0, 1.5)
    if (power < 0.03) return
    ctx.globalCompositeOperation = 'lighter'
    const [from, to] = [round(fy + size * 0.3), round(ty)]
    for (const [share, light] of [[1, 0.15], [0.72, 0.13], [0.4, 0.17]] as const) {
      ctx.fillStyle = css(color, light * power * (1 + focus * 0.7))
      for (let row = from; row < to; row++) {
        const down = (row - from) / (to - from)
        const half = round((size * 0.74 + (this.reach - size * 0.74) * down) * share)
        ctx.fillRect(round(x + fx + (tx - fx) * down) - half, round(y) + row, half * 2 + 1, 1)
      }
      // The round end of it
      const flat = this.reach * share * LEANS
      for (let row = 0; row < flat; row++) {
        const half = round(this.reach * share * sqrt(1 - (row / flat) ** 2))
        ctx.fillRect(round(x + tx) - half, round(y) + to + row, half * 2 + 1, 1)
      }
    }
    ctx.globalCompositeOperation = 'source-over'
    this.drawMotion(ctx, x, y, time, clamp(power))
  }

  // A dot inside the light, down from 0 to 1 and across from -1 to 1
  private within(down: number, across: number): Spot {
    const { spot: [fx, fy], foot: [tx, ty], size } = this
    return [fx + (tx - fx) * down + across * (size * 0.7 + (this.reach - size * 0.7) * down), fy + (ty - fy) * down + across * across * -3 + sqrt(max(0, 1 - across * across)) * this.reach * LEANS * down * 0.6]
  }
  private drawMotion(ctx: Ctx, x: number, y: number, time: number, power: number) {
    const paint = (down: number, across: number, size: number, ink: string, alpha: number) => {
      const [px, py] = this.within(down, across)
      ctx.globalAlpha = clamp(alpha * power)
      dot(ctx, x + px, y + py, size, ink)
    }
    if (this.element === 'gale') this.windDown(paint, time)
    else if (this.element === 'spark') this.crackle(ctx, x, y, time, power)
    else this.drift(paint, time, this.element === 'lumen' ? '#fff0b0' : '#cfc8f4', this.element === 'lumen' ? 26 : 12)
    ctx.globalAlpha = 1
  }
  // Threads of wind wound around the light
  private windDown(paint: Paint, time: number) {
    for (let line = 0; line < 3; line++) for (let i = 0; i < 44; i++) {
      const down = (time * 0.34 + line / 3 + i * 0.0052) % 1
      const angle = down * 13 + line * 2.1
      paint(down, sin(angle) * 0.94, i > 36 ? 2 : 1, i > 30 ? '#effff6' : '#7fe8c4', (i / 44) * (cos(angle) > 0 ? 0.9 : 0.3) * clamp((1 - down) * 5))
    }
  }
  private crackle(ctx: Ctx, x: number, y: number, time: number, power: number) {
    const beat = floor(time * 5)
    for (let i = 0; i < 2; i++) {
      if (chance(beat, 31 + i) > 0.3) continue
      const [a, b] = [this.within(chance(beat, 5 + i) * 0.4, (chance(beat, 7 + i) - 0.5) * 1.4), this.within(0.8 + chance(beat, 9 + i) * 0.2, (chance(beat, 11 + i) - 0.5) * 1.8)]
      ctx.globalAlpha = clamp(power) * (1 - ((time * 5) % 1) * 0.7)
      bolt(ctx, [x + a[0], y + a[1]], [x + b[0], y + b[1]], beat * 3 + i, 14)
    }
    for (let i = 0; i < 16; i++) {
      const run = time * (1.4 + chance(i, 2)) + chance(i, 3)
      const own = floor(run)
      const [px, py] = this.within(chance(i * 17 + own, 4), (chance(i * 17 + own, 5) - 0.5) * 2)
      ctx.globalAlpha = (1 - (run - own)) * power
      dot(ctx, x + px, y + py, run - own < 0.3 ? 2 : 1, i % 3 ? '#c9b4ff' : YELLOW)
    }
  }
  private drift(paint: Paint, time: number, ink: string, count: number) {
    for (let i = 0; i < count; i++) {
      const down = (time * (0.05 + chance(i, 2) * 0.05) + chance(i, 3)) % 1
      const twinkle = sin(time * (1.4 + chance(i, 6)) + i) * 0.5 + 0.5
      paint(down, sin(chance(i, 4) * TURN + time * 0.3), twinkle > 0.8 ? 2 : 1, ink, twinkle * glide(during(down, 0, 0.2)) * (1 - during(down, 0.9, 1)))
    }
  }
}
type Paint = (down: number, across: number, size: number, ink: string, alpha: number) => void
