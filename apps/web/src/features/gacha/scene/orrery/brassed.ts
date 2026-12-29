import { dot, TURN } from '../../../../stage/strokes'
import type { Adorn, Line } from '../../approach/materials'

const { sin, cos, max, round, floor } = Math
const EDGE = [['#6d431f', 3], ['#e9bd58', 4], ['#c99238', 5], ['#6d431f', 6]] as const
const MARKS = 60
// The small worlds of a ring, by the way they go
const WORLDS = [{ pace: 0.9, start: 0, inks: ['#4a2414', '#f2d08a', '#fff6d8'] }, { pace: 0.9, start: 3.4, inks: ['#143048', '#7ec4d8', '#ffffff'] }] as const

// Rings here are brass: a scale that turns, and two small worlds on their way around it
export const brassed: Adorn = (ctx, { x, y, r, t }: Line) => {
  const count = max(24, round((r + 5) * TURN))
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TURN
    // Late light on the upper left, and one shine that runs
    const shine = cos(angle + 2.3) * 0.5 + 0.5 + max(0, cos(angle - t * 2.2)) ** 30
    for (const [ink, out] of EDGE) if (out !== 6 || shine < 0.8) dot(ctx, x + cos(angle) * (r + out), y + sin(angle) * (r + out), 1, out === 5 && shine > 0.86 ? '#fff8dc' : ink)
  }
  for (let i = 0; i < MARKS; i++) {
    const angle = (i / MARKS) * TURN + t * 0.16
    const long = i % 5 === 0 ? 3 : 1
    for (let out = 7; out < 7 + long; out++) dot(ctx, x + cos(angle) * (r + out), y + sin(angle) * (r + out), 1, i % 5 ? '#6d431f' : '#c99238')
  }
  for (const { pace, start, inks: [dark, light, bright] } of WORLDS) {
    const angle = start - t * pace
    const [wx, wy] = [x + cos(angle) * (r + 9), y + sin(angle) * (r + 9)]
    dot(ctx, wx, wy, 5, dark)
    dot(ctx, wx, wy, 3, light)
    dot(ctx, wx - 1, wy - 1, 1, floor(t * 2) % 7 ? light : bright)
  }
}
