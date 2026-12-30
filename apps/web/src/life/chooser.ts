import { actOf, type ActName } from './acts'
import type { Random } from './random'
import type { Weights } from './temper'

const RECOVERY = 6

// Picks by weight. What was just shown has to wait for its turn
export class Chooser {
  private last: ActName | null = null
  private readonly ready = new Map<ActName, number>()

  constructor(private readonly random: Random) {}

  // Counts what others asked for as well
  note(name: ActName, time: number) {
    this.last = name
    this.ready.set(name, time + (actOf(name).recover ?? RECOVERY))
  }

  pick(weights: Weights, time: number): ActName | null {
    const all = (Object.entries(weights) as [ActName, number][]).filter(([name, weight]) => weight > 0 && name !== this.last)
    const rested = all.filter(([name]) => (this.ready.get(name) ?? 0) <= time)
    const open = rested.length ? rested : all
    let left = this.random() * open.reduce((sum, [, weight]) => sum + weight, 0)
    const found = open.find(([, weight]) => (left -= weight) <= 0) ?? open.at(-1)
    if (!found) return null
    this.note(found[0], time)
    return found[0]
  }
}
