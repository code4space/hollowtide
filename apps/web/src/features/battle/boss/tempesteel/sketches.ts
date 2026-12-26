import type { Point } from '../../fx/elements'
import { between, ease, luck, mix, range, span, type Kit } from '../../fx/show/kit'
import { cracks, shock, smoke } from '../../fx/show/pieces'
import type { Sketch } from '../../fx/show/sketches/shared'

const TURN = Math.PI * 2
const SLEET = ['#cfeeff', '#ffffff', '#6fb2e6'] as const
const DEEP = '#3a6fae'
const STONE = ['#8a8cae', '#5d6088', '#3a3f66'] as const
const SPARK = ['#ffd84a', '#fff6b8', '#ff9d2e'] as const

// Little ones that run along the ground and look for a way out
function crawl(s: Kit, from: number, at: Point & { feet: number }, arms = 6) {
  range(arms).forEach((i) => s.paint(from + luck(i) * 0.05, 0.3, (b, k, t) => {
    const angle = (i / arms) * TURN + luck(i + 2)
    const beat = Math.floor(t * 20) + i * 7
    const spot = (share: number, off: number): Point => ({ x: at.x + Math.cos(angle) * share * 58 * ease.out(k), y: at.feet + Math.sin(angle) * share * 17 * ease.out(k) + off })
    b.stroke([spot(0.2, 0), spot(0.45, (luck(beat) - 0.5) * 9), spot(0.7, (luck(beat + 1) - 0.5) * 9), spot(1, 0)], i % 2 ? SPARK[1] : SPARK[0], 2, 1, 1 - span(k, 0.6, 1))
  }))
}

export const TEMPEST_SKETCHES: Record<string, Sketch> = {
  // The tail itself is a picture, this is only what it does to the ground
  tailSnap: (s) => {
    const low = { x: s.target.x, y: s.target.feet - 10 }
    s.paint(0.12, 0.14, (b, k) => b.stroke([{ x: s.target.x - 74 + 40 * k, y: s.target.top - 26 }, { x: s.target.x + 6, y: s.target.y }, { x: s.target.x + 52 * k, y: s.target.feet }], '#ffffff', 1, 5, 1 - k * 0.6))
    shock(s, 0.16, s.target, { reach: 62, rings: 2, color: SPARK[1] })
    crawl(s, 0.17, s.target)
    smoke(s, 0.16, low, { count: 6, reach: 34, size: 8, colors: STONE, lasts: 0.4, rise: 8 })
  },
  // Comes a long way, and all of it sideways
  coldCurrent: (s) => {
    const mouth = { x: s.me.x + s.ahead * (s.wide ? 60 : 44), y: s.me.y + 14 }
    s.foes.forEach((foe, n) => {
      range(16).forEach((i) => s.paint(n * 0.03 + i * 0.014, 0.24, (b, k) => {
        const from = { x: mouth.x, y: mouth.y + (luck(i) - 0.5) * 16 }
        const to = { x: foe.x + (luck(i + n) - 0.5) * 56, y: foe.y + (luck(i + 9) - 0.5) * 62 }
        const [a, z] = [between(from, to, Math.max(0, k - 0.12)), between(from, to, k)]
        b.stroke([a, z], SLEET[i % 3]!, i % 4 ? 2 : 4, i % 4 ? 1 : 2)
      }))
      // Settles on them like a bad idea
      range(9).forEach((i) => s.paint(0.24 + n * 0.03 + luck(i) * 0.1, 0.4, (b, k) => {
        const [x, y] = [foe.x + (luck(i + 3) - 0.5) * foe.w * 1.1, foe.y + (luck(i + 5) - 0.5) * foe.h]
        const big = 5 * Math.sin(Math.min(1, k * 1.3) * Math.PI)
        if (big < 1) return
        b.stroke([{ x: x - big, y }, { x: x + big, y }], SLEET[1], 1)
        b.stroke([{ x, y: y - big }, { x, y: y + big }], SLEET[0], 1)
      }))
    })
    range(5).forEach((i) => s.paint(i * 0.03, 0.34, (b, k) => b.disc(mix(mouth.x, s.foeMid.x, ease.out(k)), mix(mouth.y, s.foeMid.y, k) + (i - 2) * 12, mix(7, 26, k), i % 2 ? SLEET[2] : DEEP, 0.4 * (1 - k)), 'back'))
  },
  // The bolt comes from its cloud, the ground gets the rest
  lightning: (s) => {
    s.paint(0, 0.26, (b, k) => { b.disc(s.target.x, s.target.feet - 4, mix(14, 44, ease.out(k)), SPARK[1], 0.75 * (1 - k), 0.34); b.disc(s.target.x, s.target.y, mix(34, 12, k), '#ffffff', 0.5 * (1 - k)) })
    cracks(s, 0.02, s.target, { reach: 48, arms: 7, color: '#1a1536', glow: SPARK[0], stays: false })
    shock(s, 0.04, s.target, { reach: 76, rings: 2, color: SPARK[1] })
    crawl(s, 0.06, s.target, 8)
    range(10).forEach((i) => s.paint(0.05 + luck(i) * 0.05, 0.42, (b, k) => {
      const angle = -Math.PI * luck(i + 4)
      const far = (20 + luck(i) * 44) * ease.out(k)
      b.rect(s.target.x + Math.cos(angle) * far, s.target.feet - 8 + Math.sin(angle) * far + 40 * k * k, 2, 2, SPARK[i % 3]!, 1 - span(k, 0.7, 1))
    }))
  },
}
