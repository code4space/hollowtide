import type { Point } from '../../fx/elements'
import type { Brush } from '../../fx/show/brush'
import type { Body } from '../../fx/show/cast'
import { between, ease, luck, mix, range, span, type Kit } from '../../fx/show/kit'
import { cracks, shock, smoke, splash } from '../../fx/show/pieces'
import type { Sketch } from '../../fx/show/sketches/shared'

const INK = ['#2a1647', '#8a5ad6', '#150a26'] as const
const WOOD = ['#a87242', '#5a3722', '#d9a866'] as const
const SAND = ['#a7a0b8', '#7d7699', '#565075'] as const
const TURN = Math.PI * 2

function plank(b: Brush, { x, y }: Point, turn: number, long: number, alpha = 1) {
  const [cos, sin] = [Math.cos(turn * TURN), Math.sin(turn * TURN)]
  const board = (half: number, thick: number) => [[-half, -thick], [half, -thick], [half, thick], [-half, thick]].map(([a, z]) => ({ x: x + a! * cos - z! * sin, y: y + a! * sin + z! * cos }))
  b.poly(board(long + 1, 5), WOOD[1], alpha)
  b.poly(board(long, 3.5), WOOD[0], alpha)
  b.stroke([{ x: x - cos * long * 0.8, y: y - sin * long * 0.8 }, { x: x + cos * long * 0.5, y: y + sin * long * 0.5 }], WOOD[2], 1, 1, alpha)
}

function splinters(s: Kit, from: number, at: Point, count = 10) {
  range(count).forEach((i) => s.paint(from + luck(i) * 0.04, 0.4, (b, k) => {
    const angle = -Math.PI * luck(i + 11)
    const far = (22 + luck(i + 3) * 40) * ease.out(k)
    b.rect(at.x + Math.cos(angle) * far, at.y + Math.sin(angle) * far + 46 * k * k, 6 - (i % 3), 2 + (i % 2), i % 2 ? WOOD[0] : WOOD[1], 1 - span(k, 0.7, 1))
  }))
}

// Runs down wherever it lands
function inked(s: Kit, from: number, at: Body, seed: number) {
  s.paint(from, 0.5, (b, k) => {
    const alpha = 1 - span(k, 0.65, 1)
    const wide = ease.out(span(k, 0, 0.25))
    range(7).forEach((i) => {
      const angle = (i / 7) * TURN + seed
      b.disc(at.x + Math.cos(angle) * 20 * wide, at.y + Math.sin(angle) * 15 * wide, (5 + luck(i + seed) * 7) * wide, INK[i % 3 === 0 ? 1 : 0], alpha)
    })
    b.disc(at.x, at.y, 17 * wide, INK[2], alpha)
    range(4).forEach((i) => b.rect(at.x - 16 + i * 10, at.y, 3, (10 + luck(i + seed) * 24) * k, INK[2], alpha))
    b.disc(at.x, at.feet, 30 * wide, INK[2], alpha * 0.7, 0.24)
  })
}

export const HARROW_SKETCHES: Record<string, Sketch> = {
  loosePlanks: (s) => {
    range(4).forEach((i) => {
      const from = { x: s.me.x + (luck(i) - 0.5) * 60, y: s.me.y - 20 + luck(i + 2) * 30 }
      const to = { x: s.target.x + (luck(i + 5) - 0.5) * 24, y: s.target.y + (luck(i + 6) - 0.5) * 24 }
      s.paint(i * 0.05, 0.22, (b, k) => plank(b, between(from, to, ease.in(k) * 0.4 + k * 0.6, 34 - i * 6), luck(i) + k * (1.1 + luck(i)), 13 + (i % 2) * 4))
      splinters(s, 0.22 + i * 0.05, to, 6)
    })
  },
  inkBroadside: (s) => {
    const mouth = { x: s.me.x + s.ahead * 24, y: s.me.y + 22 }
    s.foes.forEach((foe, n) => {
      range(9).forEach((i) => s.paint(n * 0.04 + i * 0.018, 0.24, (b, k) => {
        const { x, y } = between(mouth, foe, ease.out(k), 26 + n * 8)
        b.disc(x, y, mix(5, 10, k) - i * 0.6, INK[2])
        b.disc(x - 1, y - 2, mix(3, 7, k) - i * 0.6, i % 4 ? INK[0] : INK[1])
      }))
      inked(s, 0.24 + n * 0.04, foe, n + 1)
    })
    s.paint(0.24, 0.5, (b, k) => b.wash(INK[2], 0.42 * (1 - ease.in(k))), 'back')
  },
  // Ploughs up the sand all the way there
  dragAnchor: (s) => {
    const past = between({ x: s.me.x, y: s.me.feet }, { x: s.target.x, y: s.target.feet }, 1.2)
    s.paint(0, 0.5, (b, k) => b.stroke([{ x: s.me.x, y: s.me.feet }, between({ x: s.me.x, y: s.me.feet }, past, ease.out(span(k, 0, 0.45)))], SAND[2], 3, 7, 1 - span(k, 0.7, 1)), 'floor')
    range(5).forEach((i) => smoke(s, i * 0.04, between({ x: s.me.x, y: s.me.feet - 4 }, past, (i + 1) / 5), { count: 4, reach: 16, size: 9, colors: SAND, lasts: 0.4, rise: 14 }))
    shock(s, 0.2, s.target, { reach: 54, rings: 1, color: SAND[0] })
  },
  // It lands beside whoever kept still, and on whoever did not
  anchorDrop: (s) => {
    cracks(s, 0.22, s.target, { reach: 62, arms: 8, stays: false })
    shock(s, 0.22, s.target, { reach: 104, rings: 3, color: SAND[0] })
    smoke(s, 0.22, { x: s.target.x, y: s.target.feet - 6 }, { count: 12, reach: 58, size: 14, colors: SAND, lasts: 0.6, rise: 18 })
  },
  slamHatch: (s) => {
    const low = { x: s.target.x, y: s.target.feet - 12 }
    shock(s, 0.14, s.target, { reach: 66, rings: 2, color: WOOD[2] })
    splinters(s, 0.14, low, 12)
    smoke(s, 0.14, low, { count: 7, reach: 36, size: 9, colors: SAND, lasts: 0.4, rise: 8 })
  },
  haulIn: (s) => {
    smoke(s, 0.12, { x: s.target.x, y: s.target.feet - 4 }, { count: 7, reach: 26, size: 9, colors: SAND, lasts: 0.4, rise: 10 })
    range(6).forEach((i) => s.paint(0.18 + i * 0.02, 0.24, (b, k) => {
      const y = s.target.y - 26 + i * 10
      b.stroke([between({ x: s.target.x, y }, { x: s.me.x, y }, ease.out(k)), between({ x: s.target.x, y }, { x: s.me.x, y }, ease.in(k))], '#ffffff', 1, 2, 0.7 * (1 - k))
    }))
  },
  squeeze: (s) => {
    range(3).forEach((i) => s.paint(i * 0.06, 0.3, (b, k) => b.hoop(s.target.x, s.target.y - 14 + i * 14, mix(40, 18, ease.in(k)), i % 2 ? '#c9a2ff' : '#ffffff', 3, 1 - span(k, 0.7, 1), 0.4)))
    splash(s, 0.2, { ...s.target, feet: s.target.y + 12 }, { wide: 26, tall: 24, lasts: 0.34, colors: ['#8fd0ee', '#ffffff', '#3a6fa8'] })
  },
}
