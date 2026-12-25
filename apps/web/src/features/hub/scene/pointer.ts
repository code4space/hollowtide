import type { Ctx } from './canvas'
import { drawGlow } from './glow'
import type { Landmark, Layout } from './layouts'

const ARROW = ['.wwwww.', '.wbbbw.', '.wbbbw.', 'wwbbbww', '.wbbbw.', '..wbw..', '...w...']
const INKS: Record<string, string> = { w: '#2a1a1c', b: '#ffcf5a' }
const LIGHT = [96, 74, 26] as const

// Shows where in the scene a place lies
export function drawPointer(ctx: Ctx, { landmarks }: Layout, landmark: Landmark, left: number, top: number, time: number) {
  const box = landmarks[landmark]
  if (!box) return
  const [x, y, width, height] = box
  const middle = Math.round(x + width / 2 - left)
  drawGlow(ctx, middle, y + height / 2 - top, Math.round(Math.max(width, height) * 0.72), LIGHT, 0.8 + Math.sin(time * 6) * 0.2)
  const tip = Math.max(2, Math.round(y - top - 10 + Math.sin(time * 7) * 2))
  ARROW.forEach((row, r) => [...row].forEach((letter, c) => {
    if (letter === '.') return
    ctx.fillStyle = INKS[letter]!
    ctx.fillRect(middle - 3 + c, tip + r, 1, 1)
  }))
}
