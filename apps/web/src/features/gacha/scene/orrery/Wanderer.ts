import { during, type Ctx, type Random, type Spot } from '../../../../stage/canvas'
import { chance, dot } from '../../../../stage/strokes'
import { drawStar } from './arrivals'

const { sin, abs, floor, round } = Math
const EVERY = { least: 9, most: 21 }
const LASTS = 3.6
const FALLS = 0.17
const HIGH = 230
const LUCK = { ink: '#ffd878', pale: '#ffffff', glow: [96, 74, 34] } as const

// Now and then a star comes in through the crack, bounces, and rolls under the lowest ring
export class Wanderer {
  private age = LASTS
  private wait = 5
  private side = 1

  constructor(private readonly random: Random, private readonly touches: (at: Spot) => void) {}

  step(dt: number, isFree: boolean) {
    const before = this.age
    this.age += dt
    for (const share of [FALLS, 0.37, 0.52]) if (before < share * LASTS && this.age >= share * LASTS) this.touches(this.at(share))
    if (this.age < LASTS || !isFree || (this.wait -= dt) > 0) return
    this.wait = EVERY.least + this.random() * (EVERY.most - EVERY.least)
    this.side = this.random() < 0.6 ? -1 : 1
    this.age = 0
  }
  clear() { this.age = LASTS }

  private at(share: number): Spot {
    if (share < FALLS) { const p = share / FALLS; return [-26 + p * 14, 30 - (1 - p) * HIGH] }
    const p = during(share, FALLS, 1)
    const hop = p * 4.2
    const high = hop < 1 ? 40 : hop < 2 ? 17 : hop < 3 ? 6 : 0
    return [-12 + this.side * p * 74, 30 + p * 12 - abs(sin((hop - floor(hop)) * Math.PI)) * high]
  }

  draw(ctx: Ctx, x: number, y: number, time: number) {
    const share = this.age / LASTS
    if (share >= 1) return
    ctx.globalAlpha = 1 - during(share, 0.86, 1)
    for (let i = 1; i < 26; i++) {
      const then = share - i * 0.0055
      if (then < 0) break
      const [px, py] = this.at(then)
      dot(ctx, x + px + (chance(i, 3) - 0.5) * i * 0.16, y + py - 3, i < 7 ? 2 : 1, i % 2 ? LUCK.ink : LUCK.pale)
    }
    const [px, py] = this.at(share)
    drawStar(ctx, round(x + px), round(y + py) - 3, share > 0.8 ? 2 : 3, { ...LUCK, glow: [...LUCK.glow] }, time)
    ctx.globalAlpha = 1
  }
}
