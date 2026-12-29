import type { Point } from '../../elements'
import { rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, mix, range, span, type Kit } from '../kit'
import { lightning, shock } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { stepped, wobble } from './arrival-pieces'
import { THROW_IT_AGAIN } from './arrivals-star'
import { amid, blast, inside } from './land-kit'
import { curve, tone } from './shore-pieces'

// Wrong Number: everybody is called, and nobody wanted to be
const SPARK = ['#ffe45a', '#fffbe0', '#4f9be8'] as const
const [PICKS, HANGS] = [0.05, 1.38]
const callerOf = (s: Kit) => (s.wide ? 0.88 : 0.74)
const PANS = [-0.8, 0.7, -0.4, 0.9, 0]
// Wound up, then back with a click for every hole
const DIALLED = [{ from: 0, clicks: 7 }, { from: 0.24, clicks: 5 }]
function dialAt(t: number) {
  const { from, clicks } = DIALLED.filter((one) => t >= one.from).at(-1)!
  const full = 0.09 + clicks * 0.07
  const k = span(t, from + 0.06, from + 0.23)
  return t < from + 0.06 ? full * ease.out(span(t, from, from + 0.06)) : full * (1 - Math.floor(k * clicks) / clicks)
}
const phoneOf = (s: Kit, foe: Body) => ({ x: inside(s, foe.x - s.ahead * foe.w * 0.44, 20), feet: foe.feet + (s.wide ? 5 : 9) })
const earOf = (s: Kit, foe: Body): Point => ({ x: foe.x - s.ahead * foe.w * 0.46, y: foe.top + foe.h * 0.24 })
const poleOf = ({ me, ahead }: Kit): Point => ({ x: me.x - ahead * me.w * 0.1, y: me.top + 4 })
const wireTo = (s: Kit, foe: Body, t: number) => {
  const [a, z] = [poleOf(s), { x: phoneOf(s, foe).x, y: phoneOf(s, foe).feet - 26 }]
  return range(17).map((i) => { const at = between(a, z, i / 16); return { x: at.x, y: at.y + Math.sin((i / 16) * Math.PI) * (s.wide ? 20 : 9) + Math.sin(i * 1.7 + t * 34) * 1.2 } })
}
function wires(b: Brush, s: Kit, out: number, t: number, runs: number) {
  s.foes.forEach((foe, n) => {
    const line = wireTo(s, foe, t).slice(0, Math.max(2, Math.ceil(out * 17)))
    b.stroke(line, '#1b1433', 3)
    b.stroke(line, '#c98a3c', 1)
    const spark = line[Math.floor(((runs * 1.6 + n * 0.31 + 8) % 1) * line.length)]!
    b.rect(spark.x - 2, spark.y - 2, 5, 5, SPARK[0])
    b.rect(spark.x - 1, spark.y - 1, 3, 3, SPARK[1])
  })
}
// Only while it is ringing
function rings(b: Brush, { x, y }: Point, t: number, size: number) {
  const beat = Math.floor(t * 18) % 2
  for (const way of [-1, 1]) range(2).forEach((i) => {
    const far = (20 + i * 6 + beat * 2) * size
    b.stroke([-0.5, 0, 0.5].map((lean) => ({ x: x + way * Math.cos(lean) * far, y: y + Math.sin(lean) * far })), SPARK[1], 2)
  })
}

const wrongNumber = scene({
  rise: 750, strike: 150, move: 'stand', dark: 0.58, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const [spot, size] = [dialSpot(s), callerOf(s)]
    s.paint(0, 0.12, (b, k, t) => dial(b, { ...spot, y: spot.y + (1 - ease.back(k)) * 150 }, spot.size, dialAt(t)), 'back', 'phase')
    s.paint(0.3, 0.2, (b, k, t) => wires(b, s, ease.out(k), t, t), 'front', 'phase')
    s.foes.forEach((foe, i) => {
      const { x, feet } = phoneOf(s, foe)
      const at = 0.34 + i * 0.05
      s.paint(at, 0.12, (b, k, t) => {
        const calls = t + at > 0.5
        b.thing('telephone', { x, y: feet - (1 - ease.in(k)) * 90, foot: true, size, frame: calls ? 1 + (Math.floor(t * 22) % 2) : 0, tall: 1 - Math.sin(k * Math.PI) * 0.2 })
        if (calls) rings(b, { x, y: feet - 40 }, t, size)
      }, 'front', 'phase')
    })
  },
  onStrike: (s) => {
    const [spot, size] = [dialSpot(s), callerOf(s)]
    s.paint(0, 0.34, (b, k) => dial(b, { ...spot, y: spot.y + ease.in(k) * 180 }, spot.size, k * 0.4), 'back')
    // From there on it all leads back to one
    s.paint(0, 1, (b, _, t) => wires(b, s, 1, t, t < 0.5 ? t * 2 : -t), 'front', true)
    s.foes.forEach((foe) => {
      const { x, feet } = phoneOf(s, foe)
      const ear = earOf(s, foe)
      s.paint(0, 1, (b, _, t) => {
        const up = t < HANGS ? ease.back(span(t, PICKS, PICKS + 0.1)) : 1 - ease.in(span(t, HANGS, HANGS + 0.06))
        const base = { x, y: feet - 28 }
        b.thing('telephone', { x, y: feet, foot: true, size, frame: up > 0.04 ? 3 : 0 })
        if (up <= 0.04) return
        const hand = between(base, { x: ear.x, y: ear.y + Math.sin(t * 40) * 2 * Math.exp(-t * 3) }, up, 8)
        // A cord with a will of its own
        b.stroke(range(27).map((i) => { const at = between({ x: x - s.ahead * 14, y: feet - 16 }, { x: hand.x, y: hand.y + 14 }, i / 26); return { x: at.x + Math.sin(i * 1.6) * 4 - s.ahead * Math.sin((i / 26) * Math.PI) * 10, y: at.y + Math.cos(i * 1.6) * 2 } }), '#12302e', 2)
        b.thing('receiver', { ...hand, size, turn: up * 0.25 * s.ahead, flip: s.ahead < 0 })
      }, 'front', true)
    })
    // It does not stop with three
    PANS.slice(0, s.wide ? 5 : 2).forEach((pan, i) => {
      const at = 0.45 + i * 0.13
      const x = s.width / 2 + pan * (s.width / 2 - 24)
      const feet = Math.min(s.teamMid.feet, s.foeMid.feet) - (s.wide ? 27 : -34) - (i % 2) * 6
      s.paint(at, 0.12, (b, k, t) => {
        const quiet = t + at > HANGS
        b.thing('telephone', { x, y: feet - Math.abs(Math.sin(t * 16)) * (quiet ? 0 : 7), foot: true, size: ease.back(k) * size, frame: quiet ? 0 : 1 + (Math.floor(t * 22) % 2) })
        if (!quiet) rings(b, { x, y: feet - 38 }, t, size)
      }, 'back', true)
    })
  },
  onHit: (s, foe) => {
    const ear = earOf(s, foe)
    lightning(s, 0, 0.3, ear, { x: foe.x + s.ahead * foe.w * 0.42, y: foe.feet - 8 }, { colors: SPARK, thick: 6, bend: 13 })
    lightning(s, 0.05, 0.3, ear, { x: foe.x + s.ahead * foe.w * 0.5, y: foe.top }, { colors: SPARK, thick: 4, bend: 11 })
    lightning(s, 0.08, 0.26, ear, { x: foe.x, y: foe.feet }, { colors: SPARK, thick: 4, bend: 12 })
    s.burst(0, foe, rose('bolt', 6, { count: 18, radius: 40, size: 2 }), SPARK)
    s.shake(0)
  },
})
const dialSpot = (s: Kit) => ({ x: s.wide ? s.width / 2 : amid(s).x, y: s.wide ? s.teamMid.feet - 62 : amid(s).feet - 34, size: s.wide ? 1.3 : 1.2 })
function dial(b: Brush, spot: Point, size: number, turn: number) {
  b.thing('dialPlate', { ...spot, size })
  b.thing('bigDial', { ...spot, size, turn })
  // Where the finger has to stop
  const hook = [[46, 31], [38, 27], [30, 17]].map(([x, y]) => ({ x: spot.x + x! * size, y: spot.y + y! * size }))
  b.stroke(hook, '#2a1c14', 9 * size, 7 * size)
  b.stroke(hook, '#c9983e', 6 * size, 4 * size)
  b.stroke(hook.map(({ x, y }) => ({ x: x - 1, y: y - 2 })), '#ffe6a0', 1)
}

// There You Are: however far away that was
const SLIDES = [0, 0.15, 0.3]
const [FIRES, FOLDS] = [0.3, 0.6]
const GOLD = ['#e8b04a', '#fff0b8', '#8a5a2c'] as const
const SEEN = ['#7fd0ff', '#ffffff', '#1f6fb8'] as const
const neckOf = ({ me, ahead }: Kit): Point => ({ x: me.x + ahead * me.w * 0.2, y: me.top + me.h * 0.2 })
const before = (s: Kit, foe: Body): Point => ({ x: foe.x - s.ahead * (s.wide ? foe.w * 0.5 + 42 : 0), y: s.wide ? foe.y - 14 : s.ahead > 0 ? foe.feet + 34 : foe.top - 24 })
// Brass, one length out of the other
function tube(b: Brush, a: Point, z: Point) {
  const long = Math.hypot(z.x - a.x, z.y - a.y)
  if (long < 4) return
  const [cos, sin] = [(z.x - a.x) / long, (z.y - a.y) / long]
  const at = (far: number, off: number) => ({ x: a.x + cos * far * long - sin * off, y: a.y + sin * far * long + cos * off })
  const bar = (from: number, to: number, top: number, low: number, color: string) => b.poly([at(from, top), at(to, top), at(to, low), at(from, low)], color)
  ;[[0, 0.36, 8], [0.32, 0.7, 13], [0.66, 1, 19]].forEach(([from, to, half]) => {
    bar(from!, to!, -half! - 1, half! + 1, '#2a1c14')
    bar(from!, to!, -half!, half!, GOLD[0])
    bar(from!, to!, -half! * 0.7, -half! * 0.34, GOLD[1])
    bar(from!, to!, half! * 0.4, half!, '#b57a34')
    bar(from!, to!, half! * 0.76, half!, GOLD[2])
    for (const ring of [from! + 0.015, to! - 0.025]) {
      bar(ring - 5 / long, ring + 5 / long, -half! - 4, half! + 4, '#2a1c14')
      bar(ring - 4 / long, ring + 4 / long, -half! - 3, half! + 3, '#f4cf7a')
      bar(ring - 4 / long, ring + 4 / long, half! * 0.3, half! + 3, '#a8703a')
    }
  })
}
// Four corners and a cross
function reticle(b: Brush, { x, y, w, h }: Body, k: number, t: number) {
  const [wide, tall] = [(w * 0.56 + 3) * mix(2.1, 1, k), (h * 0.54 + 3) * mix(2.1, 1, k)]
  for (const [color, thick] of [['#0f2a4a', 4], [SEEN[k < 1 ? 1 : 0], 2]] as const) {
    for (const h2 of [-1, 1]) for (const v of [-1, 1]) b.stroke([{ x: x + h2 * wide, y: y + v * (tall - 12) }, { x: x + h2 * wide, y: y + v * tall }, { x: x + h2 * (wide - 12), y: y + v * tall }], color, thick, thick, Math.min(1, k * 3))
    if (Math.floor(t * 8) % 2 || k < 1) for (const way of [-1, 1]) b.stroke([{ x: x + way * (wide + 6), y }, { x: x + way * (wide - 7), y }], color, thick, thick, Math.min(1, k * 3))
  }
}

const thereYouAre = scene({
  rise: 900, strike: 150, lead: 150, move: 'still', dark: 0.56, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const others = s.foes.filter(({ id }) => id !== s.target.id)
    // Not that one. Not that one either
    const looks = [...(others.length ? [others.at(-1)!, others[0]!] : [s.target]), s.target].map((foe) => before(s, foe))
    s.paint(0, 0.9, (b, _, t) => {
      const out = stepped(t, SLIDES, 0.09) / SLIDES.length
      const seeks = Math.min(1.999, span(t, 0.42, 0.56) + span(t, 0.62, 0.8))
      const n = Math.floor(seeks)
      const goal = between(looks[Math.min(n, looks.length - 1)]!, looks[Math.min(n + 1, looks.length - 1)]!, ease.both(seeks - n), 12)
      const at = between(neckOf(s), goal, out)
      tube(b, neckOf(s), at)
      const blinks = t > 0.36 && t < 0.42
      b.thing('bigLens', { ...at, size: mix(0.6, s.wide ? 1.46 : 1.24, out), frame: t < 0.36 || blinks ? 0 : seeks > 1.98 ? 2 : 1 })
    }, 'front', 'phase')
    SLIDES.forEach((at) => s.shake(at + 0.06))
  },
  onStrike: (s) => {
    const goal = before(s, s.target)
    s.foes.forEach((foe, i) => s.paint(i * 0.07, 0.08, (b, k, t) => reticle(b, foe, ease.out(k), t), 'front', true))
    const lens = s.wide ? 1.46 : 1.24
    s.paint(0, 1, (b, _, t) => {
      const kick = Math.exp(-Math.max(0, t - FIRES) * 9) * (t > FIRES ? 1 : 0)
      const back = 1 - stepped(t, [FOLDS, FOLDS + 0.1, FOLDS + 0.2], 0.08) / 3
      const at = between(neckOf(s), { x: goal.x - s.ahead * 16 * kick, y: goal.y }, back)
      tube(b, neckOf(s), at)
      if (t < FIRES) b.glow(at.x, at.y, 30 + t * 130, SEEN[0], 0.3)
      b.thing('bigLens', { ...at, size: Math.max(0.5, lens * back) * (1 + kick * 0.12), frame: t < 0.1 ? 2 : t < 0.2 ? 1 : t < FIRES ? 0 : t < FIRES + 0.16 ? 2 : 3 })
    }, 'front', true)
    // One look, straight through
    const way = { x: s.target.x - goal.x, y: s.target.y - goal.y }
    const end = { x: goal.x + way.x * 6, y: goal.y + way.y * (s.wide ? 2.4 : 6) }
    s.paint(FIRES, 0.36, (b, k) => {
      const thin = 1 - ease.in(k)
      for (const [wide, color, alpha] of [[34, SEEN[2], 0.6], [23, SEEN[0], 0.9], [11, SEEN[1], 1]] as const) b.ray(goal, end, wide * 0.55 * thin, wide * thin, color, alpha)
    }, 'back')
    s.flash(FIRES, SEEN[1], 0.5)
  },
  onHit: (s, foe) => {
    blast(s, 0, foe, { reach: 84, lasts: 0.42, colors: SEEN, points: 11 })
    tone(s, 0.02, foe, { rings: 3, reach: 100, color: SEEN[1], thick: 4 })
    shock(s, 0, foe, { reach: 120, color: SEEN[0], rings: 3 })
    s.burst(0.06, foe, twinkle('star', { count: 10, radius: 46, size: 2 }), [GOLD[1], SEEN[1], SEEN[0]])
    s.shake(0, 'big')
  },
})

// The Whole Song: written down as it is played, and it is played on you
const REEDY = ['#7fe0a0', '#d6ffe0', '#1f8f6a'] as const
// Steps above the lowest note
const TUNE = [0, 3, 4, 7, 5, 4, 7, 8, 10]
const PICKUP = [0.32, 0.39, 0.46, 0.53]
const GAP = 9
function staffOf(s: Kit) {
  const y = s.wide ? Math.max(s.teamMid.top, s.foeMid.top) + 14 : amid(s).y - 4
  const [from, to] = [s.width * 0.1, s.width * 0.93]
  const line = (x: number, n: number, t: number) => y + (n - 2) * GAP + Math.sin(x * 0.021 + t * 1.9) * 7 + Math.sin(x * 0.05 - t * 2.6 + n * 0.12) * 2.5
  const spot = (i: number, t: number): Point => { const x = mix(from, to, (i + 0.6) / 9); return { x, y: line(x, 4, t) + GAP / 2 - (TUNE[i]! * GAP) / 2 + 3 } }
  return { line, spot }
}
const clock = { rise: 0.6, strike: 0.15 }
const BLOWS = [0, 0.1, 0.2, 0.34, 0.44, 0.54, 0.68, 0.78, 0.96].map((at) => at + clock.rise + clock.strike)

const theWholeSong = scene({
  rise: 600, strike: 150, move: 'blink', dark: 0.5, shots: { strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const { line } = staffOf(s)
    // Five gusts that stay where they are
    s.paint(0.08, 0.6, (b, k, t0) => {
      const t = t0 + 0.08
      range(5).forEach((n) => {
        const far = Math.min(1, ease.out(span(k, n * 0.06, 0.7 + n * 0.06)))
        const count = Math.max(2, Math.ceil((s.width / 8) * far) + 1)
        const path = range(count).map((i) => { const x = s.ahead > 0 ? i * 8 : s.width - i * 8; return { x, y: line(x, n, t) } })
        b.stroke(path, REEDY[2], 3, 3, 0.8)
        b.stroke(path, n % 2 ? REEDY[1] : REEDY[0], 1)
      })
      // The wind signs in front
      const x = 17
      const heart = line(x, 3, t)
      if (k > 0.3) for (const [thick, color] of [[5, REEDY[2]], [2, REEDY[1]]] as const) b.stroke(curve([[3, 1], [-1, 4], [-5, 0], [0, -6], [7, 0], [3, 9], [-7, 7], [-9, -4], [2, -20], [5, -30], [0, -34], [-2, -26], [1, 0], [3, 20], [-3, 23]].map(([dx, dy]) => ({ x: x + dx!, y: heart + dy! })), 4), color, thick)
    }, 'back', true)
    PICKUP.forEach((at, i) => s.paint(at, 0.42, (b, k) => {
      const from = { x: s.me.x + s.ahead * s.me.w * 0.3, y: s.me.top + 6 }
      const spot = between(from, { x: from.x + s.ahead * (50 + i * 30), y: line(from.x, 2, k) }, ease.out(k), 14)
      b.thing('windNote', { ...spot, size: 0.7, frame: i % 2, turn: Math.sin(k * 6) * 0.06, alpha: 1 - span(k, 0.7, 1) })
    }))
  },
  onHit: (s, foe, count) => {
    const { spot } = staffOf(s)
    const [i, began] = [(count - 1) % 9, BLOWS[Math.min(8, count - 1)]!]
    const ends = count >= 9
    const way = i % 2 ? -1 : 1
    // A cut, and it is a note
    s.paint(0, 0.2, (b, k) => {
      const at = (share: number, off: number) => ({ x: foe.x + way * mix(-1, 1, share) * foe.w * 0.8, y: foe.y + mix(26, -26, share) * (i % 3 ? 1 : -1) + Math.sin(share * Math.PI) * off })
      const [low, high] = [ease.in(k), Math.min(1, k * 2.4)]
      const edge = (off: number) => range(9).map((n) => at(mix(low, high, n / 8), off))
      b.poly([...edge(-15), ...edge(3).reverse()], REEDY[0])
      b.poly([...edge(-11), ...edge(-2).reverse()], '#ffffff')
    })
    s.thing('windNote', 0, 1, (_, t) => {
      const goes = ease.out(Math.min(1, t / 0.09))
      const rests = spot(i, began + t)
      const at = between(foe, rests, goes, 10)
      const hums = t > 0.09 ? wobble(t, [0.09], 40, 8) * 0.05 : 0
      return { x: at.x, y: at.y - 14 + (ends ? Math.sin(t * 13) * 2 : 0), size: 1.1 * Math.min(1, 0.4 + goes), frame: ends ? 2 : i % 3 === 1 ? 1 : 0, turn: hums + (ends ? Math.sin(t * 9) * 0.03 : 0) }
    }, 'front', true)
    s.shake(0, ends ? 'big' : 'small')
    if (!ends) return
    // All of it once more, very quickly
    range(9).forEach((n) => s.paint(0.1 + n * 0.028, 0.24, (b, k) => { const at = spot(n, began + 0.1); b.hoop(at.x, at.y, 5 + ease.out(k) * 13, REEDY[1], 2, 1 - k) }))
    s.burst(0, foe, rose('leaf', 6, { count: 26, radius: 56, size: 2 }), REEDY)
    shock(s, 0, foe, { reach: 90, color: REEDY[0], rings: 2 })
  },
})

export const ORRERY_ARRIVALS: Record<string, UltimateScene> = { wrongNumber, thereYouAre, theWholeSong, ...THROW_IT_AGAIN }
