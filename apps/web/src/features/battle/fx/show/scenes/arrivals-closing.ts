import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { wobble } from './arrival-pieces'
import { blast } from './land-kit'
import { curve } from './shore-pieces'

// Closing Time: every lamp there is goes into the bag, and then the string is pulled
const CLOTH = ['#1a1338', '#2c2160', '#110c26', '#3a2d7a'] as const
const CORD = ['#f0c25a', '#fff0b8', '#7a4f1c'] as const
const GLOWS = ['#ff9a4a', '#ffe27a', '#fff0b8'] as const
const SHUTS = 0.4
const PANS = [-0.8, 0.6, -0.3, 0.9, 0]
const GOES_OUT = [0.58, 0.73, 0.88, 1.03, 1.18]
const LAST = 0.95
const LAMPS = 26
const TURN = Math.PI * 2

const hoodOf = ({ me, ahead }: Kit): Point => ({ x: me.x + ahead * me.w * 0.12, y: me.top + me.h * 0.34 })
interface Lamp extends Point { kind: number; size: number; goes: number; swing: number }
const lampsOf = (s: Kit): Lamp[] => range(LAMPS).map((i) => ({
  x: (((i * 0.618) % 1) * 0.94 + 0.03) * s.width, y: 14 + luck(i + 3) * (s.wide ? s.height * 0.5 : s.height * 0.62),
  kind: i % 3, size: 0.55 + luck(i + 8) * 0.55, swing: luck(i + 5) * TURN,
  // Slowly at first, then all of them
  goes: 0.22 + Math.sqrt(i / LAMPS) * 0.44,
}))
function lampOn(b: Brush, spot: Point, kind: number, size: number, turn: number, lit = true, glow = 1) {
  if (lit) for (const [far, alpha] of [[34, 0.1], [19, 0.2]] as const) b.glow(spot.x, spot.y, far * size * glow, GLOWS[kind]!, alpha)
  b.thing('lampKinds', { ...spot, size, turn, frame: kind * 2 + (lit ? 0 : 1) })
}

const FOLDS = 26
// The bag from inside. Open is how far its mouth still is
function bag(b: Brush, s: Kit, { x, y }: Point, open: number, t: number, alpha = 1) {
  const reach = Math.hypot(s.width, s.height)
  const rim = (i: number, more = 0) => {
    const angle = (i / FOLDS) * TURN + 0.06
    const far = Math.max(0, open * reach * 0.56 * (1 + Math.cos(i * Math.PI) * 0.035 + Math.sin(i * 1.7 + t * 9) * 0.015) + more)
    return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far * (s.wide ? 0.62 : 1) }
  }
  // A fold hangs, it is no ray
  const along = (i: number, k: number) => {
    const angle = (i / FOLDS) * TURN + 0.06 + Math.sin(k * Math.PI) * (i < FOLDS / 2 ? -0.1 : 0.1) * (1 - open)
    const edge = { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach }
    return between(rim(i), edge, k)
  }
  const PARTS = [0, 0.16, 0.34, 0.6, 1]
  const line = (i: number) => PARTS.map((k) => along(i, k))
  const shut = open < 0.02
  if (shut) b.wash(CLOTH[0], alpha)
  range(FOLDS).forEach((i) => {
    // Shut, every other fold is there already
    if (shut && i % 2 === 0) return
    b.poly([...line(i), ...line(i + 1).reverse()], CLOTH[i % 2]!, alpha)
    // Light only catches the top of a fold
    if (i % 2) b.poly([...line(i + 0.34).slice(0, 4), ...line(i + 0.5).slice(0, 4).reverse()], CLOTH[3], alpha * 0.55)
    if (i % 2) b.poly([...line(i - 0.08), ...line(i).reverse()], CLOTH[2], alpha)
  })
  if (shut) return
  const cord = curve([...range(FOLDS).map((i) => rim(i, 3)), rim(0, 3)], 4)
  b.stroke(cord, CORD[2], 6, 6, alpha)
  b.stroke(cord, CORD[0], 4, 4, alpha)
  cord.forEach((at, i) => i % 3 === 0 && b.rect(at.x, at.y - 1, 2, 2, CORD[1], alpha))
}
const knotOf = (s: Kit): Point => ({ x: s.width / 2, y: s.wide ? s.height * 0.4 : s.height * 0.44 })

const closingTime = scene({
  rise: 900, strike: 150, lead: 250, move: 'float', dark: 0.74, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    s.paint(0, 0.25, (b, k) => b.wash('#120d2c', 0.6 * k), 'floor', true)
    const hood = hoodOf(s)
    const lamps = lampsOf(s)
    lamps.forEach(({ x, y, kind, size, goes, swing }) => s.paint(0, goes + 0.24, (b, _, t) => {
      const k = ease.in(span(t, goes, goes + 0.24))
      const tugged = span(t, 0.1, goes) * 12
      const lit = ease.out(span(t, 0, 0.12))
      const away = Math.hypot(hood.x - x, hood.y - y)
      const angle = Math.atan2(y - hood.y, x - hood.x) + s.ahead * k * 1.5
      const far = away * (1 - k) - tugged
      const at = k > 0 ? { x: hood.x + Math.cos(angle) * Math.max(0, far), y: hood.y + Math.sin(angle) * Math.max(0, far) * (1 - k * 0.3) } : between({ x, y }, hood, tugged / Math.max(1, away))
      if (k > 0) range(4).forEach((i) => { const past = between(at, { x, y }, 0.05 * i * k); b.rect(past.x - 2, past.y - 2, 4 - i, 4 - i, GLOWS[kind]!, 0.6 - i * 0.13) })
      lampOn(b, at, kind, size * lit * (1 - k * 0.55), Math.sin(t * 4 + swing) * 0.05 + (hood.x > x ? -1 : 1) * tugged * 0.008 + k * s.ahead * 0.4)
    }, 'back'))
    // What the cloak has swallowed shows through its seams
    s.paint(0.3, 0.6, (b, k, t) => {
      for (const [far, alpha] of [[50, 0.14], [30, 0.2], [16, 0.3]] as const) b.glow(hood.x, hood.y, far * (0.3 + k), GLOWS[1], alpha * k)
      range(10).forEach((i) => { const angle = i * 0.63 + t * 5; const far = 34 * (1 - ((t * 1.7 + luck(i)) % 1)); b.stroke([{ x: hood.x + Math.cos(angle) * far, y: hood.y + Math.sin(angle) * far * 0.8 }, { x: hood.x + Math.cos(angle + 0.3) * (far + 7), y: hood.y + Math.sin(angle + 0.3) * (far + 7) * 0.8 }], GLOWS[i % 3]!, 2, 1, k) })
    })
  },
  onStrike: (s) => {
    const knot = knotOf(s)
    // From all sides at once
    s.paint(0, SHUTS + 0.2, (b, _, t) => {
      const open = 1 - ease.in(span(t, 0, SHUTS))
      const lifts = span(t, SHUTS + 0.05, SHUTS + 0.2)
      bag(b, s, knot, open, t, 1 - lifts)
      if (lifts > 0) return
      // Two small hands do it
      const pulls = ease.both(span(t, 0.06, SHUTS))
      for (const way of [-1, 1]) {
        const hand = { x: knot.x + way * mix(s.width * 0.1, s.width * (s.wide ? 0.2 : 0.34), pulls), y: knot.y + mix(66, 30, pulls) }
        const loop = { x: knot.x + way * open * s.width * 0.1, y: knot.y + open * s.height * 0.5 }
        for (const [thick, color] of [[4, CORD[2]], [2, CORD[0]]] as const) b.stroke([loop, between(loop, hand, 0.5, -6), hand, { x: hand.x - way * 4, y: hand.y + 24 }], color, thick)
        if (t < 0.05) continue
        b.stroke([{ x: hand.x + way * 26, y: hand.y + 3 }, { x: hand.x + way * 70, y: hand.y + 16 }, { x: hand.x + way * s.width * 0.5, y: hand.y + 60 }], CLOTH[2], 24, 44)
        b.stroke([{ x: hand.x + way * 26, y: hand.y + 3 }, { x: hand.x + way * 70, y: hand.y + 16 }, { x: hand.x + way * s.width * 0.5, y: hand.y + 60 }], '#2c2358', 20, 40)
        b.thing('cloakHand', { ...hand, flip: way < 0, size: 1.2 })
      }
    })
    s.shake(SHUTS, 'big')
    s.foes.forEach((foe, i) => {
      const at = 0.06 + i * 0.08
      const wide = foe.w * 0.5 + 5
      const waist = foe.y + 6
      const loop = (near: 1 | -1, more: number) => range(13).map((n) => { const angle = (n / 12) * Math.PI; return { x: foe.x + Math.cos(angle) * wide * more, y: waist + Math.sin(angle) * near * wide * 0.24 * more } })
      s.paint(at, 0.14, (b, k) => { b.stroke(loop(-1, mix(2.2, 1, ease.out(k))), CORD[2], 3) }, 'back', true)
      s.paint(at, 0.14, (b, k, t) => {
        const tight = mix(2.2, 1, ease.out(k)) + wobble(t, [0.14], 40, 9) * 0.04
        b.stroke(loop(1, tight), CORD[2], 4)
        b.stroke(loop(1, tight), CORD[0], 2)
        if (k >= 1) b.thing('stringBow', { x: foe.x - s.ahead * 4, y: waist + wide * 0.24 + 4, size: 1.1 })
      }, 'front', true)
    })
    // Inside, where it is quiet
    s.paint(SHUTS, 1, (b, _, t) => {
      bag(b, s, { x: knot.x, y: 20 }, 0, t)
      b.disc(knot.x, 20, 7, CORD[2], 1, 0.7)
      b.thing('stringBow', { x: knot.x, y: 26, size: 1.5 })
    }, 'floor', true)
    PANS.forEach((pan, i) => {
      const at = { x: s.width / 2 + pan * (s.width / 2 - 20), y: (s.wide ? 44 : s.height * 0.4) + (i % 2) * 20 }
      s.paint(SHUTS, 1, (b, _, t0) => {
        const t = t0 + SHUTS
        const lit = t < GOES_OUT[i]!
        const turn = Math.sin(t * 3 + i) * 0.03
        b.stroke([{ x: at.x + turn * -40, y: 0 }, { x: at.x, y: at.y - 14 }], '#4a3c86', 1)
        lampOn(b, at, i % 3, 0.95, turn, lit, 1.5)
        if (!lit) range(3).forEach((n) => { const k = span(t, GOES_OUT[i]! + n * 0.05, GOES_OUT[i]! + 0.4 + n * 0.05); if (k > 0 && k < 1) b.disc(at.x + Math.sin(k * 6 + n) * 4, at.y - 14 - k * 22, 3 * (1 - k) + 1, '#8f86c4', 0.8 * (1 - k)) })
      }, 'back', true)
    })
    s.paint(SHUTS, 1, (b, _, t) => b.wash('#05030f', 0.3 * span(t, 0.1, GOES_OUT[4]! - SHUTS)), 'back', true)
    // Somebody always leaves one on
    const home = { x: s.wide ? s.teamMid.x + s.ahead * (s.teamMid.w * 0.5 + 16) : s.width / 2, y: s.wide ? s.teamMid.feet - 16 : s.teamMid.top - 12 }
    s.paint(LAST, 0.12, (b, k) => { b.disc(home.x, home.y + 18, 40 * k, GLOWS[1], 0.24, 0.3); lampOn(b, home, 1, 1.24 * ease.back(k), 0, true, 1.7) }, 'back', true)
  },
  onHit: (s, foe, count) => {
    blast(s, 0, foe, { reach: 52, lasts: 0.3, colors: ['#5a45c0', '#9a7df0', '#fff0b8'], points: 7 + count })
    shock(s, 0, foe, { reach: 78, color: '#9a7df0', rings: 2 })
    s.shake(0, 'big')
  },
})

export const CLOSING_TIME: Record<string, UltimateScene> = { closingTime }
