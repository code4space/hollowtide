import type { Element } from '@hollowtide/contracts'
import { chance, type Ctx, type RGB } from '../../../stage/canvas'
import { LOOKS } from '../../../stage/looks'
import { bar, dot, TURN } from '../../../stage/strokes'

export interface Material { inks: readonly string[]; light: RGB; adorn: Adorn }
export interface Line { x: number; y: number; r: number; t: number; inks: readonly string[] }
export type Adorn = (ctx: Ctx, line: Line) => void

const at = ({ x, y }: Line, reach: number, angle: number): readonly [number, number] => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
// One thing for every few dots of the line
function around({ r }: Line, apart: number, each: (angle: number, i: number, count: number) => void) {
  const count = Math.max(8, Math.round((r * TURN) / apart))
  for (let i = 0; i < count; i++) each((i / count) * TURN, i, count)
}

// What the rings of each element are made of. All of it stays outside, so the line itself is easy to read.
// Nothing here may look like a thorn
const ADORN: Record<Element, Adorn> = {
  // Small crests run around, drops fall behind them
  tide: (ctx, line) => around(line, 4, (angle, i) => {
    const swell = Math.sin(angle * 7 - line.t * 6)
    dot(ctx, ...at(line, line.r + 3 + swell * 2, angle), swell > 0.4 ? 2 : 1, line.inks[swell > 0.4 ? 0 : 1]!)
    if (i % 9 === 0) dot(ctx, ...at(line, line.r + 7 + ((line.t * 14 + i) % 8), angle), 1, line.inks[1]!)
  }),
  ember: (ctx, line) => around(line, 6, (angle, i) => {
    const lick = 2 + chance(i, Math.floor(line.t * 11)) * 6
    bar(ctx, at(line, line.r + 2, angle), at(line, line.r + 2 + lick, angle + 0.03), line.inks[2]!, 2)
    bar(ctx, at(line, line.r + 2, angle), at(line, line.r + 1 + lick * 0.5, angle), line.inks[1]!, 1)
  }),
  // A shoot with leaves on both sides, and a blossom now and then
  bloom: (ctx, line) => around(line, 9, (angle, i) => {
    const sway = angle + Math.sin(line.t * 1.6 + i) * 0.02
    if (i % 5 === 0) {
      const [px, py] = at(line, line.r + 4, sway)
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) dot(ctx, px + dx * 2, py + dy * 2, 2, line.inks[2]!)
      return dot(ctx, px, py, 2, line.inks[0]!)
    }
    bar(ctx, at(line, line.r + 2, sway), at(line, line.r + 5, sway + (i % 2 ? 0.07 : -0.07)), line.inks[1]!, 2)
  }),
  gale: (ctx, line) => {
    for (let gust = 0; gust < 5; gust++) {
      const from = (gust / 5) * TURN + line.t * (1.7 + gust * 0.12)
      const reach = line.r + 3 + (gust % 3) * 2
      for (let i = 0; i < 16; i++) dot(ctx, ...at(line, reach + i * 0.12, from + (i * 1.4) / Math.max(12, line.r)), i > 9 ? 2 : 1, line.inks[i > 9 ? 0 : 1]!)
    }
  },
  // Laid from blocks, with pebbles that follow it
  stone: (ctx, line) => around(line, 12, (angle, i, count) => {
    const wide = (TURN / count) * 0.36
    bar(ctx, at(line, line.r + 3, angle - wide), at(line, line.r + 3, angle + wide), line.inks[i % 3 ? 2 : 1]!, 3)
    dot(ctx, ...at(line, line.r + 3, angle - wide), 1, line.inks[0]!)
    if (i % 4 === 0) dot(ctx, ...at(line, line.r + 8, angle + line.t * 0.4), 2, line.inks[1]!)
  }),
  spark: (ctx, line) => {
    const beat = Math.floor(line.t * 12)
    around(line, 5, (angle, i, count) => {
      if (chance(i >> 2, beat) < 0.35) return
      const reach = (k: number) => line.r + (k % 2 ? 6 : 2)
      bar(ctx, at(line, reach(i), angle), at(line, reach(i + 1), angle + TURN / count), line.inks[chance(i, beat) > 0.7 ? 0 : 1]!, 1)
    })
  },
  // Flakes that turn slowly
  frost: (ctx, line) => around(line, 15, (angle, i) => {
    const [px, py] = at(line, line.r + 5 + (i % 2), angle + line.t * 0.12)
    const size = i % 2 ? 1 : 2
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) dot(ctx, px + dx * size, py + dy * size, 1, line.inks[1]!)
    dot(ctx, px, py, 1, line.inks[0]!)
    dot(ctx, ...at(line, line.r + 3, angle + 0.1), 1, line.inks[2]!)
  }),
  // Bubbles swell and burst
  venom: (ctx, line) => around(line, 8, (angle, i) => {
    const age = (line.t * 0.9 + chance(i, 7)) % 1
    const [px, py] = at(line, line.r + 2 + age * 6, angle)
    const size = age < 0.3 ? 1 : age < 0.8 ? 3 : 0
    if (size) dot(ctx, px, py, size, line.inks[i % 3 ? 1 : 2]!)
    if (size === 3) dot(ctx, px, py, 1, line.inks[0]!)
  }),
  // Dusk trails after it, with a few stars caught inside
  gloom: (ctx, line) => {
    around(line, 3, (angle, i) => {
      const curl = Math.sin(angle * 3 + line.t * 1.4)
      if (curl > -0.2) dot(ctx, ...at(line, line.r + 2 + curl * 4, angle), 2, line.inks[2]!)
      if (i % 11 === 0) dot(ctx, ...at(line, line.r + 7, angle - line.t * 0.2), Math.sin(line.t * 5 + i) > 0 ? 2 : 1, line.inks[0]!)
    })
  },
  lumen: (ctx, line) => around(line, 10, (angle, i) => {
    const glint = Math.sin(line.t * 4 + i * 1.7)
    dot(ctx, ...at(line, line.r + 4, angle), i % 3 ? 1 : 2, line.inks[1]!)
    if (i % 3 === 0 && glint > 0) bar(ctx, at(line, line.r + 6, angle), at(line, line.r + 6 + glint * 4, angle), line.inks[2]!, 1)
  }),
}

const materials = new Map<Element, Material>()
export function materialOf(element: Element): Material {
  const known = materials.get(element)
  if (known) return known
  const { waves, halo } = LOOKS[element]
  const material = { inks: waves.inks, light: halo, adorn: ADORN[element] }
  materials.set(element, material)
  return material
}
