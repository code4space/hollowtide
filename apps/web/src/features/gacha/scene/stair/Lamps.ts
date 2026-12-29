import type { Art } from '../../../../stage/art'
import { clamp, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { edgeOf, LAMP_ACROSS, LAMPS, onStair, ROUNDS, SHAPES, type Build, type Shape } from './well'

interface Lamp { x: number; y: number; piece: string; out: string; flame: number; radius: number
  // Rounds down, dry ones have none
  depth: number
  // How it burns now, and what an answer adds
  light: number; flare: number
  lean: number
  // Where the water begins below a dry one
  edge: number | null
}

const WARM: RGB = [168, 98, 34]
const HOT: RGB = [92, 66, 30]
// Rounds down to which each size is used, and how far its light goes
const SIZES = [{ until: 0.8, name: 'lamp-a', radius: 27 }, { until: 1.7, name: 'lamp-b', radius: 18 }, { until: 2.8, name: 'lamp-c', radius: 12 }, { until: 9, name: 'lamp-d', radius: 7 }] as const
const DRY = 23
const FEELS = 34
const FADES = 1.5
// A lamp mirrored in the water before the wall
const [STREAKS, STREAK] = [7, 4]
const { sin, hypot, abs, round, max, sign } = Math

// The drowned ones on the stair, and a few that stayed dry
export class Lamps {
  private lamps: Lamp[] = []
  private shape: Shape = SHAPES.wide
  private pointer: Spot | null = null
  // Shy for a moment
  private ducked = 0
  // Something in the middle draws all of them, 0 to 1
  private drawn = 0

  constructor(private readonly art: Art) {}

  look(build: Build) {
    this.shape = SHAPES[build]
    const piece = `wall-${build}`
    const wet = LAMPS.map((depth): Lamp => {
      const { name, radius } = SIZES.find(({ until }) => depth < until)!
      return this.lampAt(onStair(SHAPES[build], depth, LAMP_ACROSS), name, radius, depth)
    })
    const steps = this.art.marks(piece, 'steps')
    const dry = [...this.art.marks(piece, 'niches'), ...[steps[2]!, steps[6]!]].map((at) => this.lampAt(at, 'lamp-a', DRY, -1))
    this.lamps = [...dry, ...wet.reverse()]
  }
  private lampAt([x, y]: Spot, name: string, radius: number, depth: number): Lamp {
    return { x: round(x), y: round(y), piece: name, out: `${name}-out`, flame: this.art.marks(name, 'flame')[0]![1], radius, depth, light: 1, flare: 0, lean: 0, edge: depth < 0 ? edgeOf(this.shape, x) : null }
  }

  // Dots from the ground before the door
  notice(pointer: Spot | null) { this.pointer = pointer }
  duck(seconds: number) { this.ducked = seconds }
  lean(share: number) { this.drawn = share }
  // Answers a light that has come down to this depth
  answer(depth: number, reach = 0.16) {
    for (const lamp of this.lamps) if (lamp.depth >= 0 && abs(lamp.depth - depth) < reach) lamp.flare = 1
  }
  flare(power: number) {
    for (const lamp of this.lamps) lamp.flare = Math.max(lamp.flare, power)
  }

  // Night puts them out from the top, one after the other. Dim takes a share of all of them
  step(dt: number, night: number, dim: number) {
    this.ducked = Math.max(0, this.ducked - dt)
    for (const lamp of this.lamps) {
      const goal = this.goalFor(lamp, night, dim)
      lamp.light += clamp(goal - lamp.light, -dt * 5, dt * 1.6)
      lamp.flare = Math.max(0, lamp.flare - dt * FADES)
      const { pointer } = this
      const near = pointer ? clamp(1 - hypot(pointer[0] - lamp.x, (pointer[1] - lamp.y) * 1.5) / (FEELS * 2.4)) : 0
      const lean = (pointer ? near * sign(pointer[0] - lamp.x) * 4 : 0) - sign(lamp.x) * this.drawn * 5
      lamp.lean += (lean - lamp.lean) * Math.min(1, dt * 5)
      if (near > 0.72) lamp.flare = Math.max(lamp.flare, near * 0.7)
    }
  }
  settle(night: number, dim: number) {
    for (const lamp of this.lamps) Object.assign(lamp, { light: this.goalFor(lamp, night, dim), flare: 0, lean: 0 })
  }
  private goalFor({ depth }: Lamp, night: number, dim: number) {
    const order = 0.1 + (Math.max(0, depth) / ROUNDS) * 0.72
    return night > order ? 0 : (1 - dim * 0.62) * (this.ducked > 0 ? 0.25 : 1)
  }

  private drawStreak(ctx: Ctx, x: number, y: number, power: number, time: number) {
    ctx.fillStyle = '#e8842f'
    for (let i = 0; i < STREAKS; i++) {
      ctx.globalAlpha = clamp(power * (0.62 - i * 0.08))
      const half = max(1, round(3 - i * 0.3 + sin(time * 3 + i * 1.9)))
      ctx.fillRect(round(x + sin(time * 2.2 + i * 1.3) * 1.6) - half, round(y) + 2 + i * STREAK, half * 2, 1)
    }
    ctx.globalAlpha = 1
  }

  // One that nobody has set down yet
  drawLoose(ctx: Ctx, x: number, y: number, radius: number, power: number) {
    drawGlow(ctx, x, y, max(5, round(radius)), WARM, power)
    drawGlow(ctx, x, y, max(3, round(radius * 0.4)), HOT, power)
    ctx.fillStyle = '#fff8d8'
    const size = radius > 14 ? 3 : radius > 8 ? 2 : 1
    if (power > 0.2) ctx.fillRect(round(x) - 1, round(y) - 1, size, size)
  }

  draw(ctx: Ctx, x: number, y: number, time: number) {
    this.lamps.forEach((lamp, i) => {
      const { light, flare, lean, piece, out } = lamp
      const [lx, ly] = [x + lamp.x, y + lamp.y]
      const lit = light + flare > 0.12
      this.art.draw(ctx, lit ? piece : out, lx, ly)
      if (!lit) return
      const flicker = 0.86 + sin(time * (2.1 + (i % 5) * 0.4) + i * 2.3) * 0.1 + sin(time * 9.1 + i * 5) * 0.04
      const power = light * flicker * 0.8 + flare * 0.7
      const [fx, fy] = [lx + lean, ly + lamp.flame]
      drawGlow(ctx, fx, fy, lamp.radius, WARM, power)
      drawGlow(ctx, lx + lean * 0.4, fy, round(lamp.radius * 0.45), HOT, power)
      if (lamp.edge !== null) this.drawStreak(ctx, fx, y + lamp.edge, power, time + i)
      if (flare > 0.3) drawGlow(ctx, fx, fy, round(lamp.radius * 1.5), HOT, flare)
    })
  }
}
