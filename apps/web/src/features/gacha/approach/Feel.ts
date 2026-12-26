import type { Touch } from '@hollowtide/contracts'

interface Weight {
  // Seconds in which everything stands still
  stop: number
  // Share by which the view jumps closer, or back
  punch: number
  // Dots the picture jumps aside
  jolt: number
}
const WEIGHTS: Record<Touch, Weight> = {
  perfect: { stop: 0.07, punch: 0.075, jolt: 0 },
  good: { stop: 0.035, punch: 0.03, jolt: 0 },
  missed: { stop: 0, punch: -0.03, jolt: 0 },
  startled: { stop: 0.05, punch: -0.055, jolt: 3 },
  ignored: { stop: 0, punch: 0, jolt: 0 },
}
const FADES = 0.24
// The picture runs after the clock until it has caught up
const HASTE = 0.55

// The weight of a touch. The clock of the rings never stops for it
export class Feel {
  private stop = 0
  private behind = 0
  private age = FADES
  private weight = WEIGHTS.ignored

  hit(verdict: Touch) {
    this.weight = WEIGHTS[verdict]
    this.stop = this.weight.stop
    this.age = 0
  }
  clear() {
    this.stop = this.behind = 0
    this.age = FADES
  }

  // Seconds that pass for everything painted
  step(dt: number): number {
    const still = Math.min(this.stop, dt)
    this.stop -= still
    this.age += dt - still
    this.behind += still
    const moves = dt - still
    const catches = Math.min(this.behind, moves * HASTE)
    this.behind -= catches
    return moves + catches
  }

  // Milliseconds the picture is behind
  get lag() { return this.behind * 1000 }
  private get rest() { return Math.max(0, 1 - this.age / FADES) ** 2 }
  get punch() { return this.weight.punch * this.rest }
  get jolt() { return Math.round(Math.sin(this.age * 70) * this.weight.jolt * this.rest) }
}
