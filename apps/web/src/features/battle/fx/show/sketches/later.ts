import { between, ease, range, span } from '../kit'
import { fire, puffs, type Three } from '../scenes/land-kit'
import { blob, flame } from '../scenes/night-pieces'
import type { Sketch } from './shared'

// What an ultimate left for later, when its time comes
const LANDS = 0.22
const SMOG: Three = ['#a884e0', '#7a55b8', '#4d347c']

export const LATER: Record<string, Sketch> = {
  // Everybody is out of the smog but the foes
  smokeBreak: (s) => {
    const [from, to] = [{ x: s.me.x + s.ahead * s.me.w * 0.4, y: s.me.y - 8 }, { x: s.foeMid.x, y: s.foeMid.feet - 6 }]
    puffs(s, 0, { x: to.x, y: to.y + 8 }, { count: 9, wide: s.foeMid.w * 0.5, size: 13, lasts: 0.3, colors: SMOG })
    s.paint(0, LANDS, (b, k, t) => {
      const at = between(from, to, k, s.wide ? 58 : 20)
      const turn = s.ahead * k * 1.6
      b.glow(at.x, at.y, 30, '#ff9a3c', 0.3)
      b.thing('bigMatch', { ...at, size: 0.7, turn, frame: 1 })
      flame(b, { x: at.x + Math.sin(turn * Math.PI * 2) * 22, y: at.y - Math.cos(turn * Math.PI * 2) * 22 + 5 }, 22, t)
    })
    s.flash(LANDS, '#ffd84a', 0.35)
    s.shake(LANDS)
    // It catches in the middle and runs to both ends
    s.foes.forEach((foe, i) => {
      const late = LANDS + (Math.abs(foe.x - to.x) / s.width) * 0.3
      fire(s, late, 0.62, { x: foe.x, y: foe.feet + 3 }, { wide: foe.w * 1.15, tall: foe.h * 1.1, seed: i * 3 })
    })
    s.paint(LANDS + 0.06, 0.7, (b, k) => range(7).forEach((i) => {
      const [way, up] = [i - 3, ease.out(span(k, i * 0.02, 1))]
      const spot = { x: to.x + way * s.foeMid.w * 0.17, y: s.foeMid.top + 8 - up * (24 + (i % 3) * 9) }
      blob(b, spot, (13 - Math.abs(way)) * Math.sin(Math.min(1, k + 0.12) * Math.PI), SMOG[i % 2 ? 1 : 2], { seed: i, lumps: 7 })
    }), 'back')
  },
}
