import { chance, during, type Ctx, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import { dot } from '../../../stage/strokes'
import type { Script } from '../show/script'

const RIPPLES = [0.12, 0.42, 0.7] as const
const LIGHTS = 9
const TINT = [70, 120, 104] as const

// What a careful eye sees before anybody comes: rings on the water, then lights that leave it
export function drawHint(ctx: Ctx, { hint, grade }: Pick<Script, 'hint' | 'grade'>, t: number, x: number, y: number, [px, py]: Spot) {
  if (!hint || t > hint + 0.8) return
  const [wx, wy] = [x + px, y + py - 4]
  for (const from of RIPPLES) {
    const share = during(t, from * hint, from * hint + 0.7)
    if (share > 0 && share < 1) for (const lag of [0, 0.25]) drawRing(ctx, wx, wy, Math.max(0, share - lag) * 44, Math.max(0, share - lag) * 11, lag ? '#7cd4c4' : '#e9fffa', (1 - share) * 1.6)
  }
  if (grade < 5) return
  for (let i = 0; i < LIGHTS; i++) {
    const share = during(t, (0.15 + (i / LIGHTS) * 0.5) * hint, hint + 0.7)
    if (share <= 0 || share >= 1) continue
    // Out of the water, and over to the hollow
    const from = wx + (chance(i, 1) - 0.5) * 46
    const [lx, ly] = [from + (x - from) * share * share + Math.sin(share * 9 + i) * 5, wy - Math.sin(share * Math.PI * 0.62) * (44 + chance(i, 2) * 40)]
    const power = Math.sin(share * Math.PI)
    drawGlow(ctx, lx, ly, 13, TINT, power)
    dot(ctx, lx, ly, share < 0.7 ? 2 : 1, '#eafff4')
  }
}
