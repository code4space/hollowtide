import type { Atlas } from './atlas'
import type { Ctx } from './canvas'
import { oneOf, type Random } from '../../../life/random'

interface Gull { x: number; y: number; vx: number; goal: Perch | null; sits: number; beat: number; wait: number }
interface Perch { x: number; y: number }
interface Startled { x: number; y: number; vx: number; vy: number; beat: number; age: number }

const PAUSE = 14
const FLAPS = ['gull-up', 'gull-flat', 'gull-down', 'gull-flat']

export class Gulls {
  private gulls: Gull[] = []
  private flock: Startled[] = []
  private nextBell = 12

  constructor(private readonly random: Random) {}

  frame(count: number, left: number, right: number) {
    this.gulls = Array.from({ length: count }, (_, i) => this.fresh(left, right, i * 7))
  }

  private fresh(left: number, right: number, wait: number): Gull {
    const east = this.random() < 0.5
    return { x: east ? left - 20 : right + 20, y: 96 + this.random() * 70, vx: (east ? 1 : -1) * (15 + this.random() * 9), goal: null, sits: 0, beat: this.random() * 9, wait }
  }

  // Someone rings the bell on the cay now and then
  ring(x: number, y: number) {
    for (let i = 0; i < 9; i++) this.flock.push({ x, y, vx: 5 + this.random() * 12, vy: -5 - this.random() * 7, beat: this.random() * 9, age: -this.random() * 1.2 })
  }

  step(dt: number, time: number, left: number, right: number, perches: readonly Perch[], bell: Perch | null) {
    if (bell && time > this.nextBell) {
      this.nextBell = time + 70 + this.random() * 60
      this.ring(bell.x, bell.y)
    }
    this.flock = this.flock.filter(({ age }) => age < 9)
    for (const bird of this.flock) {
      bird.age += dt
      if (bird.age < 0) continue
      bird.x += bird.vx * dt
      bird.y += bird.vy * dt * Math.max(0.1, 1 - bird.age / 7)
    }
    this.gulls = this.gulls.map((gull) => {
      if (gull.wait > 0) return { ...gull, wait: gull.wait - dt }
      if (gull.sits > 0) return this.perched(gull, dt)
      if (gull.goal) return this.land(gull, gull.goal, dt)
      const moved = { ...gull, x: gull.x + gull.vx * dt, y: gull.y + Math.sin(time * 0.9 + gull.beat) * 4 * dt }
      const free = perches.filter((perch) => !this.gulls.some(({ goal }) => goal?.x === perch.x))
      const ahead = free.filter(({ x }) => Math.sign(x - gull.x) === Math.sign(gull.vx) && Math.abs(x - gull.x) < 90)
      if (ahead.length && this.random() < dt * 0.35) return { ...moved, goal: oneOf(this.random, ahead) }
      return moved.x < left - 24 || moved.x > right + 24 ? this.fresh(left, right, this.random() * PAUSE) : moved
    })
  }

  private perched(gull: Gull, dt: number): Gull {
    const sits = gull.sits - dt
    return sits > 0 ? { ...gull, sits } : { ...gull, sits: 0, goal: null, y: gull.y - 3, vx: (this.random() < 0.5 ? 1 : -1) * (17 + this.random() * 8) }
  }

  private land(gull: Gull, goal: Perch, dt: number): Gull {
    const [dx, dy] = [goal.x - gull.x, goal.y - gull.y]
    const far = Math.hypot(dx, dy)
    const step = 24 * dt
    return far <= step + 0.5 ? { ...gull, x: goal.x, y: goal.y, sits: 9 + this.random() * 22 } : { ...gull, x: gull.x + (dx / far) * step, y: gull.y + (dy / far) * step, vx: Math.sign(dx || 1) * Math.abs(gull.vx) }
  }

  drawFar(ctx: Ctx, left: number, top: number, color: string) {
    ctx.fillStyle = color
    for (const { x, y, beat, age } of this.flock) {
      if (age < 0) continue
      const [px, py] = [Math.round(x - left), Math.round(y - top)]
      const up = Math.sin(age * 11 + beat) > 0
      ctx.fillRect(px, py, 1, 1)
      ctx.fillRect(px - 1, py + (up ? -1 : 0), 1, 1)
      ctx.fillRect(px + 1, py + (up ? -1 : 0), 1, 1)
    }
  }

  draw(ctx: Ctx, atlas: Atlas, left: number, top: number, time: number) {
    for (const { x, y, vx, goal, sits, beat, wait } of this.gulls) {
      if (wait > 0) continue
      const glides = !goal && Math.sin(time * 0.8 + beat) > 0.2
      const name = sits > 0 ? 'gull-stand' : glides ? 'gull-flat' : FLAPS[Math.floor(time * 7 + beat) % 4]!
      atlas.draw(ctx, name, Math.round(x - left), Math.round(y - top), { flip: vx < 0 })
    }
  }
}
