import type { Element, ShadowView } from '@hollowtide/contracts'
import { clamp, during, glide, makeSheet, type Ctx, type Sheet, type Spot } from '../../../../stage/canvas'
import { FRAME, loadCreature, type CreatureArt } from '../../../../stage/creature'
import { LOOKS } from '../../../../stage/looks'
import { css, dimmed } from '../tierLight'
import { drawPool } from './ripples'

// Somebody below the surface, seen from above: dark, bent by the water, with a glow of its element
export interface Under {
  x: number
  y: number
  // 1 is close to the surface
  size: number
  power: number
  flip?: boolean
  // Turns on its side as it dives
  flat?: number
}

const INK = '#020812'
const SQUASHED = 0.6
const { sin, cos, round, PI, floor, max } = Math

// One ink wherever something is drawn
function fill({ canvas, ctx }: Sheet, ink: string) {
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}

class Shape {
  readonly body: Sheet = makeSheet(FRAME, FRAME)
  readonly halo: Sheet = makeSheet(FRAME, FRAME)
  readonly eyes: Sheet = makeSheet(FRAME, FRAME)

  constructor(art: CreatureArt, elements: readonly Element[]) {
    const [first, second = first] = elements
    // The halo shows two elements, one on each side
    for (const [side, element] of [[-1, first!], [1, second!]] as const) {
      const edge = makeSheet(FRAME, FRAME)
      for (const [dx, dy] of [[1, -1], [2, 0], [1, 1], [3, 0]] as const) art.draw(edge.ctx, FRAME / 2 + side * dx, FRAME - 1 + dy, { frame: 0 })
      fill(edge, css(LOOKS[element].glow.edge))
      this.halo.ctx.drawImage(edge.canvas, 0, 0)
    }
    art.draw(this.body.ctx, FRAME / 2, FRAME - 1, { frame: 0 })
    fill(this.body, INK)
    art.drawEyes(this.eyes.ctx, FRAME / 2, FRAME - 1)
  }
}

const shapes = new WeakMap<CreatureArt, Shape>()
function shapeOf(art: CreatureArt, elements: readonly Element[]) {
  const shape = shapes.get(art) ?? new Shape(art, elements)
  shapes.set(art, shape)
  return shape
}

// The middle of the body is at x, y
export function drawUnder(ctx: Ctx, art: CreatureArt, elements: readonly Element[], { x, y, size, power, flip = false, flat = SQUASHED }: Under, time: number) {
  if (power <= 0.02 || size < 0.06) return
  const { body, halo, eyes } = shapeOf(art, elements)
  const [first, second = first] = elements
  const half = art.half * size
  const grain = max(1, round(size))
  drawPool(ctx, x - half * 0.3, y, half * 2.3, half * 1.1, dimmed(LOOKS[first!].halo, 0.8), power * (0.85 + sin(time * 1.7) * 0.15), grain)
  drawPool(ctx, x + half * 0.5, y + 2, half * 1.8, half * 0.86, dimmed(LOOKS[second!].halo, 0.7), power * (0.85 + cos(time * 1.3) * 0.15), grain)
  const [wide, rows] = [max(2, round(FRAME * size)), max(2, round(FRAME * size * flat))]
  // The body fills the lower part of its frame
  const top = round(y - rows * (1 - art.tall / FRAME / 2))
  ctx.save()
  ctx.translate(round(x), 0)
  if (flip) ctx.scale(-1, 1)
  const layer = (sheet: Sheet, alpha: number) => {
    ctx.globalAlpha = clamp(alpha)
    for (let row = 0; row < rows; row++) {
      // Slow swells, and small quick ones on top of them
      const shift = round(sin(row * 0.16 + time * 1.9) * size * 2.6 + sin(row * 0.62 - time * 4.3) * size * 1.1)
      ctx.drawImage(sheet.canvas, 0, floor((row / rows) * FRAME), FRAME, 1, shift - round(wide / 2), top + row, wide, 1)
    }
  }
  layer(halo, power * (0.7 + sin(time * 2.2) * 0.2))
  layer(body, power * 0.88)
  // It blinks, and that is the worst of it
  if (size > 0.4 && sin(time * 0.9 + x) > -0.9) layer(eyes, power * during(size, 0.4, 0.8) * 0.85)
  ctx.restore()
  ctx.globalAlpha = 1
}

interface Swimmer { view: ShadowView; art: CreatureArt | null; age: number
  fate: 'circles' | 'called' | 'sinks'
  since: number
}
export interface Course { loops: readonly [Spot, Spot]; loop: Spot; size: number }

// One after the other comes up, and one after the other goes
const [RISES, LAG, SINKS] = [1.7, 0.45, 1.25]
const PACE = 0.62

// Two of the same tier under the water, until one is called
export class Shadows {
  private swimmers: Swimmer[] = []
  private course!: Course

  look(course: Course) { this.course = course }

  // Those who are here already stay
  show(pair: readonly ShadowView[] | null) {
    if (!pair) return this.sink()
    const same = pair.every(({ index, sprite }) => this.swimmers.some(({ view, fate }) => fate === 'circles' && view.index === index && view.sprite === sprite))
    if (same) return
    this.swimmers = pair.map((view) => {
      const swimmer: Swimmer = { view, art: null, age: -view.index * LAG, fate: 'circles', since: 0 }
      void loadCreature(view.sprite).then((art) => { swimmer.art = art }).catch(() => undefined)
      return swimmer
    })
  }
  private turn(swimmer: Swimmer, fate: Swimmer['fate']) {
    if (swimmer.fate === 'circles') Object.assign(swimmer, { fate, since: 0 })
  }
  sink() {
    for (const swimmer of this.swimmers) this.turn(swimmer, 'sinks')
  }
  // One of them rises, the other turns away. False when it was never here
  call(sprite: string): boolean {
    const called = this.swimmers.find(({ view, fate }) => fate === 'circles' && view.sprite === sprite)
    if (!called) return false
    this.turn(called, 'called')
    this.sink()
    return true
  }
  get here() { return this.swimmers.some(({ fate }) => fate === 'circles') }
  // Stays the same while they circle, so nobody has to chase a button
  get spots(): readonly Spot[] {
    return this.swimmers.filter(({ fate }) => fate === 'circles').map(({ view }) => this.course.loops[view.index])
  }

  step(dt: number) {
    for (const swimmer of this.swimmers) {
      swimmer.age += dt
      swimmer.since += dt
    }
    if (this.swimmers.some(({ fate, since }) => fate !== 'circles' && since > SINKS)) this.swimmers = this.swimmers.filter(({ fate, since }) => fate === 'circles' || since <= SINKS)
  }
  settle() {
    this.swimmers = this.swimmers.filter(({ fate }) => fate === 'circles')
    for (const swimmer of this.swimmers) swimmer.age = Math.max(swimmer.age, RISES)
  }

  // Where one swims now, from the ground before the door
  placeOf({ view: { index }, age, fate, since }: Swimmer): Under {
    const { loops, loop, size } = this.course
    const [cx, cy] = loops[index]
    const side = index ? -1 : 1
    const angle = age * PACE * side + index * PI
    const come = glide(during(age, 0, RISES))
    const near = size * (0.94 + sin(age * 0.8 + index * 2) * 0.05)
    const [x, y] = [cx + cos(angle) * loop[0], cy + sin(angle) * loop[1]]
    // Out of the shaft, and back into it
    const from = (share: number): Under => ({ x: x * share, y: 14 + (y - 14) * share, size: near * (0.12 + 0.88 * share), power: clamp(share * 1.5), flip: sin(angle) * side > 0 })
    if (fate === 'circles') return from(come)
    const gone = glide(during(since, 0, SINKS))
    // The one who was called comes to the middle, and stays large
    if (fate === 'called') return { ...from(come), x: x * (1 - gone), y: y + (14 - y) * gone, power: 1 - during(since, SINKS * 0.7, SINKS) }
    return { ...from(1 - gone), x: x * (1 - gone) + sin(gone * PI) * side * -26, flip: side > 0 === since > 0.25, flat: SQUASHED * (1 - gone * 0.4) }
  }
  draw(ctx: Ctx, x: number, y: number, time: number) {
    for (const swimmer of this.swimmers) {
      const { art, age, view: { elements, index } } = swimmer
      if (!art || age <= 0) continue
      const under = this.placeOf(swimmer)
      drawUnder(ctx, art, elements, { ...under, x: x + under.x, y: y + under.y }, time + index * 1.9)
    }
  }
}
