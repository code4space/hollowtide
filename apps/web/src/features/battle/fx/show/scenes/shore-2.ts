import { F } from '../../../../../life/frames'
import { drift, geyser, gust, rainfall, rose, twinkle } from '../../parts'
import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit, type Layer, type Path } from '../kit'
import { sea, shine, shock, sky, smoke, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { between2, breaker, FROST, shards, spikes, tone } from './shore-pieces'

// Height of the Warden as drawn
const FACE = 84
const ABYSS = ['#2f7fd0', '#e8f7ff', '#143a78'] as const
const POWDER = ['#ffffff', '#dff3ff', '#b9d6ee'] as const
const LIGHTS = ['#9dffcf', '#46e0a8', '#38b8c8', '#6a7cf0', '#a85cf0'] as const

// Everybody is under water, light from above and bubbles from below
function flood(s: Kit, from: number, lasts: number, level: (share: number) => number) {
  sea(s, from, lasts, level, { colors: ABYSS, layer: 'front', stays: false, alpha: 0.44 })
  s.paint(from, lasts, (b, k, t) => {
    const top = Math.max(0, level(k))
    if (top > s.height - 12) return
    range(5).forEach((i) => {
      const x = s.width * (0.1 + i * 0.2) + Math.sin(t * 1.4 + i) * 12
      b.ray({ x, y: top }, { x: x - s.ahead * 34, y: s.height }, 5 + (i % 2) * 4, 15 + (i % 3) * 6, '#8fcdf5', 0.2)
    })
    range(44).forEach((i) => {
      const up = (t * (0.7 + luck(i) * 0.8) + luck(i + 50)) % 1
      const y = mix(s.height + 6, top + 4, up)
      const x = luck(i + 7) * s.width + Math.sin(t * 7 + i) * 5
      if (i % 3) b.hoop(x, y, 2 + luck(i + 3) * 5, '#e8f7ff', 1 + (i % 2))
      else b.disc(x, y, 1 + luck(i + 3) * 3, '#e8f7ff')
    })
  })
}

// A curtain of light, column by column
function aurora(s: Kit, from: number, lasts: number, { left = 0, right = s.width, low, tall, seed = 0, layer = 'floor', strength = 1 }: { left?: number; right?: number; low: (share: number) => number; tall: number; seed?: number; layer?: Layer; strength?: number }) {
  s.paint(from, lasts, (b, k, t) => {
    for (let x = left; x < right; x += 4) {
      const fold = Math.sin(x * 0.034 + t * 1.5 + seed) * 11 + Math.sin(x * 0.083 - t * 1.1 + seed * 2) * 5
      const lit = 0.55 + 0.45 * Math.sin(x * 0.16 + t * 3 + seed)
      const foot = low(k) + fold
      const high = tall * (0.8 + lit * 0.35)
      const edge = Math.min(1, (x - left + 4) / 26, (right - x) / 26)
      LIGHTS.forEach((color, i) => b.rect(x, foot - (high * (i + 1)) / 5, 4, high / 5 + 1, color, edge * strength * (0.74 - i * 0.14) * (0.62 + lit * 0.38)))
      b.rect(x, foot, 4, 2, '#eafff4', edge * strength * lit)
    }
  }, layer, true)
}

// The caster at a run, one picture after the other
function gallop(s: Kit, from: number, lasts: number, path: Path, stays: Path) {
  F.walk.forEach((frame, i) => s.echo(from, lasts, (k, t) => ({ ...path(k, t), alpha: Math.floor(t * 16) % 4 === i ? 1 : 0 }), { frame, layer: 'back' }))
  s.echo(from + lasts, 0.18, stays, { frame: F.idle[0], layer: 'back', stays: true })
}

// Where the herd comes to stand, the farthest first
function wall(s: Kit): Point[] {
  const gap = between2(s)
  if (!s.cast.wide) return range(5).map((i) => ({ x: mix(s.width * 0.08, s.width * 0.92, i / 4), y: gap.feet + 6 + (i % 2) * 9 }))
  const behind = range(4).map((i) => ({ x: mix(s.teamMid.x - s.ahead * s.teamMid.w * 0.58, gap.x - s.ahead * 34, i / 3), y: s.teamMid.feet - 24 + (i % 2) * 5 }))
  return [...behind, ...range(4).map((i) => ({ x: gap.x + s.ahead * (6 - i * 5), y: s.foeMid.feet - 8 + i * 13 }))].sort((a, b) => a.y - b.y)
}

const snowing = (b: Brush, s: Kit, t: number, strength: number) => range(70).forEach((i) => {
  const loop = (t * (0.9 + luck(i) * 0.7) + luck(i + 80)) % 1
  const x = ((luck(i + 30) + loop * s.ahead * 0.9 + 1) % 1) * s.width
  b.disc(x, loop * (s.height + 10) - 5 + Math.sin(t * 5 + i) * 4, 1 + (i % 4) * 0.9, i % 3 ? '#ffffff' : '#cfe6f7', strength)
})

export const SHORE_COLD: Record<string, UltimateScene> = {
  // The sea goes away. For a moment there is nothing. Then all of it comes back
  tideComesHome: scene({
    rise: 1100, strike: 1000, move: 'ebb', dark: 0.72, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.05 } },
    onRise: (s) => {
      const line = Math.min(s.teamMid.feet, s.foeMid.feet) - 12
      const [near, far] = s.ahead > 0 ? [0, s.width] : [s.width, 0]
      // Wet ground, once the water has run off it
      s.paint(0.3, 0.3, (b, k) => b.rect(0, line + 4, s.width, s.height - line, '#0f2348', 0.6 * k), 'floor', true)
      s.paint(0, 0.92, (b, k, t) => {
        const top = mix(s.height + 6, line, ease.out(span(k, 0, 0.3)))
        const away = ease.both(span(k, 0.34, 1))
        const edge = (row: number) => mix(far + s.ahead * 60, near - s.ahead * 60, away) + Math.sin(row * 0.11 + t * 7) * 6 - s.ahead * (row - line) * 0.5
        for (let row = Math.floor(top); row < s.height; row += 2) {
          const x = edge(row)
          const [from, to] = s.ahead > 0 ? [0, x] : [x, s.width]
          if (to <= from) continue
          const deep = (row - top) / (s.height - top)
          b.rect(from, row, to - from, 2, row - top < 3 ? '#e8f7ff' : deep < 0.4 ? '#2f7fd0' : '#1f5fa8')
          if (away > 0 && away < 1) b.rect(s.ahead > 0 ? x - 5 : x, row, 6 + Math.sin(row) * 4, 2, '#e8f7ff')
        }
      }, 'back')
      // What it left behind
      range(9).forEach((i) => s.paint(0.6 + luck(i) * 0.2, 0.5, (b, k) => {
        const [x, y] = [luck(i + 3) * s.width, mix(line + 18, s.height - 12, luck(i + 11))]
        b.disc(x, y, 9 + luck(i) * 9, '#2f5f9e', 0.7, 0.24)
        if (i % 3 === 0) b.hoop(x, y - 2, 5 * k, '#8fcdf5', 1, 1 - k, 0.3)
      }, 'floor'))
      s.shake(0.98)
    },
    onStrike: (s) => {
      const tall = Math.min(s.height * 0.95, s.height - 6)
      const foot = s.height - 2
      const [start, end] = s.ahead > 0 ? [-tall * 0.5, s.width + tall * 0.5] : [s.width + tall * 0.5, -tall * 0.5]
      const at = (t: number) => mix(start, end, ease.both(span(t, 0, 0.72)) * 0.7 + span(t, 0, 0.72) * 0.3)
      const high = (t: number) => tall * (0.5 + 0.5 * ease.out(span(t, 0, 0.3)))
      s.paint(0, 0.5, (b, k) => b.rect(0, 0, s.width, s.height, '#0b1c40', 0.5 * Math.sin(k * Math.PI)), 'floor')
      breaker(s, 0, 0.76, { x: (k) => at(k * 0.76), high: (k) => high(k * 0.76), feet: foot, curl: (k) => ease.both(span(k, 0.15, 0.62)), colors: ABYSS, long: 1.5 })
      // It is in there, and it is the wave
      s.echo(0.04, 0.6, (k, t) => ({ x: at(t + 0.04) - s.ahead * high(t) * 0.42, y: foot + 4, size: (high(t) * 0.84) / FACE, alpha: Math.min(1, k * 6) * (1 - span(k, 0.86, 1)) }), { frame: F.strike, view: 'front' })
      flood(s, 0.42, 0.98, (k) => {
        const line = s.foeMid.feet - 4
        return k < 0.2 ? mix(s.height, -14, ease.out(k / 0.2)) : k < 0.42 ? -14 : mix(-14, line + (s.height - line) * 1.05, ease.both(span(k, 0.42, 1)))
      })
      s.shake(0.3)
      s.shake(0.5, 'big')
      s.flash(0.52, '#e8f7ff', 0.45)
      s.shake(0.66, 'big')
    },
    onHit: (s, at) => s.burst(0, at, [rose('drop', 7, { count: 26, radius: 58 }), geyser('drop', { count: 18, size: 2 })], ABYSS),
  }),

  // A whole winter in a glass, and the glass breaks
  letItSnow: scene({
    rise: 1040, strike: 640, move: 'stand', dark: 0.5, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.06 } },
    onRise: (s) => {
      const spot = between2(s)
      const home = { x: spot.x, y: spot.feet - 40 }
      const trembling = (t: number) => (t > 0.56 ? Math.round(Math.sin(t * 95)) * (t > 0.8 ? 2 : 1) : 0)
      s.paint(0.3, 0.76, (b, k) => b.glow(home.x, home.y - 12, 40 + k * 40, '#bfe8ff', 0.4 * k), 'back')
      s.thing('globe', 0.04, 1.04, (_, t) => {
        const share = ease.both(span(t, 0, 0.5))
        const way = between({ x: s.me.x, y: s.me.top + 16 }, home, share, 26)
        return { x: way.x + trembling(t), y: way.y, size: mix(0.14, 1, share), turn: Math.sin(share * Math.PI) * 0.05 * s.ahead, frame: t > 0.84 ? 2 : t > 0.62 ? 1 : 0 }
      })
      for (const [when, count] of [[0.66, 6], [0.88, 11]] as const) shards(s, when, { x: home.x, y: home.y - 16 }, { count, reach: 52, size: 5, lasts: 0.4 })
      s.shake(0.88)
    },
    onStrike: (s) => {
      const spot = between2(s)
      const heart = { x: spot.x, y: spot.feet - 54 }
      s.flash(0.04, '#ffffff', 0.45)
      s.shake(0.04, 'big')
      shards(s, 0.04, heart, { count: 26, reach: 120, size: 13, lasts: 0.7 })
      s.thing('globe', 0.04, 0.34, (k) => ({ x: spot.x, y: spot.feet - 40 + ease.in(k) * 40, frame: 3, alpha: 1 - span(k, 0.6, 1) }), 'back')
      // The storm that was in it
      s.paint(0.04, 0.6, (b, k) => range(44).forEach((i) => {
        const angle = (luck(i) - 0.5) * 1.5
        const far = ease.out(span(k, luck(i + 5) * 0.3, 0.75 + luck(i + 5) * 0.25)) * (s.cast.wide ? 270 : 210)
        if (far < 4 || k > 0.96) return
        const [along, off] = [Math.cos(angle) * far, Math.sin(angle) * far * 0.62]
        const at = s.cast.wide ? { x: heart.x + s.ahead * along, y: heart.y + off + 16 } : { x: heart.x + off * 1.3, y: heart.y - s.ahead * along }
        const big = (4 + luck(i + 9) * 9) * (1 - span(k, 0.6, 1) * 0.8)
        b.disc(at.x, at.y + 2, big, '#b9d6ee')
        b.disc(at.x, at.y, big, i % 4 ? '#ffffff' : '#dff3ff')
      }))
      s.paint(0.1, 0.5, (b, _, t) => snowing(b, s, t, 0.95 * ease.out(span(t, 0, 0.2)) * (1 - span(t, 1.3, 1.8))), 'back', true)
      // And it stays white
      s.foes.forEach((foe, i) => {
        s.paint(0.2 + i * 0.05, 0.4, (b, k) => { b.disc(foe.x, foe.feet + 3, foe.w * 0.78 * ease.out(k), '#b9d6ee', 1, 0.24); b.disc(foe.x, foe.feet + 1, foe.w * 0.74 * ease.out(k), '#ffffff', 1, 0.22) }, 'floor', true)
        s.paint(0.26 + i * 0.05, 0.4, (b, k) => range(5).forEach((j) => b.disc(foe.x + (j / 4 - 0.5) * foe.w * 0.9, foe.feet, (5 + luck(i * 5 + j) * 4) * ease.out(k), j % 2 ? '#ffffff' : '#e6f3fc', 1, 0.5)), 'front', true)
      })
      s.paint(0.3, 0.3, (b, k) => { b.disc(spot.x, spot.feet + 1, 34 * ease.out(k), '#b9d6ee', 1, 0.26); b.disc(spot.x, spot.feet - 1, 32 * ease.out(k), '#ffffff', 1, 0.24) }, 'floor', true)
      // Not behind the one who made him
      const aside = s.cast.wide && Math.abs(s.me.x - spot.x) < 80 ? 10 : -6
      s.thing('snowman', 0.34, 0.26, (k) => ({ x: spot.x + s.ahead * aside, y: spot.feet, foot: true, flip: s.ahead < 0, tall: ease.back(k), wide: 0.7 + 0.3 * ease.back(k) }), 'back', true)
    },
    onHit: (s, at) => s.burst(0, at, [rose('flake', 6, { count: 26, size: 2, radius: 50 }), rose('crystal', 4, { count: 12, radius: 36 })], POWDER),
  }),

  // The sky folds itself around the team
  northernLights: scene({
    rise: 1050, strike: 640, move: 'float', dark: 0.7, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'team', zoom: 1.1 } },
    onRise: (s) => {
      sky(s, 0, 0.5, '#0c1236', 0.8)
      starfield(s, 0.2, { count: 60 })
      aurora(s, 0.16, 0.86, { low: (k) => mix(-10, s.height * 0.34, ease.out(k)), tall: s.height * 0.42, seed: 1, strength: 0.75 })
      aurora(s, 0.34, 0.7, { low: (k) => mix(-20, s.height * 0.5, ease.both(k)), tall: s.height * 0.4, seed: 4 })
      s.burst(0.3, s.me, twinkle('star', { count: 12, radius: 40 }), LIGHTS)
    },
    onStrike: (s) => {
      const [left, right] = [s.teamMid.x - s.teamMid.w * 0.66, s.teamMid.x + s.teamMid.w * 0.66]
      // One fold behind them, and its hem on the ground
      aurora(s, 0, 0.34, { left, right, low: (k) => mix(s.height * 0.3, s.teamMid.feet + 2, ease.both(k)), tall: 92, seed: 7, layer: 'back', strength: 0.95 })
      s.team.forEach((one, i) => {
        for (const [side, tint] of [[-1, '#8dffd0'], [1, '#d3b0ff']] as const) {
          s.echo(0.24 + i * 0.05, 0.3, (k, t) => ({ x: one.x + side * (3 + ease.out(k) * 10 + Math.sin(t * 5 + i) * 4), y: one.feet, alpha: 0.6 * k }), { of: one, frame: F.idle[0], tint, layer: 'back', stays: true })
        }
      })
      s.burst(0.3, s.team, [drift('star', { count: 12 }), twinkle('dot', { count: 14, size: 2 })], ['#eafff4', '#9dffcf', '#c9a8ff'])
      s.foes.forEach((foe, i) => {
        s.paint(0.3 + i * 0.05, 0.3, (b, k) => { b.disc(foe.x, foe.feet + 2, foe.w * 0.64 * ease.out(k), '#4d8fb5', 0.8, 0.22); b.disc(foe.x, foe.feet + 1, foe.w * 0.56 * ease.out(k), '#cdeefb', 0.9, 0.2) }, 'floor', true)
        spikes(s, 0.34 + i * 0.05, { ...foe, feet: foe.feet + 7 }, { count: 7, tall: 24, wide: foe.w * 0.44, lasts: 0.9, seed: i * 5 })
      })
      s.burst(0.36, s.foes, rainfall('crystal', { count: 10, life: 0.4 }), FROST)
    },
  }),

  // It is written, it is stamped, and now everybody is quiet
  royalDecree: scene({
    rise: 1000, strike: 860, move: 'stand', dark: 0.55, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.08 } },
    onRise: (s) => {
      const spot = between2(s)
      const y = Math.max(60, spot.feet - 60)
      shine(s, 0.2, 0.8, { x: spot.x, y: y - 10 }, { rays: 14, reach: 170, color: '#ffe27a', alpha: 0.26, layer: 'floor', stays: true })
      s.thing('scroll', 0, 0.24, (k) => ({ x: spot.x, y: mix(y - 130, y, ease.back(k)), frame: 0 }), 'back')
      s.thing('scroll', 0.24, 0.4, (k, t) => ({ x: spot.x, y: y + Math.sin(t * 2.4) * 1.2, frame: ease.in(k) * 4.99, turn: Math.sin(t * 9) * 0.008 * (1 - Math.min(1, t)) }), 'back', true)
      s.shake(0.62)
      s.burst(0.62, { x: spot.x, y: y + 34 }, geyser('dot', { count: 10, size: 2, radius: 34 }), ['#fbeccb', '#e0a63c', '#ffffff'])
      // Shadow of what is coming
      s.paint(0.72, 0.4, (b, k) => b.disc(spot.x, y + 34, 5 + k * 13, '#8a6a58', 0.5, 0.5), 'back')
    },
    onStrike: (s) => {
      const spot = between2(s)
      const y = Math.max(60, spot.feet - 60) + 34
      s.thing('stamp', 0, 0.12, (k) => ({ x: spot.x, y: mix(-50, y + 6, ease.in(k)), foot: true, size: mix(1.5, 1, k) }))
      s.thing('stamp', 0.12, 0.16, (k) => ({ x: spot.x, y: y + 6, foot: true, tall: 1 - Math.sin(k * Math.PI) * 0.26, wide: 1 + Math.sin(k * Math.PI) * 0.18 }))
      s.thing('stamp', 0.28, 0.22, (k) => ({ x: spot.x + s.ahead * -30 * ease.in(k), y: mix(y + 6, -50, ease.in(k)), foot: true, turn: -0.05 * k * s.ahead }))
      s.thing('waxSeal', 0.13, 0.1, () => ({ x: spot.x, y }), 'back', true)
      s.shake(0.12, 'big')
      s.flash(0.12, '#ffe9c0', 0.4)
      shock(s, 0.12, { x: spot.x, y }, { reach: 190, rings: 2, color: '#ffe27a', squash: 0.6, layer: 'front' })
      // Every mouth is sealed
      s.foes.forEach((foe, i) => {
        const at = { x: foe.x - s.ahead * foe.w * 0.1, y: foe.top + foe.h * 0.46 }
        s.thing('waxSeal', 0.36 + i * 0.09, 0.95, (k, t) => ({ ...at, size: mix(2.4, 1, ease.in(span(t, 0, 0.08))), alpha: span(t, 0, 0.05), tall: 1 - ease.in(span(k, 0.88, 1)) * 0.9, wide: 1 - ease.in(span(k, 0.88, 1)) * 0.9 }))
        s.paint(0.44 + i * 0.09, 0.24, (b, k) => b.hoop(at.x, at.y, 12 + k * 22, '#ff8f80', 2, 1 - k))
        s.shake(0.44 + i * 0.09)
      })
      const head = { x: s.me.x + s.ahead * s.me.w * 0.16, y: s.me.top - 6 }
      s.paint(0.42, 0.3, (b, k) => b.glow(head.x, head.y, 26 * k, '#ffe27a', 0.4), 'back', true)
      s.thing('crown', 0.42, 0.34, (k, t) => ({ x: head.x, y: mix(-30, head.y, ease.back(k)) + (k === 1 ? Math.sin(t * 3) * 1.5 : 0) }), s.ahead > 0 ? 'front' : 'back', true)
      s.burst(0.72, head, rose('star', 5, { count: 20, radius: 40 }), ['#ffe27a', '#ffffff', '#8fe0ff'])
      s.burst(0.66, s.team, drift('star', { count: 9 }), ['#ffe27a', '#ffffff', '#cdeefb'])
    },
  }),

  // One calls, and all of them come
  wholeHerd: scene({
    rise: 900, strike: 860, move: 'stand', dark: 0.42, shots: { rise: { on: 'caster', zoom: 1.3 }, strike: { on: 'all', zoom: 1.05 } },
    onRise: (s) => {
      tone(s, 0.12, { x: s.me.x, y: s.me.y - 6 }, { rings: 3, reach: 120, gap: 0.13, lasts: 0.55, color: '#dff3ff' })
      // The ground hears them first
      for (const when of [0.4, 0.56, 0.7, 0.82]) s.shake(when)
      range(26).forEach((i) => s.paint(0.36 + luck(i) * 0.5, 0.26, (b, k) => b.rect(luck(i + 3) * s.width, s.teamMid.feet + 14 - luck(i + 9) * 50 - Math.sin(k * Math.PI) * 9, 3, 2, i % 2 ? '#ffffff' : '#b9d6ee'), 'floor'))
    },
    onStrike: (s) => {
      wall(s).forEach((spot, i) => {
        const [starts, runs] = [luck(i + 2) * 0.16, 0.44 + luck(i + 6) * 0.08]
        const from = s.cast.wide ? { x: s.ahead > 0 ? -70 - luck(i) * 60 : s.width + 70 + luck(i) * 60, y: spot.y } : { x: spot.x, y: s.ahead > 0 ? s.height + 80 : -40 }
        gallop(s, starts, runs, (k, t) => ({ x: mix(from.x, spot.x, ease.out(k) * 0.4 + k * 0.6), y: mix(from.y, spot.y, k) - Math.abs(Math.sin(t * 19 + i)) * 8, turn: Math.sin(t * 19 + i) * 0.02 }),
          (k) => ({ ...spot, tall: 1 - Math.sin(k * Math.PI) * 0.14, wide: 1 + Math.sin(k * Math.PI) * 0.08 }))
        range(4).forEach((j) => smoke(s, starts + runs * (0.2 + j * 0.2), between(from, spot, 0.2 + j * 0.22), { count: 4, reach: 14, size: 8, lasts: 0.42, rise: 12, colors: POWDER, layer: 'back' }))
        smoke(s, starts + runs, { x: spot.x, y: spot.y - 2 }, { count: 6, reach: 30, size: 9, lasts: 0.5, rise: 10, colors: POWDER, layer: 'back' })
      })
      for (const when of [0.1, 0.24, 0.38]) s.shake(when)
      s.shake(0.58, 'big')
      const gap = between2(s)
      shock(s, 0.58, { ...gap, feet: gap.feet + 8 }, { reach: 170, rings: 2, color: '#ffffff' })
      s.burst(0.6, s.foes, gust('flake', { count: 22, size: 1 }), POWDER)
      s.burst(0.62, s.team, twinkle('flake', { count: 10, size: 2 }), POWDER)
    },
  }),
}
