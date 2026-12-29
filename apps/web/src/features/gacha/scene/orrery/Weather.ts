import type { Element } from '@hollowtide/contracts'
import { clamp, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { chance, dot, TURN } from '../../../../stage/strokes'
import type { Act } from '../../show/Director'
import { bolt } from './bolt'

const { sin, cos, exp, floor, max, round, sqrt } = Math

type Sky = 'gale' | 'spark' | 'lumen'
// Where the dome is open towards it, as shares of the way to the lens
const SKIES: Record<Sky, { glow: RGB; at: Spot }> = { gale: { glow: [44, 118, 98], at: [-0.86, -0.92] }, spark: { glow: [96, 64, 190], at: [0.14, -0.72] }, lumen: { glow: [92, 70, 34], at: [0.88, -0.8] } }
const isSky = (element: Element | null): element is Sky => element !== null && element in SKIES
const REACH = 62
// How much of it there is. Nothing flashes while somebody has to look at the rings
const SHARES: Record<Act['kind'], number> = { rest: 1, call: 0.35, reveal: 0.35, bait: 0.6, approach: 0, decide: 0, answer: 0.6 }

// The part of the sky the lens looks at, and what comes down from there
export class Weather {
  private element: Sky | null = null
  // The one before it fades first
  private power = 0

  get blows() { return this.element === 'gale' ? this.power : 0 }
  get crackles() { return this.element === 'spark' ? this.power : 0 }
  get shines() { return this.element === 'lumen' ? this.power : 0 }

  step(dt: number, wanted: Element | null, during: Act['kind']) {
    const next = isSky(wanted) ? wanted : null
    const isNew = next !== this.element
    this.power += ((isNew ? 0 : SHARES[during]) - this.power) * (1 - exp(-dt * (isNew ? 9 : 2.6)))
    if (isNew && this.power < 0.05) this.element = next
  }
  settle(wanted: Element | null, during: Act['kind']) {
    this.element = isSky(wanted) ? wanted : null
    this.power = SHARES[during]
  }

  // The ground before the door lies on x, y, and the lens so far above it
  draw(ctx: Ctx, left: number, floor: number, rail: number, time: number) {
    const { element, power } = this
    if (!element || power < 0.03) return
    const { glow, at: [across, up] } = SKIES[element]
    const [x, y] = [left + clamp(across * rail, 24 - left, left - 24), max(22, floor + up * rail)]
    drawGlow(ctx, x, y, round(REACH * 1.5), glow, power * 0.9)
    if (element === 'gale') whirl(ctx, x, y, time, power)
    if (element === 'spark') thunderhead(ctx, x, y, time, power)
    if (element === 'lumen') cluster(ctx, x, y, time, power)
    ctx.globalAlpha = 1
  }
}

// Wind that has found something to turn around
function whirl(ctx: Ctx, x: number, y: number, time: number, power: number) {
  for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 90; i++) {
    const share = i / 90
    const angle = arm * (TURN / 3) + share * 4.2 - time * 0.7
    const reach = 4 + share * REACH
    ctx.globalAlpha = power * (1 - share ** 2) * (0.75 + sin(share * 16 - time * 5) * 0.25)
    dot(ctx, x + cos(angle) * reach, y + sin(angle) * reach * 0.56, share < 0.5 ? 3 : 2, share > 0.7 ? '#4fae94' : arm ? '#7fe8c4' : '#dffff2')
  }
}

// A round lump of cloud with a flat foot
function heap(ctx: Ctx, x: number, y: number, size: number, ink: string) {
  ctx.fillStyle = ink
  for (let row = -round(size); row <= size * 0.4; row++) {
    const half = round(sqrt(max(0, size * size - row * row)))
    ctx.fillRect(round(x) - half, round(y) + row, half * 2 + 1, 1)
  }
}
function thunderhead(ctx: Ctx, x: number, y: number, time: number, power: number) {
  const beat = floor(time * 1.8)
  const since = time * 1.8 - beat
  // Dark heaps, lit from inside
  for (let i = 0; i < 11; i++) {
    const [px, py] = [x + (chance(i, 74) - 0.5) * REACH * 2, y + (chance(i, 75) - 0.4) * REACH * 0.7]
    const size = 7 + chance(i, 76) * 8
    ctx.globalAlpha = power * 0.8
    heap(ctx, px, py, size, i % 2 ? '#31246e' : '#40318a')
    heap(ctx, px - 1, py - 2, size - 3, i % 2 ? '#5a46b4' : '#7660d2')
  }
  if (chance(beat, 61) > 0.25) {
    const at = (salt: number): Spot => [x + (chance(beat, salt) - 0.5) * REACH * 1.4, y + (chance(beat, salt + 1) - 0.5) * REACH * 0.8]
    drawGlow(ctx, ...at(62), 30, SKIES.spark.glow, power * (1 - since))
    ctx.globalAlpha = power * clamp(1.1 - since * 1.6)
    bolt(ctx, at(62), at(64), beat, 14)
  }
  for (let i = 0; i < 18; i++) {
    const run = floor(time * 5 + i * 0.7)
    ctx.globalAlpha = power * (chance(run, i) > 0.6 ? 0.9 : 0.2)
    dot(ctx, x + (chance(i, 71) - 0.5) * REACH * 2, y + (chance(i, 72) - 0.5) * REACH * 1.1, i % 5 ? 1 : 2, i % 3 ? '#c9b4ff' : '#ffffff')
  }
}

function cluster(ctx: Ctx, x: number, y: number, time: number, power: number) {
  for (let i = 0; i < 46; i++) {
    const reach = 4 + sqrt(chance(i, 81)) * REACH
    const angle = chance(i, 82) * TURN + time * 0.05
    const shine = sin(time * (0.9 + chance(i, 83)) + i) * 0.25 + 0.75
    const [px, py] = [round(x + cos(angle) * reach), round(y + sin(angle) * reach * 0.62)]
    const size = i % 5 ? (i % 2 ? 1 : 2) : 3
    ctx.globalAlpha = power * shine
    dot(ctx, px, py, size, i % 4 ? '#ffe9a8' : '#ffffff')
    if (size < 3) continue
    ctx.globalAlpha = power * shine * 0.8
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let ray = 2; ray < 5; ray++) dot(ctx, px + dx * ray, py + dy * ray, 1, '#ffd878')
  }
}
