import { css, rgb, type Ctx } from './canvas'
import { REACTION } from './stance'

const HEART = ['.oo.oo.', 'oxxoxwo', 'oxxxxxo', '.oxxxo.', '..oxo..', '...o...']
const INKS: Record<string, string> = { o: '#3b1430', x: '#ff5f7e', w: '#ffe0e4' }

// A few hearts, for whoever says hello
export function drawHearts(ctx: Ctx, x: number, y: number, since: number) {
  if (since > REACTION + 0.5) return
  for (const [i, [dx, start]] of ([[-30, 0.16], [24, 0.28], [-4, 0.42]] as const).entries()) {
    const t = since - start
    if (t < 0 || t > 1) continue
    ctx.globalAlpha = t > 0.75 ? 0.5 : 1
    const [left, top] = [Math.round(x + dx + Math.sin(t * 7 + i) * 2), Math.round(y - 66 - i * 6 - t * 16)]
    HEART.forEach((row, py) => [...row].forEach((letter, px) => {
      if (letter === '.') return
      ctx.fillStyle = css(rgb(INKS[letter]!))
      ctx.fillRect(left + px, top + py, 1, 1)
    }))
  }
  ctx.globalAlpha = 1
}
