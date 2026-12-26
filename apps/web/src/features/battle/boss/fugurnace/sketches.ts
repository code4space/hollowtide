import type { Point } from '../../fx/elements'
import type { Brush } from '../../fx/show/brush'
import type { Body } from '../../fx/show/cast'
import { between, ease, luck, mix, range, span, type Kit } from '../../fx/show/kit'
import { shock, smoke } from '../../fx/show/pieces'
import type { Sketch } from '../../fx/show/sketches/shared'

const MELT = ['#fffdf0', '#ffe88a', '#ffc04a', '#ff8a34', '#e4502a', '#7a1a2a'] as const
const SOOT = ['#9a7690', '#6a4a70', '#3c2850'] as const
const ICE = ['#ffffff', '#d4f0ff', '#a4d2f2', '#6fa6dc'] as const
const TURN = Math.PI * 2

// Its mouth, whichever way the team is
const mouthOf = ({ me, ahead, wide }: Kit): Point => (wide ? { x: me.x + ahead * 34, y: me.feet - 48 } : { x: me.x - 20, y: me.feet - 40 })

function shards(s: Kit, from: number, at: Point, { count = 10, reach = 40, colors = MELT as readonly string[], lasts = 0.42 } = {}) {
  range(count).forEach((i) => s.paint(from + luck(i) * 0.03, lasts, (b, k) => {
    const angle = -Math.PI * (0.05 + luck(i + 11) * 0.9)
    const far = (reach * 0.5 + luck(i + 3) * reach) * ease.out(k)
    const [x, y] = [at.x + Math.cos(angle) * far, at.y + Math.sin(angle) * far + 54 * k * k]
    const lean = angle + k * 5
    b.stroke([{ x, y }, { x: x + Math.cos(lean) * 9, y: y + Math.sin(lean) * 9 }], colors[i % 3]!, 4, 1, 1 - span(k, 0.75, 1))
  }))
}

// A drop with a waist, longer the faster it goes
function gob(b: Brush, at: Point, way: Point, size: number) {
  const long = Math.hypot(way.x, way.y) || 1
  const [dx, dy] = [way.x / long, way.y / long]
  range(5).forEach((i) => b.disc(at.x - dx * i * size * 0.8, at.y - dy * i * size * 0.8, size * (1 - i * 0.18) + 2, MELT[4]))
  range(5).forEach((i) => b.disc(at.x - dx * i * size * 0.8, at.y - dy * i * size * 0.8, size * (1 - i * 0.18), MELT[i > 2 ? 3 : 2]))
  b.disc(at.x + dx * size * 0.2, at.y + dy * size * 0.2, size * 0.55, MELT[0])
}

// It runs down, and sets on the way
function splat(s: Kit, from: number, at: Body) {
  s.paint(from, 0.5, (b, k) => {
    const [wide, alpha] = [ease.out(span(k, 0, 0.2)), 1 - span(k, 0.7, 1)]
    range(8).forEach((i) => {
      const angle = (i / 8) * TURN + 0.4
      b.disc(at.x + Math.cos(angle) * 19 * wide, at.y + Math.sin(angle) * 14 * wide, (5 + luck(i) * 6) * wide, k < 0.35 ? MELT[2] : MELT[4], alpha)
    })
    b.disc(at.x, at.y, 15 * wide, k < 0.3 ? MELT[0] : k < 0.55 ? MELT[2] : MELT[3], alpha)
    range(5).forEach((i) => b.rect(at.x - 18 + i * 9, at.y, 3, (8 + luck(i + 2) * 26) * k, k < 0.5 ? MELT[2] : MELT[4], alpha))
  })
}

export const FURNACE_SKETCHES: Record<string, Sketch> = {
  glassSpit: (s) => {
    const mouth = mouthOf(s)
    const way = { x: s.target.x - mouth.x, y: s.target.y - mouth.y }
    range(3).forEach((i) => s.paint(i * 0.045, 0.24, (b, k) => gob(b, between(mouth, s.target, ease.in(k) * 0.5 + k * 0.5, 30 - i * 8), way, [9, 6, 4][i]!)))
    splat(s, 0.24, s.target)
    shards(s, 0.24, s.target, { count: 14, reach: 46 })
    s.paint(0.24, 0.3, (b, k) => b.glow(s.target.x, s.target.y, mix(30, 62, k), MELT[3], 0.6 * (1 - k)))
    smoke(s, 0.34, s.target, { count: 5, reach: 16, size: 8, colors: SOOT, lasts: 0.5, rise: 34 })
  },
  // Every flap at once
  flare: (s) => {
    const home = { x: s.me.x, y: s.me.feet - 64 }
    s.paint(0, 0.16, (b, k) => range(12).forEach((i) => {
      const angle = (i / 12) * TURN
      const [near, far] = [170 - k * 100, 200 - k * 110]
      b.stroke([{ x: home.x + Math.cos(angle) * far, y: home.y + Math.sin(angle) * far }, { x: home.x + Math.cos(angle) * near, y: home.y + Math.sin(angle) * near }], MELT[1], 1, 2, k)
    }))
    s.flash(0.18, '#fff0b8', 0.6)
    range(3).forEach((i) => s.paint(0.18 + i * 0.07, 0.42, (b, k) => b.hoop(home.x, home.y, 50 + ease.out(k) * 250, MELT[i]!, 8 - i * 2, 1 - k)))
    s.paint(0.18, 0.4, (b, k) => range(16).forEach((i) => {
      const angle = (i / 16) * TURN + 0.1
      const far = 60 + ease.out(k) * 240
      b.ray({ x: home.x + Math.cos(angle) * 44, y: home.y + Math.sin(angle) * 44 }, { x: home.x + Math.cos(angle) * far, y: home.y + Math.sin(angle) * far }, 2, i % 2 ? 9 : 16, i % 2 ? MELT[2] : MELT[1], 0.6 * (1 - k))
    }), 'back')
    s.foes.forEach((foe, n) => {
      const start = 0.26 + n * 0.04
      s.paint(start, 0.36, (b, k) => {
        const wide = 26 * ease.out(span(k, 0, 0.3)) * (1 - ease.in(span(k, 0.5, 1)))
        for (const [share, color] of [[1, MELT[3]], [0.7, MELT[1]], [0.35, MELT[0]]] as const) b.poly([{ x: foe.x - wide * share, y: foe.feet }, { x: foe.x - wide * share * 0.4, y: foe.top - 40 }, { x: foe.x + wide * share * 0.4, y: foe.top - 40 }, { x: foe.x + wide * share, y: foe.feet }], color, 0.85)
      })
      shock(s, start, foe, { reach: 46, rings: 1, color: MELT[2] })
    })
  },
  // Slowly, one does not hurry a bubble
  blowBubble: (s) => {
    const mouth = mouthOf(s)
    const home = { x: s.target.x, y: s.target.feet - 80 }
    s.paint(0, 0.66, (b, k, t) => {
      const go = ease.both(span(k, 0.3, 1))
      const at = between(mouth, home, go, 34)
      const [r, wobble] = [mix(4, 25, ease.out(k)), Math.sin(t * 26) * 0.07]
      b.disc(at.x, at.y, r + 1, MELT[5], 1, 1 + wobble)
      b.hoop(at.x, at.y, r, MELT[2], 3, 1, 1 + wobble)
      b.disc(at.x, at.y, r - 3, MELT[3], 0.75, 1 + wobble)
      b.disc(at.x + r * 0.1, at.y + r * 0.2, r * 0.5, MELT[1], 0.7)
      b.rect(at.x - r * 0.6, at.y - r * 0.55, 4, 4, MELT[0])
      // The thread it hangs by
      if (k < 0.42) b.stroke([mouth, { x: at.x, y: at.y }], MELT[2], 4, 2, 1 - span(k, 0.3, 0.42))
    })
    range(7).forEach((i) => s.paint(0.1 + i * 0.05, 0.3, (b, k) => b.rect(mouth.x + (luck(i) - 0.7) * 50 * k, mouth.y + (luck(i + 4) - 0.6) * 50 * k, 2, 2, MELT[1], 1 - k)))
  },
  coolOff: (s) => {
    const { target } = s
    range(3).forEach((i) => s.paint(i * 0.06, 0.24, (b, k) => b.hoop(target.x, target.feet - 84, mix(96, 62, ease.in(k)), ICE[i]!, 3, k)))
    s.flash(0.3, '#dff4ff', 0.5)
    shards(s, 0.3, { x: target.x, y: target.feet - 70 }, { count: 24, reach: 74, colors: ICE, lasts: 0.55 })
    shock(s, 0.32, target, { reach: 80, rings: 2, color: ICE[2] })
    smoke(s, 0.32, { x: target.x, y: target.feet - 30 }, { count: 8, reach: 40, size: 11, colors: [ICE[0], ICE[1], ICE[2]], lasts: 0.6, rise: 8 })
  },
}
