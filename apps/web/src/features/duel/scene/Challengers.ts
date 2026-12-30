import { clamp, glide, type Ctx } from '../../../stage/canvas'
import { Fighter } from './Fighter'
import type { Corner } from './places'

export type Mood = 'none' | 'open' | 'search' | 'expected' | 'here'

// Shapes that could be anybody
const STRANGERS = ['hollowulf', 'sporrow', 'cairnlet', 'jackafuse', 'pharoclaw', 'lampinch']
const VISIT = 4.2
const WALK = 0.9
const PACE = 60

// Rivals, or shapes until they come
export class Challengers {
  private mood: Mood = 'none'
  private group: Fighter[] = []
  private time = 0

  expect(mood: Mood, sprites: readonly string[]) {
    const names = mood === 'none' || mood === 'open' ? [] : mood === 'here' ? sprites : mood === 'search' ? STRANGERS : STRANGERS.slice(0, 3)
    if (mood === this.mood && names.join() === this.group.map(({ sprite }) => sprite).join()) return
    this.mood = mood
    this.time = 0
    this.group = names.map((name, i) => new Fighter(name, i, mood !== 'here'))
    if (mood !== 'search') this.group.forEach((fighter, i) => fighter.cheer(0.2 + i * 0.15))
  }

  get busy() {
    return this.mood === 'search' || this.group.some(({ jumping }) => jumping)
  }

  step(dt: number) {
    this.time += dt
    const t = this.time % VISIT
    this.group.forEach((fighter) => {
      fighter.pace = this.mood === 'search' && (t < WALK || t > VISIT - WALK) ? PACE : 0
      fighter.step(dt)
    })
  }

  settle() {
    this.time = VISIT / 2
    this.group.forEach((fighter) => fighter.settle())
  }

  draw(ctx: Ctx, { x, y, apart, size }: Corner, width: number) {
    if (this.mood === 'search') return this.drawPasser(ctx, x, y, width)
    const dark = this.mood === 'here' ? 0 : 1
    // Three shapes would merge on small stands
    const group = dark && size === '-small' ? this.group.slice(1) : this.group
    const gap = apart * (3 / group.length)
    group.forEach((fighter, i) => fighter.draw(ctx, x + (i - (group.length - 1) / 2) * gap, y, { dark }))
  }

  // One after another looks in and walks on
  private drawPasser(ctx: Ctx, x: number, y: number, width: number) {
    const turn = Math.floor(this.time / VISIT)
    const t = this.time - turn * VISIT
    const away = width - x + 60
    const [come, go] = [glide(clamp(t / WALK)), glide(clamp((t - VISIT + WALK) / WALK))]
    this.group[turn % this.group.length]!.draw(ctx, x + away * (1 - come + go), y, { flip: go > 0, dark: 1 })
  }
}
