import type { Ctx, Random, Spot } from '../../../stage/canvas'

interface Pair { x: number; y: number; gap: number; color: string; shut: number; wait: number; open: number }

const INKS = ['#ffd97a', '#a8f0c8', '#ffc08a']
const SHY = 30

// Others who live here, looking on from the reeds
export class Watchers {
  private pairs: Pair[] = []
  private pointer: Spot | null = null

  constructor(private readonly random: Random) {}

  look(places: readonly Spot[]) {
    this.pairs = places.map(([x, y], i) => ({ x, y, gap: 4 + (i % 2), color: INKS[i % INKS.length]!, shut: 0, wait: 1 + this.random() * 4, open: 0 }))
  }

  notice = (pointer: Spot | null) => { this.pointer = pointer }

  hide(seconds: number) {
    for (const pair of this.pairs) Object.assign(pair, { open: 0, wait: Math.max(pair.wait, seconds + this.random()) })
  }

  peek() {
    for (const pair of this.pairs) Object.assign(pair, { wait: 0, open: 6 + this.random() * 3 })
  }

  step(dt: number) {
    for (const pair of this.pairs) {
      const { pointer } = this
      if (pointer && Math.hypot(pointer[0] - pair.x, pointer[1] - pair.y) < SHY) Object.assign(pair, { open: 0, wait: 2 + this.random() * 2 })
      if (pair.open > 0) {
        pair.open -= dt
        pair.shut = pair.shut > 0 ? pair.shut - dt : this.random() < dt * 0.4 ? 0.16 : 0
        if (pair.open <= 0) pair.wait = 2 + this.random() * 7
      } else {
        pair.wait -= dt
        if (pair.wait <= 0) pair.open = 3 + this.random() * 5
      }
    }
  }

  draw(ctx: Ctx, x: number, y: number) {
    for (const pair of this.pairs) {
      if (pair.open <= 0) continue
      const low = pair.shut > 0 || pair.open < 0.1
      ctx.fillStyle = pair.color
      const look = this.pointer ? Math.sign(Math.round((this.pointer[0] - pair.x) / 60)) : 0
      for (const side of [0, pair.gap]) ctx.fillRect(x + pair.x + side + look, y + pair.y + (low ? 1 : 0), 2, low ? 1 : 2)
    }
  }
}
