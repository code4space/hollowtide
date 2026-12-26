import type { Point } from '../../fx/elements'
import type { Brush } from '../../fx/show/brush'
import { between, ease, luck, mix, range, span } from '../../fx/show/kit'
import { shock, smoke, splash } from '../../fx/show/pieces'
import type { Sketch } from '../../fx/show/sketches/shared'

const BRASS = ['#f0b04a', '#7f5230', '#ffe9a0'] as const
const SEA = ['#69b7ae', '#e2f7e8', '#1a5a86'] as const
const SPRAY = ['#9cc3d6', '#6a96c8', '#456ba4'] as const
const TURN = Math.PI * 2

function wheel(b: Brush, { x, y }: Point, radius: number, turn: number, alpha = 1) {
  const teeth = Math.round(radius * 0.7)
  range(teeth).forEach((i) => {
    const angle = (i / teeth + turn) * TURN
    b.disc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 3, BRASS[0], alpha)
  })
  b.hoop(x, y, radius, BRASS[1], 6, alpha)
  b.hoop(x, y, radius - 1, BRASS[0], 3, alpha)
  range(5).forEach((i) => {
    const angle = (i / 5 + turn) * TURN
    b.stroke([{ x, y }, { x: x + Math.cos(angle) * (radius - 4), y: y + Math.sin(angle) * (radius - 4) }], BRASS[0], 2, 2, alpha)
  })
  b.disc(x, y, 4, BRASS[2], alpha)
}

function sparks(b: Brush, { x, y }: Point, k: number, seed: number) {
  range(9).forEach((i) => {
    const angle = TURN * luck(seed + i)
    const far = (10 + luck(seed + i + 4) * 32) * ease.out(k)
    b.rect(x + Math.cos(angle) * far, y + Math.sin(angle) * far + 22 * k * k, 3 - Math.round(k), 2, i % 2 ? BRASS[2] : BRASS[0], 1 - span(k, 0.6, 1))
  })
}

// A round arc, from one time of day to another
const arc = ({ x, y }: Point, radius: number, from: number, to: number): Point[] =>
  range(13).map((i) => { const angle = mix(from, to, i / 12) * TURN; return { x: x + Math.sin(angle) * radius, y: y - Math.cos(angle) * radius } })

export const HORO_SKETCHES: Record<string, Sketch> = {
  // You can see it coming: a hill of water, and the oar behind it
  slowPaddle: (s) => {
    const from = { x: s.me.x - s.ahead * -40, y: s.me.feet - 8 }
    const to = { x: s.target.x, y: s.target.feet }
    s.paint(0, 0.24, (b, k) => {
      const { x, y } = between(from, to, ease.in(k))
      const tall = mix(12, 46, ease.out(k))
      range(5).forEach((i) => b.disc(x - s.ahead * i * 9, y - tall * (1 - i * 0.17) * 0.5, tall * (0.5 - i * 0.06), i % 2 ? SEA[2] : SEA[0], 0.92))
      b.disc(x + s.ahead * 4, y - tall * 0.9, tall * 0.2, SEA[1])
    })
    splash(s, 0.22, s.target, { wide: 74, tall: 84, lasts: 0.6, colors: [SEA[0], SEA[1], SEA[2]] })
    shock(s, 0.22, s.target, { reach: 96, rings: 2, color: SEA[1] })
    smoke(s, 0.26, { x: to.x, y: to.y - 6 }, { count: 8, reach: 44, size: 9, colors: [...SPRAY], lasts: 0.5, rise: 16 })
    s.shake(0.22, 'big')
  },
  // Two of them roll over everybody, never quite together
  gearTeeth: (s) => {
    const { foeMid } = s
    const reach = foeMid.w * 0.5 + 50
    range(2).forEach((n) => s.paint(n * 0.09, 0.62, (b, k) => {
      const [radius, way] = [n ? 20 : 30, n ? -1 : 1]
      const start = s.wide ? foeMid.x - s.ahead * reach : foeMid.x + way * reach
      const end = s.wide ? foeMid.x + s.ahead * reach : foeMid.x - way * reach
      const x = mix(start, end, k)
      const y = foeMid.feet - radius - 2 - n * 26 - Math.abs(Math.sin(k * Math.PI * 3)) * 6
      wheel(b, { x, y }, radius, (x / (radius * TURN)), 1 - span(k, 0.86, 1))
    }))
    s.foes.forEach((foe, i) => s.paint(0.2 + i * 0.05, 0.4, (b, k) => sparks(b, foe, k, i * 11)))
    s.shake(0.22)
  },
  windUp: (s) => {
    const at = { x: s.me.x, y: s.me.y }
    range(3).forEach((i) => s.paint(i * 0.09, 0.5, (b, k) => {
      const from = i / 3 + ease.both(k) * 0.9
      b.stroke(arc(at, 78 - i * 14, from, from + 0.24), BRASS[i % 2 ? 2 : 0], 1, 4, 1 - span(k, 0.7, 1))
    }))
    s.paint(0.3, 0.5, (b, k) => b.hoop(at.x, at.y, mix(60, 104, ease.out(k)), BRASS[2], 3, 1 - k))
  },
  // Against the clock
  turnBack: (s) => {
    range(3).forEach((i) => s.paint(i * 0.07, 0.6, (b, k) => {
      const from = i / 3 - ease.out(k) * 1.4
      b.stroke(arc(s.me, 92 - i * 16, from, from + 0.3), BRASS[i % 2 ? 0 : 2], 4, 1, 1 - span(k, 0.7, 1))
    }))
  },
}
