import { F } from '../../../../../life/frames'
import { dome, drift, geyser, rainfall, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { cracks, sea, shock, splash } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { SHORE_COLD } from './shore-2'
import { SHORE_SKY } from './shore-3'
import { SHORE_POST } from './shore-4'
import { between2, breaker, curve, FROST, shards, spikes, tone, WATER } from './shore-pieces'

const RAINBOW = ['#ff7a8a', '#ffb45c', '#ffe27a', '#8fe08a', '#6cc7f2', '#a98ae8']
const WRECK = ['#7b5a42', '#4b332c', '#a8815e'] as const
const FOOTPRINT = [[-3, 13], [-15, -3], [-13, -8], [-6, -4], [-2, -13], [2, -13], [6, -4], [13, -8], [15, -3], [3, 13]] as const
const DEEP = ['#2f8f9a', '#bff5e4', '#174f63'] as const

// Seven glasses in front of everybody, the last ones before the foes
function glasses(s: Kit) {
  const count = s.cast.wide ? 7 : 5
  return range(count).map((i) => {
    const share = i / (count - 1)
    if (!s.cast.wide) return { x: mix(s.width * 0.14, s.width * 0.86, share), y: between2(s).feet - 14 + (i % 2) * 5 }
    return { x: mix(s.me.x + s.ahead * 46, s.foeMid.x + s.ahead * s.foeMid.w * 0.34, share), y: mix(s.teamMid.feet + 14, s.foeMid.feet + 22, share) }
  })
}
const breaksAt = (i: number) => 0.2 + i * 0.045

// Beside the target, on the side that has room
function anchorAt(s: Kit, { x, feet }: { x: number; feet: number }) {
  if (!s.cast.wide) return { x: x + (x < s.width / 2 ? 20 : -20), y: feet + 20, wide: 0.72, tall: 0.72 }
  const ahead = x + s.ahead * 26
  return { x: ahead > 24 && ahead < s.width - 24 ? ahead : x - s.ahead * 30, y: feet + 8, wide: 1, tall: 1 }
}
// On a narrow stage the ship takes the longer way
const bound = (s: Kit) => (s.cast.wide ? s.ahead : s.target.x < s.width / 2 ? -1 : 1)

// Upper half of a ring, painted from one side to the other
function arch(b: Brush, x: number, y: number, radius: number, thick: number, color: string, sweep: number) {
  const edge = x - radius + radius * 2 * sweep
  for (let row = 0; row < radius; row++) {
    const out = Math.round(Math.sqrt(radius ** 2 - row ** 2))
    const gap = row < radius - thick ? Math.round(Math.sqrt((radius - thick) ** 2 - row ** 2)) : 0
    for (const [from, to] of [[x - out, x - gap], [x + gap, x + out]] as const) if (edge > from) b.rect(from, y - row, Math.min(to, edge) - from, 1, color)
  }
}

export const SHORE: Record<string, UltimateScene> = {
  ...SHORE_COLD,
  ...SHORE_SKY,
  ...SHORE_POST,
  // One note, and every glass in the room gives up
  highC: scene({
    rise: 920, strike: 640, move: 'sing', dark: 0.55, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.08 } },
    onRise: (s) => {
      glasses(s).forEach(({ x, y }, i) => s.thing('goblet', 0.06 + i * 0.05, 0.88 - i * 0.05 + breaksAt(i), (_, t) => ({
        x: x + (t > 0.5 ? Math.round(Math.sin(t * 80 + i * 2)) : 0), y, foot: true, tall: ease.back(span(t, 0, 0.22)), wide: 0.5 + 0.5 * span(t, 0, 0.18),
      })))
      s.paint(0.1, 0.84, (b, k) => b.glow(s.me.x, s.me.y, 14 + k * 30, '#bfe8ff', 0.36 * k), 'back')
      range(3).forEach((i) => s.paint(0.2 + i * 0.22, 0.3, (b, k) => b.hoop(s.me.x, s.me.y, 44 * (1 - k) + 6, '#ffffff', 2, k)))
    },
    onStrike: (s) => {
      // The note itself: a string across the whole stage
      const far = s.cast.wide ? { x: s.ahead > 0 ? s.width : 0, y: s.me.y - 6 } : { x: s.me.x, y: s.ahead > 0 ? 0 : s.height }
      s.paint(0, 0.56, (b, k, t) => {
        const reach = ease.out(span(k, 0, 0.3))
        const swing = 13 * Math.sin(k * Math.PI) * Math.cos(t * 70)
        const wave = (size: number) => range(61).map((i) => {
          const share = (i / 60) * reach
          const spot = between(s.me, far, share)
          const off = Math.sin(share * Math.PI * 8) * swing * size
          return s.cast.wide ? { x: spot.x, y: spot.y + off } : { x: spot.x + off, y: spot.y }
        })
        b.stroke(wave(-1), '#8fd0ee', 2, 2, 1 - span(k, 0.7, 1))
        b.stroke(wave(1), '#ffffff', 3, 2, 1 - span(k, 0.8, 1))
      })
      tone(s, 0, s.me, { rings: 4, reach: Math.max(s.width, s.height) * 0.8, lasts: 0.7, gap: 0.08, color: '#dff3ff' })
      glasses(s).forEach(({ x, y }, i) => {
        s.thing('goblet', breaksAt(i), 0.66, (k) => ({ x, y, foot: true, frame: 1, tall: 1 - ease.in(span(k, 0.7, 1)) * 0.9, alpha: 1 - span(k, 0.85, 1) }))
        shards(s, breaksAt(i), { x, y: y - 26 }, { count: 9, reach: 34, size: 6, seed: i * 7 })
      })
      s.foes.forEach((foe, i) => shards(s, 0.5 + i * 0.05, foe, { count: 12, reach: foe.w * 0.8, size: 9, seed: i * 11 }))
      s.shake(0.5)
      s.flash(0.5, '#ffffff', 0.4)
      s.team.forEach((one) => s.paint(0.5, 0.6, (b, k) => b.glow(one.x, one.y, 26 + k * 20, '#ff9ec4', 0.4 * Math.sin(k * Math.PI)), 'back'))
      s.burst(0.5, s.team, [drift('note', { count: 10, size: 2 }), twinkle('star', { count: 8, delay: 0.1 })], ['#ffc4d6', '#ffffff', '#bfe8ff'])
    },
  }),

  // It stands behind them before the wave it came on has arrived
  alreadyLanded: scene({
    rise: 640, strike: 1060, move: 'elsewhere', dark: 0.45, shots: { rise: { on: 'caster', zoom: 1.35 }, strike: { on: 'foes', zoom: 1.1 } },
    onRise: (s) => {
      range(5).forEach((i) => s.paint(i * 0.1, 0.4, (b, k) => b.hoop(s.me.x, s.me.feet, 6 + k * 46, '#dff3ff', 2, 1 - k, 0.26), 'back'))
      s.burst(0.2, { ...s.me, y: s.me.feet - 30 }, geyser('drop', { count: 14, radius: 24 }), WATER)
    },
    onStrike: (s) => {
      const home = { ...s.me, y: s.me.feet }
      splash(s, 0, home, { wide: 26, tall: 34, lasts: 0.4, colors: WATER })
      const spot = { x: s.foeMid.x + s.ahead * s.foeMid.w * (s.cast.wide ? 0.2 : 0.28), y: s.foeMid.feet - (s.cast.wide ? 12 : 26) }
      s.paint(0.02, 0.12, (b, k) => b.stroke([between(home, spot, span(k, 0.2, 1)), between(home, spot, span(k, 0, 0.6))], '#ffffff', 1, 4))
      // Nothing to see here
      s.echo(0.08, 0.3, (_, t) => ({ ...spot, y: spot.y - 4 - (t > 0.16 && t < 0.3 ? 3 : 0) }), { frame: F.idle[0], layer: 'back', stays: true, view: s.me.side === 0 ? 'front' : 'back' })
      s.burst(0.14, { x: spot.x, y: spot.y - 40 }, twinkle('drop', { count: 7, radius: 26 }), WATER)
      const [start, end] = s.ahead > 0 ? [-110, s.width + 210] : [s.width + 110, -210]
      breaker(s, 0.44, 0.78, { x: (k) => mix(start, end, k), high: (k) => 104 * Math.sin(Math.min(1, 0.25 + k) * Math.PI * 0.62), feet: s.foeMid.feet + 24, curl: (k) => ease.both(span(k, 0.2, 0.7)) })
      s.shake(0.78, 'big')
      s.paint(0.9, 0.5, (b, k) => range(18).forEach((i) => b.disc(luck(i) * s.width, s.foeMid.feet + 4 + luck(i + 9) * 24, (3 + luck(i + 4) * 7) * (1 - k), '#dff3ff', 1, 0.4)), 'floor')
    },
    onHit: (s, at) => s.burst(0, at, [rose('drop', 6, { count: 26, radius: 50 }), geyser('drop', { count: 12 })], WATER),
  }),

  // The sea gives back a ship, all at once
  neverAHarbour: scene({
    rise: 960, strike: 700, move: 'float', dark: 0.62, shots: { rise: { on: 'caster', zoom: 1.25 }, strike: { on: 'all', zoom: 1.04 } },
    onRise: (s) => {
      const deep = s.teamMid.feet + 20
      sea(s, 0, 0.8, (k) => mix(s.height + 8, s.teamMid.feet - 6, ease.out(k)), { colors: DEEP })
      s.paint(0.1, 0.86, (b, k, t) => b.glow(s.me.x, s.me.y, 20 + k * 30 + Math.sin(t * 9) * 3, '#7df0c0', 0.4 * k), 'back')
      range(12).forEach((i) => s.paint(0.1 + luck(i) * 0.5, 0.5, (b, k) => b.hoop(s.me.x + (luck(i + 3) - 0.5) * 90, deep - k * 60, 2 + (i % 3), '#bff5e4', 1, 1 - k)))
    },
    onStrike: (s) => {
      // Always from the side, a ship does not climb
      const side = bound(s)
      const from = { x: side > 0 ? -150 : s.width + 150, y: s.cast.wide ? s.teamMid.feet - 20 : s.target.feet - 6 }
      const bow = { x: s.target.x - side * 58, y: s.target.feet - 2 }
      const reach = 0.5
      const way = (t: number) => ease.in(span(t, 0, reach)) * 0.94 + span(t, reach, reach + 0.08) * 0.06
      const sink = (t: number) => ease.in(span(t, reach + 0.04, reach + 0.42))
      breaker(s, 0, 0.94, {
        x: (k) => mix(from.x, bow.x + side * 30, way(k * 0.94)), way: side, high: (k) => 76 * ease.out(span(k, 0, 0.2)) * (1 - ease.in(span(k, 0.6, 1))),
        feet: s.target.feet + 22, colors: DEEP, long: 1.3, layer: 'back',
      })
      s.thing('hull', 0, 0.94, (_, t) => ({
        x: mix(from.x, bow.x, way(t)), y: mix(from.y, bow.y, way(t)) - Math.sin(way(t) * Math.PI) * 30 + sink(t) * 60, foot: true, flip: side < 0,
        turn: side * mix(-0.06, 0.05, way(t)) + side * sink(t) * 0.1, alpha: 1 - span(sink(t), 0.5, 1),
      }))
      s.shake(reach, 'big')
      shards(s, reach, { x: s.target.x - side * 14, y: s.target.y }, { count: 20, reach: 88, size: 9, colors: WRECK, lasts: 0.7 })
      splash(s, reach, s.target, { wide: 54, tall: 62, lasts: 0.44, colors: DEEP })
      const bite = anchorAt(s, s.target)
      s.thing('anchor', reach, 0.2, (k) => ({ ...bite, x: mix(s.target.x - side * 40, bite.x, k), y: mix(s.target.top - 50, bite.y, ease.in(k)), foot: true, turn: s.ahead * mix(-0.3, 0.06, k) }))
    },
    onHit: (s, at) => {
      const spot = anchorAt(s, at)
      const ring = { x: spot.x + s.ahead * 24 * spot.wide, y: spot.y - 60 * spot.tall }
      const links = Math.ceil(Math.hypot(ring.x - s.me.x, ring.y - s.me.y) / 7)
      s.paint(0, 0.3, (b, k, t) => {
        // Taut at once, then it hangs
        const slack = 4 + 18 * ease.out(k) + Math.sin(t * 40) * 3 * (1 - k)
        range(links).forEach((i) => {
          const link = between(ring, { x: s.me.x, y: s.me.y - 14 }, i / (links - 1), -slack)
          if (i % 2) b.rect(link.x - 5, link.y - 1, 10, 3, '#b9c4e6')
          else b.hoop(link.x, link.y, 5, '#8f9cc4', 2, 1, 0.8)
        })
      }, 'back', true)
      s.thing('anchor', 0, 0.12, (k) => ({ ...spot, foot: true, turn: s.ahead * 0.07, tall: spot.tall * (1 - Math.sin(k * Math.PI) * 0.12) }), 'front', true)
      cracks(s, 0, { ...at, x: spot.x, feet: at.feet + 6 }, { reach: 74 })
      shock(s, 0, at, { reach: 120, color: '#bff5e4' })
      s.shake(0, 'big')
      s.flash(0, '#bff5e4', 0.4)
      s.burst(0, at, rose('rock', 6, { count: 22, radius: 52 }), WRECK)
    },
  }),

  // A friend with its head in the clouds, and the cloud
  rainCheck: scene({
    rise: 900, strike: 820, move: 'sing', dark: 0.32, shots: { rise: { on: 'team', zoom: 1.08 }, strike: { on: 'team', zoom: 1.12 } },
    onRise: (s) => {
      const high = Math.max(38, s.teamMid.top - 10)
      const from = s.teamMid.x - s.ahead * (s.teamMid.w + 110)
      const slide = (lag: number, t: number) => mix(from, s.teamMid.x, ease.out(span(t, lag, 0.72 + lag)))
      const leaves = (t: number) => -90 * ease.in(span(t, 1.5, 2))
      for (const [side, lag] of [[-1, 0.12], [1, 0.05]] as const) {
        s.thing('cloud', 0, 2, (_, t) => ({ x: slide(lag, t) + side * s.teamMid.w * 0.36, y: high - 8 + Math.sin(t * 2.4 + side) * 2 + leaves(t - 0.08), frame: 2, flip: side > 0 }), 'back')
      }
      // Its face looks out between two of them
      s.thing('cloud', 0, 2, (_, t) => ({
        x: slide(0, t) + s.ahead * s.teamMid.w * 0.17, y: high + Math.sin(t * 2.4) * 2 + leaves(t), frame: t > 0.84 ? 1 : 0, wide: 1 + Math.sin(span(t, 0.7, 0.9) * Math.PI) * 0.08, tall: 1 - Math.sin(span(t, 0.7, 0.9) * Math.PI) * 0.12,
      }), 'back')
    },
    onStrike: (s) => {
      const [left, wide] = [s.teamMid.x - s.teamMid.w * 0.62, s.teamMid.w * 1.24]
      const high = Math.max(38, s.teamMid.top - 10) + 20
      s.team.forEach((one, i) => s.paint(0.12 + i * 0.05, 0.5, (b, k, t) => {
        b.disc(one.x, one.feet + 2, one.w * 0.62 * ease.out(k), '#2f7fc0', 0.9, 0.2)
        b.disc(one.x, one.feet + 1, one.w * 0.56 * ease.out(k), '#6cb8ee', 0.9, 0.18)
        const ripple = (t * 1.6 + i * 0.3) % 1
        b.hoop(one.x + 8, one.feet + 1, one.w * 0.5 * ripple, '#dff3ff', 1, 1 - ripple, 0.18)
      }, 'floor', true))
      s.paint(0, 0.86, (b, k, t) => range(72).forEach((i) => {
        const fall = (t * 2.3 + luck(i)) % 1
        const feet = s.teamMid.feet + (luck(i + 8) - 0.4) * 22
        const [x, y] = [left + luck(i + 30) * wide, mix(high, feet, fall)]
        // Starts at the cloud, and ends there too
        if (t < fall * 0.4 || k > 0.7 + fall * 0.3) return
        b.rect(x, y, 2, 9, i % 3 ? '#8fd0ff' : '#e4f6ff')
        b.rect(x - 1, y + 6, 4, 3, i % 3 ? '#5fb2f0' : '#bfe8ff')
        if (fall > 0.9) b.rect(x - 3, feet, 8, 1, '#ffffff')
      }))
      const [radius, thick] = [Math.min(104, s.teamMid.w * 0.56), 4]
      s.paint(0.4, 0.42, (b, k) => RAINBOW.forEach((color, i) => arch(b, s.teamMid.x, s.teamMid.feet - 6, radius - i * thick, thick, color, ease.both(k))), 'floor', true)
      s.burst(0.42, s.team, [twinkle('drop', { count: 8, size: 1 }), drift('star', { count: 8, delay: 0.1 })], ['#bfe8ff', '#ffffff', '#ffe27a'])
    },
  }),

  // Ice for everybody, and a sail
  comeAboard: scene({
    rise: 1000, strike: 560, move: 'stand', dark: 0.42, shots: { rise: { on: 'team', zoom: 1.1 }, strike: { on: 'team', zoom: 1.14 } },
    onRise: (s) => {
      const level = s.teamMid.feet - 16
      sea(s, 0, 0.42, (k) => mix(s.height + 10, level, ease.out(k)), { colors: WATER })
      s.team.forEach((one, i) => {
        const wide = Math.max(1, (one.w + 16) / 66)
        s.thing('floe', 0.24 + i * 0.16, 0.34, (k, t) => ({ x: one.x, y: one.feet + mix(46, 6, ease.back(k)) + Math.sin(t * 2.6 + i) * 1.4, wide, flip: i % 2 > 0 }), 'back', true)
        s.burst(0.34 + i * 0.16, { x: one.x, y: one.feet - 26 }, geyser('drop', { count: 16, radius: 30 }), WATER)
        shock(s, 0.36 + i * 0.16, { x: one.x, y: one.feet, feet: one.feet + 8 }, { reach: one.w * 0.9, rings: 1, color: '#dff3ff' })
      })
    },
    onStrike: (s) => {
      const foot = { x: s.teamMid.x - s.ahead * 4, y: s.teamMid.feet - 6 }
      const tall = Math.min(126, foot.y - 6)
      // Up goes the mast, open goes the sail
      s.paint(0, 0.16, (b, k) => {
        const top = foot.y - tall * ease.back(k)
        b.poly([{ x: foot.x - 5, y: foot.y }, { x: foot.x - 2, y: top }, { x: foot.x + 2, y: top }, { x: foot.x + 5, y: foot.y }], '#4d8fb5')
        b.poly([{ x: foot.x - 4, y: foot.y }, { x: foot.x - 2, y: top }, { x: foot.x, y: top }, { x: foot.x, y: foot.y }], '#cdeefb')
      }, 'floor', true)
      s.paint(0.14, 0.24, (b, k, t) => {
        const [open, puff] = [ease.back(k), Math.sin(t * 5) * 2]
        const [half, high, low] = [s.teamMid.w * 0.3, foot.y - tall + 8, foot.y - tall + 8 + tall * 0.6 * open]
        const edge = (inset: number) => [
          { x: foot.x - half + inset, y: high + inset }, { x: foot.x + half - inset, y: high + inset },
          ...curve([{ x: foot.x + half - inset, y: high + inset }, { x: foot.x + half + 7 + puff - inset, y: mix(high, low, 0.5) }, { x: foot.x + half - inset, y: low - inset }]),
          ...curve([{ x: foot.x + half - inset, y: low - inset }, { x: foot.x, y: low + 6 + puff - inset }, { x: foot.x - half + inset, y: low - inset }]),
          ...curve([{ x: foot.x - half + inset, y: low - inset }, { x: foot.x - half + 7 + puff + inset, y: mix(high, low, 0.5) }, { x: foot.x - half + inset, y: high + inset }]),
        ]
        b.poly(edge(0), '#4d8fb5')
        b.poly(edge(2), '#f4fbff')
        for (const share of [0.3, 0.66]) b.rect(foot.x - half + 6, mix(high, low, share), half * 2 - 6, 2, '#cdeefb')
        b.rect(foot.x - half - 4, high - 3, half * 2 + 8, 4, '#8fd0ee')
        // The print of a webbed foot
        const print = { x: foot.x + 3, y: mix(high, low, 0.36) }
        if (open > 0.7) b.poly(FOOTPRINT.map(([x, y]) => ({ x: print.x + x, y: print.y + y })), '#f08a3c')
      }, 'floor', true)
      s.shake(0.3)
      s.flash(0.3, '#dff3ff', 0.35)
      const front = between2(s)
      spikes(s, 0.26, { ...front, x: front.x - (s.cast.wide ? s.ahead * 4 : 0), feet: s.cast.wide ? s.teamMid.feet + 6 : front.feet + 10 }, { count: s.cast.wide ? 5 : 11, tall: 34, wide: s.cast.wide ? 16 : s.width * 0.4, layer: 'back', stays: true, colors: FROST })
      s.burst(0.32, s.team, dome('crystal', { count: 16 }), FROST)
      s.burst(0.2, { x: s.teamMid.x, y: s.teamMid.y - 30 }, rainfall('flake', { count: 22, radius: 90, life: 0.6 }), FROST)
    },
  }),
}
