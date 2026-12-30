import type { Point } from '../../fx/elements'
import type { Brush } from '../../fx/show/brush'
import { between, ease, luck, mix, range, span, type Kit } from '../../fx/show/kit'
import { shock, smoke, splash } from '../../fx/show/pieces'
import type { Sketch } from '../../fx/show/sketches/shared'

const DOWN = ['#fff4fb', '#eac4dc', '#b48cc8'] as const
const LAKE = ['#c8f0ec', '#5f9cae', '#1c3a5c'] as const
const PETALS = ['#fff0f7', '#f3bcd6', '#d989b6'] as const
const GOLD = '#ffd878'
const TURN = Math.PI * 2

function petal(b: Brush, { x, y }: Point, turn: number, i: number, alpha = 1, size = 1) {
  const [long, thick] = [3.4 * size, (1.4 + Math.abs(Math.sin(turn * TURN)) * 1.6) * size]
  b.disc(x, y, long, PETALS[2], alpha, (thick + 0.8) / long)
  b.disc(x, y - 0.6, long - 0.7, PETALS[i % 2]!, alpha, thick / long)
}
// Falls the way a feather does
const floating = (s: Kit, from: number, at: Point, count: number, reach: number, rise: number) => range(count).forEach((i) => s.paint(from + luck(i) * 0.08, 0.72, (b, k) => {
  const way = (luck(i + 5) - 0.5) * 2
  const x = at.x + way * reach * ease.out(k) + Math.sin(k * 9 + i) * 4
  petal(b, { x, y: at.y - Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.6) * (rise + luck(i + 9) * 18) + k * k * 26 }, k * 1.4 + luck(i), i, 1 - span(k, 0.72, 1))
}))

export const LULL_SKETCHES: Record<string, Sketch> = {
  // Soft, and the water knows better
  softTail: (s) => {
    const at = { x: s.target.x, y: s.target.feet - 10 }
    shock(s, 0.2, s.target, { reach: 92, rings: 3, color: LAKE[0] })
    splash(s, 0.2, s.target, { wide: 84, tall: 46, colors: LAKE, lasts: 0.5 })
    smoke(s, 0.2, at, { count: 11, reach: 46, size: 11, colors: DOWN, lasts: 0.6, rise: 16 })
    floating(s, 0.22, { x: at.x, y: s.target.y }, 12, 60, 30)
  },
  // Rings of nothing at all. What was gathered drifts over to it
  hushNow: (s) => {
    const lips = { x: s.me.x + s.ahead * 16, y: s.me.y + 18 }
    s.paint(0, 0.7, (b, k) => b.wash('#0b0a24', 0.34 * Math.sin(k * Math.PI)), 'back')
    range(4).forEach((i) => s.paint(i * 0.07, 0.5, (b, k) => b.hoop(lips.x, lips.y, 10 + ease.out(k) * (s.width * 0.62), i % 2 ? '#e8dcff' : '#ffffff', i % 2 ? 2 : 3, 0.8 * (1 - k))))
    s.foes.forEach((foe, n) => {
      s.paint(0.2 + n * 0.03, 0.4, (b, k) => b.hoop(foe.x, foe.y, mix(34, 12, ease.in(k)), '#e8dcff', 2, 1 - k))
      range(6).forEach((i) => s.paint(0.26 + n * 0.03 + i * 0.03, 0.5, (b, k) => {
        const { x, y } = between({ x: foe.x + (luck(i + n * 7) - 0.5) * 30, y: foe.y + (luck(i + n * 7 + 3) - 0.5) * 30 }, lips, ease.in(k), 18 + luck(i) * 26)
        b.disc(x, y, 3 - k, GOLD, 0.45)
        b.rect(x - 1, y - 1, 2, 2, '#fffdf0', 1 - span(k, 0.85, 1))
      }))
    })
  },
  // Everything on its back flowers at once
  growBack: (s) => {
    s.paint(0, 0.7, (b, k) => b.glow(s.me.x, s.me.y, 90 * ease.out(k), '#9adf9a', 0.24 * (1 - k)), 'back')
    range(11).forEach((i) => {
      const [size, side] = [1.1 + luck(i + 2) * 0.9, (i - 5) / 5]
      const at = { x: s.me.x + side * 118, y: s.me.y + mix(-62, 34, side * side) + luck(i + 4) * 14 }
      s.paint(0.04 + Math.abs(i - 5) * 0.05, 0.7, (b, k) => {
        const open = ease.back(span(k, 0, 0.45))
        const alpha = 1 - span(k, 0.75, 1)
        range(7).forEach((p) => { const angle = (p / 7) * TURN + i; petal(b, { x: at.x + Math.cos(angle) * 6.4 * size * open, y: at.y + Math.sin(angle) * 4.4 * size * open }, p / 7, p, alpha, size) })
        b.disc(at.x, at.y, 2.6 * size * open, GOLD, alpha)
      })
    })
    range(14).forEach((i) => s.paint(0.1 + luck(i) * 0.3, 0.5, (b, k) => b.rect(s.me.x + (luck(i + 2) - 0.5) * 220, s.me.y + 40 - k * (50 + luck(i + 6) * 40), 2, 3, i % 2 ? '#c8f0c0' : '#ffffff', 1 - k)))
  },
  // Word for word, only paler
  sayItBack: (s) => {
    range(5).forEach((i) => s.paint(i * 0.05, 0.26, (b, k) => {
      const { x, y } = between(s.me, s.target, ease.in(k), 12)
      const size = mix(7, 20, k)
      b.hoop(x, y, size, i % 2 ? '#e8b4e4' : '#fff4fb', 2, 1 - span(k, 0.85, 1))
    }))
    shock(s, 0.24, s.target, { reach: 54, rings: 2, color: DOWN[1] })
    floating(s, 0.24, s.target, 7, 34, 16)
  },
}
