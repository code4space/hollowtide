import type { Blow, Body } from '../cast'
import { between, ease, mix, range, span, type Kit } from '../kit'

// A short picture for a skill, half a second at most. It says what the skill does
export type Sketch = (s: Kit) => void

export const NIGHT = ['#3a2f6b', '#c3a8ff', '#1b1542'] as const
export const GOLD = ['#ffd35c', '#fff6cf', '#c98a1a'] as const
export const TURN = Math.PI * 2
export const fade = (k: number, from = 0.78) => 1 - span(k, from, 1)
// Springs up to its full size
export const pop = (k: number, by = 0.35) => Math.max(0.02, ease.back(span(k, 0, by)))
export const over = (body: Body, by = 0) => ({ x: body.x, y: body.top - by })

// No blow is drawn later than this
const LAST = 0.86
// What starts late is shorter, so that all of it is gone in time
export const until = (from: number, lasts: number) => Math.max(0.05, Math.min(lasts, 1.06 - from))
// Every foe, and when the number over it appears
export const struck = (s: Kit, first: number): Blow[] => s.foes.map((body, i) => ({ body, at: Math.min(LAST, s.blows.find((blow) => blow.body.id === body.id)?.at ?? first + i * 0.05) }))
// Blow after blow, wherever each of them lands. Late ones close up, so none is missing
export function volley(s: Kit, count: number, first: number, step: number, among = s.foes): Blow[] {
  const blows = s.blows.length ? s.blows.slice(0, count) : range(count).map((i) => ({ body: among[(i * 2) % among.length]!, at: first + i * step }))
  return blows.map(({ body, at }, i) => ({ body, at: Math.min(at, LAST - (blows.length - 1 - i) * step) }))
}

// Something travels from one body to another
export function carry(s: Kit, from: Body, to: Body, draw: (at: { x: number; y: number }, k: number, b: Parameters<Parameters<Kit['paint']>[2]>[0]) => void, { start = 0, lasts = 0.26, arc = 26 } = {}) {
  s.paint(start, lasts, (b, k) => draw(between(from, to, ease.both(k), arc), k, b))
}
// A wall of light that closes round somebody
export function shell(s: Kit, at: Body, color: string, light: string, start = 0) {
  s.paint(start, 0.46, (b, k) => {
    const wide = (at.w / 2 + 12) * ease.back(span(k, 0, 0.5))
    if (wide > 1) b.hoop(at.x, at.y, wide, color, 4, 1 - span(k, 0.6, 1), at.h / at.w)
    if (wide > 5) b.hoop(at.x, at.y, wide - 3, light, 1, 1 - span(k, 0.6, 1), at.h / at.w)
  })
}
// Look at me: a shout over its head, and the ground lights up under it
export function dare(s: Kit, color: string) {
  s.paint(0, 0.5, (b, k) => b.hoop(s.me.x, s.me.feet, mix(12, 62, ease.out(k)), color, 5, 1 - span(k, 0.6, 1), 0.26), 'back')
  s.paint(0.04, 0.5, (b, k) => {
    const big = 17 * ease.back(span(k, 0, 0.35))
    if (big < 3) return
    const { x, y } = { x: s.me.x + s.ahead * 14, y: Math.max(20, s.me.top - 12) }
    const alpha = 1 - span(k, 0.85, 1)
    b.poly(range(16).map((i) => {
      const [angle, far] = [(i / 16) * Math.PI * 2, i % 2 ? big * 0.66 : big]
      return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far }
    }), color, alpha)
    b.rect(x - 2, y - big * 0.5, 4, big * 0.6, '#ffffff', alpha)
    b.rect(x - 2, y + big * 0.26, 4, 4, '#ffffff', alpha)
  })
}
// One effect is pulled out and swallowed
export function swallow(s: Kit, colors: readonly string[]) {
  const from = s.target.id === s.me.id ? s.foes[0]! : s.target
  range(5).forEach((i) => carry(s, from, s.me, ({ x, y }, k, b) => b.disc(x + Math.sin(k * 9 + i) * 6 * (1 - k), y, 9 - i * 1.3, colors[i % colors.length]!), { start: i * 0.03, lasts: 0.3, arc: 34 - i * 4 }))
  s.paint(0.32, 0.16, (b, k) => b.hoop(s.me.x, s.me.y, mix(26, 6, k), colors[1]!, 3))
}
// The coat of one is torn off and goes to the other
export function steal(s: Kit) {
  s.paint(0, 0.18, (b, k) => b.hoop(s.target.x, s.target.y, mix(40, 26, k), '#a5dcff', 3))
  range(8).forEach((i) => carry(s, s.target, s.me, ({ x, y }, _k, b) => b.rect(x + Math.cos(i) * 10, y + Math.sin(i * 2) * 12, 5, 5, i % 2 ? '#a5dcff' : '#ffffff'), { start: 0.1 + i * 0.012, lasts: 0.24, arc: 18 }))
}
// Two rows of teeth close on it
export function bite(s: Kit, at: number, [tooth, edge]: readonly [string, string], { teeth = 5, wide = 74, long = 26 } = {}) {
  s.paint(at, 0.4, (b, k) => {
    const gap = mix(46, 0, ease.in(span(k, 0, 0.35))) + 26 * ease.out(span(k, 0.62, 1))
    const alpha = span(k, 0, 0.12) * (1 - span(k, 0.7, 1))
    const step = wide / teeth
    for (const way of [-1, 1] as const)
      for (let i = 0; i < teeth; i++) {
        const x = s.target.x - wide / 2 + step * (i + 0.5) + (way === 1 ? step / 2 : 0)
        const root = s.target.y + way * (gap + long * 0.62)
        const tall = long * (i === 0 || i === teeth - 1 ? 0.72 : 1)
        b.poly([{ x: x - step / 2 - 2, y: root + way * 3 }, { x: x + step / 2 + 2, y: root + way * 3 }, { x, y: root - way * (tall + 4) }], edge, alpha)
        b.poly([{ x: x - step / 2 + 1, y: root }, { x: x + step / 2 - 1, y: root }, { x, y: root - way * tall }], tooth, alpha)
      }
  })
}
export const tilted = (s: Kit, turn: number, reach: number) => [{ x: s.target.x - Math.cos(turn) * reach, y: s.target.y - Math.sin(turn) * reach }, { x: s.target.x + Math.cos(turn) * reach, y: s.target.y + Math.sin(turn) * reach }] as const
export function cut(s: Kit, at: number, turn: number, color = '#ffffff', reach = 46, thick = 5) {
  const [a, z] = tilted(s, turn * s.ahead, reach)
  s.paint(at, 0.16, (b, k) => b.stroke([between(a, z, span(k, 0.35, 1)), between(a, z, span(k, 0, 0.4))], color, 1, thick))
}
