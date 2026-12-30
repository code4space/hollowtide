import { clamp, during, glide, makeSheet, type Ctx, type RGB, type Sheet } from '../../../../stage/canvas'
import { FRAME, type CreatureArt } from '../../../../stage/creature'
import type { Script } from '../../show/script'
import { css } from '../tierLight'

const { sin, round, max, min, sqrt, ceil } = Math

// Far too large, but the whole of it has to fit on the page
const [HUGE, ROOM] = [2.5, 0.96]
// Shares of the time it stands there: its back, the turn of its head, its eyes
const TURNS = [0.46, 0.62] as const
const SHRINKS = 0.5
const LEAVES = 0.16

// The lens throws the shape of somebody grown across the dome, before it comes itself
export class Giant {
  private made: { art: CreatureArt; back: Sheet; front: Sheet } | null = null

  private picturesOf(art: CreatureArt) {
    if (this.made?.art === art) return this.made
    const [back, front] = [makeSheet(FRAME, FRAME), makeSheet(FRAME, FRAME)]
    art.draw(back.ctx, FRAME / 2, FRAME, { frame: 0, back: true, dark: 1 })
    art.draw(front.ctx, FRAME / 2, FRAME, { frame: 0, dark: 1 })
    this.made = { art, back, front }
    return this.made
  }

  // The ground before the door lies on x, y
  draw(ctx: Ctx, art: CreatureArt, { mirror, entrance: { shape, leap, land } }: Script, t: number, { x, y, high, color, time }: { x: number; y: number; high: number; color: RGB; time: number }) {
    if (mirror === null || t < mirror || t > leap + (land - leap) * LEAVES) return
    const { back, front } = this.picturesOf(art)
    const share = during(t, mirror, shape)
    // Back into the light it came from
    const goes = glide(during(t, shape + (leap - shape) * SHRINKS, leap + (land - leap) * LEAVES))
    const appears = glide(during(share, 0, 0.2))
    const full = min(HUGE, (high * ROOM) / art.tall)
    const size = full * (0.86 + appears * 0.14) * (1 - goes * 0.8)
    const middle = y - high * 0.5 + goes * high * 0.1
    this.drawDisc(ctx, x, middle, high * 0.62 * (0.4 + appears * 0.6) * (1 - goes * 0.7), color, appears * (1 - goes * 0.4), time)
    const [from, to] = TURNS
    const turn = during(share, from, to)
    const isBack = turn < 0.5
    // Only a sliver of it is left in the middle of the turn
    const wide = max(0.1, Math.abs(1 - turn * 2)) * size
    const [w, h] = [round(FRAME * wide), round(FRAME * size)]
    const breath = 1 + sin(time * 1.6) * 0.012
    ctx.globalAlpha = appears * (1 - goes * 0.7)
    const feet = middle + (art.tall * size) / 2
    ctx.drawImage((isBack ? back : front).canvas, round(x - w / 2), round(feet - h * breath), w, round(h * breath))
    ctx.globalAlpha = 1
  }

  // The light around the shape, in clean steps
  private drawDisc(ctx: Ctx, x: number, y: number, reach: number, color: RGB, power: number, time: number) {
    ctx.globalCompositeOperation = 'lighter'
    for (const [share, light] of [[1, 0.2], [0.86, 0.2], [0.66, 0.24], [0.4, 0.2]] as const) {
      const r = reach * share * (1 + sin(time * 5 + share * 9) * 0.006)
      ctx.fillStyle = css(color, light * clamp(power))
      for (let row = -ceil(r); row <= r; row++) {
        const half = round(sqrt(max(0, r * r - row * row)))
        ctx.fillRect(round(x) - half, round(y) + row, half * 2, 1)
      }
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}
