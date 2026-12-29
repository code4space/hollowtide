import type { Adorn, Line } from '../../approach/materials'
import { chance, dot, TURN } from '../../../../stage/strokes'

const LINES = [{ out: 3, ink: '#c8f4ee', gap: 0.1 }, { out: 6, ink: '#6fc0cc', gap: 0.34 }, { out: 10, ink: '#2f7f98', gap: 0.56 }] as const
const { sin, cos, round, max } = Math

// Rings here are ripples: each line is followed by fainter ones, and all of them breathe slowly
export const rippled: Adorn = (ctx, { x, y, r, t }: Line) => {
  for (const [k, { out, ink, gap }] of LINES.entries()) {
    const count = max(16, round((r + out) * 2.6))
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TURN
      if (sin(angle * (3 + k) + t * (0.7 - k * 0.2) + k * 2) * 0.5 + 0.5 < gap) continue
      const reach = r + out + sin(angle * 5 - t * 1.6 + k) * 1.1
      dot(ctx, x + cos(angle) * reach, y + sin(angle) * reach, 1, ink)
    }
  }
  // A few drops that it threw up
  for (let i = 0; i < 9; i++) {
    const age = (t * 0.5 + chance(i, 3)) % 1
    const angle = chance(i, 4) * TURN + i
    dot(ctx, x + cos(angle) * (r + 5 + age * 9), y + sin(angle) * (r + 5 + age * 9), age < 0.6 ? 2 : 1, LINES[age < 0.5 ? 0 : 1].ink)
  }
}
