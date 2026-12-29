import type { Element } from '@hollowtide/contracts'
import type { Art } from '../../../../stage/art'
import { clamp, during, glide, type Ctx, type RGB } from '../../../../stage/canvas'
import type { CreatureArt } from '../../../../stage/creature'
import { drawGlow } from '../../../../stage/glow'
import type { View } from '../../../../stage/view'
import { BREATH } from '../../show/script'
import { drawUnder } from './Shapes'
import { LAMP_ACROSS, LAMPS, MIDDLE, onStair, SHAPES, SHRINK, type Build } from './well'

const FROM = BREATH.dark
const TO = 0.94
// Rounds it falls, slow at first
const FALLS = 6.4
const EYE = 0.44
const WARM: RGB = [196, 118, 44]
// The painting darkens with every round, the dive must not
const DARKENS = 0.7
const HUGE = 3.1
// Dots across that show all of it, and the least it shrinks to
const [ACROSS, LEAST] = [360, 0.56]
const { round, floor, max, min } = Math

// Down through the well, round after round, towards something that is already looking up
export class Dive {
  static shows = (share: number) => share >= FROM && share < TO

  constructor(private readonly art: Art) {}

  draw(ctx: Ctx, view: View, build: Build, share: number, time: number, guest: { art: CreatureArt | null; elements: readonly Element[] }) {
    const [x, y] = [round(view.width / 2), round(view.height * EYE)]
    const way = during(share, FROM, TO)
    const fallen = way ** 1.5 * FALLS
    const part = fallen - floor(fallen)
    // Every round looks like the one before, so one painting is enough
    const zoom = (1 / SHRINK) ** (1 + part)
    ctx.fillStyle = '#010308'
    ctx.fillRect(0, 0, view.width, view.height)
    const { sheet, at: [sx, sy, width, height], foot } = this.art.info(`well-${build}`)
    ctx.globalAlpha = DARKENS ** (1 - part)
    ctx.drawImage(this.art.sheet(sheet), sx, sy, width, height, round(x - foot[0] * zoom), round(y - (foot[1] + MIDDLE) * zoom), round(width * zoom), round(height * zoom))
    ctx.globalAlpha = 1
    this.drawLamps(ctx, build, x, y, zoom, floor(fallen), way)
    this.drawGaze(ctx, x, y, way, time, { ...guest, huge: HUGE * max(LEAST, min(1, view.width / ACROSS)) })
    this.drawStreaks(ctx, view, x, y, fallen, way)
    ctx.globalAlpha = clamp(Math.max(1 - during(share, FROM, FROM + 0.07), during(share, TO - 0.07, TO - 0.01)))
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, view.width, view.height)
    ctx.globalAlpha = 1
  }

  // The further down, the fewer still burn
  private drawLamps(ctx: Ctx, build: Build, x: number, y: number, zoom: number, below: number, way: number) {
    LAMPS.forEach((depth, i) => {
      const [lx, ly] = onStair(SHAPES[build], depth, LAMP_ACROSS)
      const size = zoom * SHRINK ** depth
      const real = i + below * 5
      if (size > 2.4 || (real * 7) % 10 < way * 11) return
      drawGlow(ctx, x + lx * zoom, y + (ly - MIDDLE) * zoom, max(5, round(size * 11) * 2), WARM, 0.9)
      ctx.fillStyle = '#fff0b8'
      const dots = max(1, round(size * 2))
      ctx.fillRect(round(x + lx * zoom), round(y + (ly - MIDDLE) * zoom), dots, dots)
    })
  }

  private drawGaze(ctx: Ctx, x: number, y: number, way: number, time: number, { art, elements, huge }: { art: CreatureArt | null; elements: readonly Element[]; huge: number }) {
    if (!art) return
    const near = glide(during(way, 0.34, 0.96))
    drawUnder(ctx, art, elements, { x: x + Math.sin(way * 9) * 12 * (1 - near), y: y + near * 18, size: 0.12 + near ** 2 * huge, power: during(way, 0.3, 0.5), flat: 0.8 }, time)
  }

  // What drifts in the water shoots past
  private drawStreaks(ctx: Ctx, view: View, x: number, y: number, fallen: number, way: number) {
    ctx.fillStyle = '#9adfe8'
    for (let i = 0; i < 36; i++) {
      const own = ((i * 0.618) % 1 + fallen * 0.55) % 1
      const angle = i * 2.399
      const reach = own ** 2.2 * view.width * 0.75
      const long = 1 + own * way * 12
      ctx.globalAlpha = own * 0.5
      for (let k = 0; k < long; k += 2) ctx.fillRect(round(x + Math.cos(angle) * (reach + k)), round(y + Math.sin(angle) * (reach + k) * 0.6), own > 0.6 ? 2 : 1, 1)
    }
    ctx.globalAlpha = 1
  }
}
