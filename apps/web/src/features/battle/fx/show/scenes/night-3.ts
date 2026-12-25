import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { geyser, pillars, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { cracks, lightning, shock, sky, smoke, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { clearOf, halfHoop } from './night-pieces'

const TURN = Math.PI * 2
const PAPER = ['#f2664f', '#ffcf5a', '#3f6fd0', '#6fd9c0', '#fff3dc', '#ff8ab0'] as const
const SPARKS = ['#ffd84a', '#fffbe0', '#ff9a4a'] as const
const SHELLS = [['#ff5a78', '#ffd0d8'], ['#5fe0c0', '#e6fff6'], ['#ffd84a', '#fffbe0'], ['#8a9cff', '#e3e8ff']] as const

const BEATS = [0.08, 0.32, 0.56]

// Paper that sways all the way down
function confetti(s: Kit, from: number, count: number) {
  s.paint(from, 0.6, (b, _, t) => range(count).forEach((i) => {
    const y = t * (52 + luck(i) * 40) - luck(i + 30) * s.height * 0.9
    if (y < -4) return
    const x = luck(i + 60) * s.width + Math.sin(t * 5 + i) * 7
    const thin = Math.abs(Math.sin(t * 8 + i * 2))
    b.rect(x, y % (s.height + 8), 1 + thin * 3, 4, PAPER[i % PAPER.length]!)
  }), 'front', true)
}

interface Bee { home: Point; on: number; seed: number }
const beesOf = (s: Kit, count: number): Bee[] => range(count).map((i) => ({
  home: { x: s.width * (0.04 + luck(i * 3 + 1) * 0.92), y: 14 + luck(i * 5 + 2) * (s.height - 34) },
  // One, another one, and then all of them
  on: 0.1 + 0.82 * Math.sqrt(i / count),
  seed: i,
}))
// Where no face and no plate is. Plates of the far side hang above it
const swarmHome = ({ cast, teamMid, ahead, width }: Kit) => {
  const over = teamMid.x + ahead * teamMid.w * 0.24
  if (cast.wide) return { x: ahead > 0 ? over : width / 2 - 46, y: 32 }
  return { x: over, y: ahead > 0 ? teamMid.top - 14 : teamMid.feet + 8 }
}

// Where a bee is on its way, and whether it is on the near side
function flight(s: Kit, { home, seed }: Bee, t: number) {
  const { teamMid } = s
  const angle = (luck(seed) + t * 1.5) * TURN
  const wave = Math.sin(t * 11 + seed) * 5
  const ring = { x: teamMid.x + Math.cos(angle) * (teamMid.w * 0.56 + luck(seed + 8) * 22), y: teamMid.y + 6 + Math.sin(angle) * 26 + (luck(seed + 4) - 0.5) * 34 + wave }
  const rest = swarmHome(s)
  const [turn, far] = [(luck(seed + 2) + t * (0.5 + luck(seed) * 0.5)) * TURN, 6 + luck(seed + 6) * 28]
  const ball = { x: rest.x + Math.cos(turn) * far * 1.25, y: rest.y + Math.sin(turn * 1.3 + seed) * far * 0.6 }
  const circling = between(home, ring, ease.both(span(t, luck(seed + 3) * 0.12, 0.34)))
  return { ...between(circling, ball, ease.both(span(t, 0.56 + luck(seed + 5) * 0.12, 0.84))), near: Math.sin(angle) > 0 || t > 0.7, left: Math.sin(angle) > 0 }
}

// Round, with falling tips
function firework(s: Kit, from: number, at: Point, { reach = 54, colors = SHELLS[0], rays = 20, lasts = 0.7 }: { reach?: number; colors?: readonly [string, string]; rays?: number; lasts?: number } = {}) {
  s.paint(from, lasts, (b, k, t) => {
    if (k < 0.16) b.disc(at.x, at.y, reach * 0.34 * (1 - k * 3), '#ffffff')
    b.glow(at.x, at.y, reach * 1.1, colors[0], 0.34 * (1 - k))
    for (const [share, color] of [[1, 0], [0.62, 1]] as const) range(rays).forEach((i) => {
      const angle = ((i + share) / rays) * TURN
      const long = share * (0.88 + luck(i) * 0.2)
      range(5).forEach((back) => {
        const then = k - back * 0.045
        if (then <= 0 || (k > 0.62 && luck(i * 7 + back + Math.floor(t * 20)) > 1.5 - k)) return
        const far = ease.out(then) * reach * long
        const size = Math.max(1, Math.round((3 - back * 0.4) * (1.1 - k * 0.6)))
        b.rect(at.x + Math.cos(angle) * far, at.y + Math.sin(angle) * far + then * then * 22, size, size, back ? colors[color]! : '#ffffff', 1 - span(k, 0.8, 1))
      })
    })
  })
}

function trail(b: Brush, points: readonly Point[], t: number) {
  points.forEach(({ x, y }, i) => {
    const size = Math.max(1, Math.round(6 * (1 - i / points.length)))
    b.rect(x - size / 2 + (luck(i + Math.floor(t * 30)) - 0.5) * i, y - size / 2, size, size, SPARKS[i % 3]!)
  })
}

export const SPARK: Record<string, UltimateScene> = {
  // Banners, a big drum, and nobody is allowed to sit
  grandParade: scene({
    rise: 960, strike: 820, move: 'parade', crew: 'hop', dark: 0.32, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      const places = s.cast.wide ? [0.4, 0.6, 0.22, 0.78, 0.06, 0.94] : [0.32, 0.68, 0.1, 0.9]
      places.forEach((share, i) => {
        const go = 0.04 + Math.floor(i / 2) * 0.1
        s.thing('banner', go, 0.4, (k, t) => ({ x: s.width * share, y: mix(-60, 56, ease.back(span(k, 0, 0.4))), frame: Math.floor(ease.out(span(k, 0.24, 1)) * 4.99), turn: Math.sin(t * 3 + i) * 0.007 }), 'floor', true)
      })
      // Thrown, and caught again
      const hand = { x: s.me.x + s.ahead * 16, y: s.me.top + 14 }
      s.thing('baton', 0.06, 0.84, (k, t) => ({ ...between(hand, hand, k, 46), turn: s.ahead * t * 3.4 }))
      s.paint(0.88, 0.16, (b, k) => b.hoop(hand.x, hand.y, 6 + k * 22, '#fffbe0', 3, 1 - k))
      const drum = drumAt(s)
      s.thing('drum', 0.4, 0.3, (k) => ({ x: drum.x, y: mix(-10, drum.feet, k < 0.7 ? ease.in(k / 0.7) : 1) - Math.sin(span(k, 0.7, 1) * Math.PI) * 7, foot: true, flip: s.ahead < 0 }), 'back')
      s.thing('drum', 0.7, 0.3, () => ({ x: drum.x, y: drum.feet, foot: true, flip: s.ahead < 0 }), 'back')
      shock(s, 0.61, drum, { reach: 60, rings: 1, color: '#fff3dc' })
      s.shake(0.61)
      confetti(s, 0.5, 34)
    },
    onStrike: (s) => {
      const drum = drumAt(s)
      const skin = { x: drum.x - s.ahead * 6, y: drum.feet - 42 }
      s.paint(0, 0.7, (b, _, t) => {
        const since = Math.min(...BEATS.map((beat) => (t >= beat ? t - beat : 9)))
        const kick = since < 0.12 ? Math.sin((since / 0.12) * Math.PI) : 0
        b.thing('drum', { x: drum.x, y: drum.feet, foot: true, frame: since < 0.09 ? 1 : 0, flip: s.ahead < 0, wide: 1 + kick * 0.1, tall: 1 - kick * 0.08 })
        const next = Math.min(...BEATS.map((beat) => (t < beat ? beat - t : 9)))
        const swing = next < 0.14 ? 1 - next / 0.14 : since < 0.12 ? 1 - since / 0.12 : 0
        for (const way of [-1, 1]) b.thing('mallet', { x: skin.x + way * mix(34, 16, swing), y: skin.y - mix(26, 6, swing), turn: way * mix(0.02, -0.21, swing) - way * 0.12 })
      }, 'back', true)
      BEATS.forEach((beat, count) => {
        const last = count === BEATS.length - 1
        s.shake(beat, last ? 'big' : 'small')
        s.paint(beat, 0.34, (b, k) => range(2).forEach((ring) => b.hoop(skin.x, skin.y, 26 + ease.out(k) * (54 + count * 26 + ring * 22), ring ? '#f2664f' : '#ffcf5a', 1 + 4 * (1 - k), 1 - k)), 'back')
        s.team.forEach((one) => {
          s.paint(beat, 0.24, (b, k) => b.hoop(one.x, one.feet, 12 + ease.out(k) * (24 + count * 6), '#fff3dc', 3, 1 - k, 0.26), 'back')
          smoke(s, beat + 0.2, { x: one.x, y: one.feet }, { count: 6, reach: 20, size: 5, colors: ['#fff3dc', '#e8d0a8', '#c9a878'], lasts: 0.28, rise: 4, layer: 'back' })
        })
      })
      s.burst(0.56, s.team, [geyser('note', { count: 6, size: 2 }), pillars('chevron', { count: 5, size: 2 })], ['#ffcf5a', '#f2664f', '#fff3dc'])
      for (const side of [0, 1]) range(26).forEach((i) => s.paint(0.56 + luck(i) * 0.06, 0.62, (b, k) => {
        const from = { x: side * s.width, y: s.height * 0.8 }
        const spot = between(from, { x: from.x + (side ? -1 : 1) * luck(i + side * 40) * s.width * 0.52, y: s.height * (0.3 + luck(i + 9) * 0.8) }, ease.out(k), 60)
        b.rect(spot.x, spot.y, 1 + Math.abs(Math.sin(k * 14 + i)) * 4, 4, PAPER[i % PAPER.length]!, 1 - span(k, 0.8, 1))
      }))
      s.flash(0.56, '#fff3dc', 0.32)
    },
  }),

  // One light. Two. Then the dark is full of them
  swarmSeason: scene({
    rise: 1100, strike: 900, move: 'float', dark: 0.75, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'team', zoom: 1.08 } },
    onRise: (s) => {
      sky(s, 0, 0.24, '#0a0820', 0.72)
      s.paint(0, 1.14, (b, _, t) => b.wash('#0a0820', 0.5 * span(t, 0, 0.2)))
      const [bees, dots] = [beesOf(s, 34), beesOf(s, 110)]
      s.paint(0, 1.14, (b, _, t) => {
        dots.forEach(({ home, on, seed }) => t > on + 0.05 && b.rect(luck(seed + 200) * s.width, home.y, 2, 2, seed % 3 ? '#ffd84a' : '#fffbe0', 0.5 + 0.5 * Math.sin(t * 9 + seed)))
        bees.forEach(({ home, on, seed }) => {
          const lit = t > on
          const y = home.y + Math.sin(t * 5 + seed) * 2
          if (lit) b.glow(home.x, y + 3, 16 + 20 * (1 - span(t, on, on + 0.16)), '#ffd84a', 0.4)
          b.thing('glowbee', { x: home.x, y, frame: lit ? 1 + (Math.floor(t * 16 + seed) % 2) : 0, alpha: lit ? 1 : 0.34 * span(t, 0, 0.2), flip: seed % 2 > 0 })
        })
      })
    },
    onStrike: (s) => {
      const [bees, dots] = [beesOf(s, 34), beesOf(s, 110)]
      const lantern = swarmHome(s)
      s.paint(0, 0.5, (b, k) => b.wash('#0a0820', 0.5 * (1 - ease.out(k))))
      for (const near of [true, false]) s.paint(0, 0.9, (b, _, t) => {
        dots.forEach((bee, i) => {
          const spot = flight(s, { ...bee, home: { x: luck(bee.seed + 200) * s.width, y: bee.home.y }, seed: bee.seed + 50 }, t)
          const [size, off] = [1 + (i % 2), (luck(i) - 0.5) * 16]
          if (spot.near === near) b.rect(spot.x + off, spot.y + off, size, size, i % 3 ? '#ffd84a' : '#fffbe0')
        })
        if (!near) b.glow(lantern.x, lantern.y, 50 * span(t, 0.6, 0.9), '#ffd84a', 0.3)
        bees.forEach((bee) => {
          const spot = flight(s, bee, t)
          if (spot.near !== near) return
          b.glow(spot.x, spot.y + 3, 12, '#ffd84a', 0.24)
          b.thing('glowbee', { x: spot.x, y: spot.y, frame: 1 + (Math.floor(t * 16 + bee.seed) % 2), flip: spot.left })
        })
      }, near ? 'front' : 'back', true)
      s.team.forEach((one, i) => s.paint(0.2 + i * 0.05, 0.6, (b, k) => b.disc(one.x, one.feet, 34, '#ffd84a', 0.34 * Math.sin(k * Math.PI), 0.26), 'floor'))
      s.burst(0.34, s.team, twinkle('star', { count: 12 }), SPARKS)
      s.flash(0.4, '#ffd84a', 0.24)
    },
  }),

  // It takes the charge out of everything, and gives it back at once
  groundZero: scene({
    rise: 1000, strike: 720, move: 'stand', dark: 0.66, shots: { rise: { on: 'caster', zoom: 1.12 }, strike: { on: 'foes', zoom: 1.04 } },
    onRise: (s) => {
      const { me, foeMid } = s
      const girth = me.w * 0.62
      // Up the body, faster and faster
      range(9).forEach((i) => {
        const [go, lasts] = [0.04 + 0.78 * Math.sqrt(i / 9), 0.34 - i * 0.018]
        for (const near of [true, false]) s.paint(go, lasts, (b, k) => {
          const y = mix(me.feet, me.top - 4, k)
          const wide = girth * (1.12 - 0.34 * Math.abs(k - 0.4))
          const alpha = span(k, 0, 0.12) * (1 - span(k, 0.8, 1))
          halfHoop(b, { x: me.x, y }, wide, '#e08a3a', { thick: 6, near, alpha })
          halfHoop(b, { x: me.x, y: y - 1 }, wide, i > 5 ? '#ffffff' : '#ffe98c', { thick: 3, near, alpha })
        }, near ? 'front' : 'back')
      })
      s.paint(0.1, 0.9, (b, k) => b.glow(me.x, me.y, 26 + k * 44, '#ffd84a', 0.36 * k), 'back')
      // Loose iron and all the light come along
      range(46).forEach((i) => s.paint(0.12 + luck(i) * 0.6, 0.34, (b, k) => {
        const angle = luck(i + 5) * TURN
        const from = { x: me.x + Math.cos(angle) * (130 + luck(i) * 150), y: me.y + Math.sin(angle) * 90 }
        const [head, tail] = [between(from, me, ease.in(k) * 0.86), between(from, me, ease.in(Math.max(0, k - 0.16)) * 0.86)]
        if (i % 3) b.stroke([tail, head], i % 2 ? '#ffd84a' : '#fffbe0', 1, 2)
        else { b.rect(head.x - 3, head.y - 3, 6, 6, '#3d4258'); b.rect(head.x - 1, head.y - 1, 2, 2, '#9aa0bd') }
      }))
      s.foes.forEach((foe, i) => s.echo(0.3 + i * 0.06, 0.66, (k, t) => ({ x: foe.x - s.ahead * (k * 16 + Math.sin(t * 60) * 1.5), y: foe.feet, alpha: 0.4 * k, wide: 1 + k * 0.16 }), { of: foe, frame: F.hurt, tint: '#ffe98c' }))
      range(3).forEach((i) => s.paint(0.4 + i * 0.1, 0.8, (b, _, t) => b.hoop(foeMid.x, foeMid.feet, (foeMid.w * 0.6 * (3 - i)) / 3 + Math.sin(t * 9) * 2, i % 2 ? '#fffbe0' : '#ff9a4a', 3, span(t, 0, 0.16) * 0.9, 0.26), 'floor'))
      for (const at of [0.55, 0.72, 0.86]) lightning(s, at, 0.14, { x: me.x + (luck(at) - 0.5) * 60, y: me.top - 20 }, { x: me.x + (luck(at + 3) - 0.5) * 90, y: me.feet }, { thick: 3 })
      s.shake(0.8)
    },
    onStrike: (s) => {
      const { me, foeMid } = s
      const base = { x: foeMid.x, y: foeMid.feet + 6 }
      const reach = Math.max(74, Math.min(s.height * 0.86, foeMid.w * 0.6 + 12))
      s.paint(0, 0.15, (b, k) => { b.wash('#07050f', 0.6 * k); b.hoop(base.x, base.y - 30, 120 * (1 - ease.in(k)), '#ffffff', 4, k); b.disc(base.x, base.y - 30, 7 * k, '#ffffff') })
      s.paint(0.14, 0.62, (b, k) => domeOfLight(b, base, reach * ease.out(span(k, 0, 0.46)), 1 - ease.in(span(k, 0.46, 1))))
      s.shake(0.14, 'big')
      s.shake(0.36, 'big')
      s.flash(0.16, '#fffbe0', 0.45)
      cracks(s, 0.2, { ...foeMid, feet: base.y }, { reach: foeMid.w * 0.6, arms: 13, glow: '#ff9a4a' })
      shock(s, 0.24, base, { reach: 230, rings: 3, color: '#fffbe0', lasts: 0.6 })
      range(28).forEach((i) => s.paint(0.2 + luck(i) * 0.16, 0.42, (b, k) => {
        const x = base.x + (luck(i + 7) - 0.5) * reach * 1.7
        b.rect(x, base.y - ease.out(k) * (40 + luck(i + 2) * 90), 2, 5 + luck(i) * 12, i % 3 ? '#ffffff' : '#ff9a4a', 1 - k)
      }))
      // What is left of the charge stays around it
      for (const near of [true, false]) s.paint(0.4, 0.3, (b, k, t) => range(3).forEach((i) => {
        const y = mix(me.y, me.feet - 6 - i * me.h * 0.27, ease.back(k)) + Math.sin(t * 4 + i) * 1.6
        const wide = me.w * (0.64 + (i === 1 ? 0.08 : 0)) * ease.out(k)
        halfHoop(b, { x: me.x, y }, wide, '#e08a3a', { thick: 4, near })
        halfHoop(b, { x: me.x, y: y - 1 }, wide, '#ffe98c', { thick: 2, near })
        const run = (t * 0.9 + i / 3) % 1
        if ((run < 0.5) === near) b.disc(me.x + Math.cos(run * TURN) * wide, y + Math.sin(run * TURN) * wide * 0.3, 3, '#ffffff')
      }), near ? 'front' : 'back', true)
    },
    onHit: (s, at) => {
      lightning(s, 0, 0.2, { x: at.x + 20, y: at.top - 50 }, { x: at.x, y: at.feet }, { thick: 5 })
      s.burst(0, at, rose('star', 6, { count: 24, radius: 52 }), SPARKS)
    },
  }),

  // Everything goes off. Almost everything
  lastOneTruly: scene({
    rise: 940, strike: 620, move: 'stand', dark: 0.7, shot: 110, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      sky(s, 0, 0.4, '#151238', 0.62)
      starfield(s, 0.24, { count: 24 })
      shellsOf(s).forEach((goal, i) => {
        const from = { x: s.me.x + (i - 1.5) * 12, y: s.me.feet - 8 }
        const way = (k: number) => ({ x: mix(from.x, goal.x, ease.in(k)), y: mix(from.y, goal.y, ease.out(k)) })
        const go = 0.08 + i * 0.15
        smoke(s, go, { ...from, y: s.me.feet }, { count: 6, reach: 24, size: 7, lasts: 0.5, rise: 4, layer: 'back' })
        s.paint(go, 0.44, (b, k, t) => trail(b, range(16).map((step) => way(Math.max(0, k - step * 0.026))), t))
        s.thing('rocket', go, 0.44, (k) => {
          const [now, next] = [way(k), way(k + 0.02)]
          return { ...now, size: 1, turn: (Math.atan2(next.y - now.y, next.x - now.x) + Math.PI / 2) / TURN }
        })
      })
    },
    onStrike: (s) => {
      shellsOf(s).forEach((at, i) => {
        firework(s, 0.02 + i * 0.13, at, { reach: 50 + (i % 2) * 18 + i * 4, colors: SHELLS[i % 4], rays: 18 + i * 2, lasts: 0.76 })
        s.shake(0.02 + i * 0.13)
      })
      s.flash(0.41, '#fffbe0', 0.3)
    },
    onShot: (s, at, count) => {
      const from = { x: at.x - s.ahead * 46, y: at.top - 90 }
      s.paint(0, 0.12, (b, k, t) => trail(b, range(9).map((step) => between(from, at, Math.max(0, ease.in(k) - step * 0.05))), t + count))
    },
    onHit: (s, at, count) => {
      firework(s, 0, at, { reach: 58, colors: SHELLS[(count + 1) % 4], rays: 20, lasts: 0.6 })
      s.shake(0)
      if (count === s.foes.length) dud(s)
    },
  }),
}

const drumAt = (s: Kit) => (s.cast.wide ? { x: clearOf(s, s.width / 2, 18), y: s.teamMid.feet - 6, feet: s.teamMid.feet - 6 } : { x: s.width / 2, y: 0, feet: mix(s.teamMid.top, s.foeMid.feet, 0.5) + 30 })
const shellsOf = (s: Kit) => range(4).map((i) => ({ x: s.foeMid.x + (i - 1.5) * Math.max(38, s.foeMid.w * 0.27), y: Math.max(24, s.foeMid.top - 2) + (i % 2) * 20 }))

function domeOfLight(b: Brush, { x, y }: Point, reach: number, alpha: number) {
  if (reach < 3) return
  const half = (size: number) => [...range(21).map((i) => ({ x: x - Math.cos((i / 20) * Math.PI) * size, y: y - Math.sin((i / 20) * Math.PI) * size })), ...range(21).map((i) => ({ x: x + Math.cos((i / 20) * Math.PI) * size, y: y + Math.sin((i / 20) * Math.PI) * size * 0.2 }))]
  b.poly(half(reach), '#ff9a4a', alpha * 0.6)
  for (const [size, color, thick] of [[0.94, '#ffb84a', 0.5], [0.82, '#ffd84a', 0.5], [0.66, '#ffe98c', 0.5], [0.48, '#fffbe0', 0.6], [0.28, '#ffffff', 0.7]] as const) b.poly(half(reach * size), color, alpha * thick)
  const rim = range(25).map((i) => ({ x: x - Math.cos((i / 24) * Math.PI) * reach, y: y - Math.sin((i / 24) * Math.PI) * reach }))
  b.stroke(rim, '#ffffff', 4, 4, alpha)
  // Ribs, so that it is round
  for (const share of [-0.62, -0.24, 0.24, 0.62]) b.stroke(range(15).map((i) => ({ x: x + Math.cos((i / 14) * Math.PI * 0.5) * reach * share, y: y - Math.sin((i / 14) * Math.PI * 0.5) * reach })), '#ffffff', 1, 1, alpha * 0.8)
  for (const up of [0.36, 0.7]) halfHoop(b, { x, y: y - reach * up }, reach * Math.sqrt(1 - up * up), '#ffffff', { thick: 1, alpha: alpha * 0.8, squash: 0.2 })
}

// Falls on its nose, stays there, and has not finished yet
function dud(s: Kit) {
  const spot = s.cast.wide ? { x: s.foeMid.x - s.ahead * (s.foeMid.w / 2 + 16), y: s.foeMid.feet + 10 } : { x: s.foeMid.x, y: s.foeMid.feet + 20 }
  const lean = s.ahead * 0.045
  s.thing('rocket', 0.04, 0.24, (k) => ({ x: spot.x - s.ahead * 50 * (1 - k), y: mix(-40, spot.y - 20, ease.in(k)), turn: 0.5 + lean + (1 - k) * s.ahead * -0.3 }))
  s.paint(0.28, 0.34, (b, k, t) => {
    b.ctx.save()
    b.ctx.beginPath()
    b.ctx.rect(0, 0, s.width, Math.round(spot.y))
    b.ctx.clip()
    b.thing('rocket', { x: spot.x, y: spot.y - 20, turn: 0.5 + lean + Math.sin(k * 26) * 0.012 * (1 - k) })
    b.ctx.restore()
    b.disc(spot.x, spot.y, 10, '#4a3a44', 1, 0.3)
    const pulse = 0.5 + 0.5 * Math.sin(t * 7)
    const fuse = { x: spot.x - s.ahead * 3, y: spot.y - 45 }
    b.glow(fuse.x, fuse.y + 14, 20 + pulse * 10, '#ff9a4a', 0.3)
    b.disc(fuse.x, fuse.y, 2 + pulse, '#fffbe0')
    range(5).forEach((i) => b.rect(fuse.x + (luck(i + Math.floor(t * 12)) - 0.5) * 16, fuse.y - luck(i * 3 + Math.floor(t * 12)) * 12, 1 + (i % 2), 1 + (i % 2), SPARKS[i % 3]!))
  }, 'front', true)
  s.shake(0.28)
  shock(s, 0.28, { x: spot.x, y: spot.y, feet: spot.y }, { reach: 34, rings: 1, color: '#fff3dc' })
  smoke(s, 0.28, spot, { count: 7, reach: 22, size: 6, colors: ['#e8d0a8', '#c9a878', '#8a7a68'], lasts: 0.4, rise: 6 })
}
