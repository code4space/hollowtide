import type { Point } from '../../elements'
import { drift, geyser, gust, rose, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { cracks, lightning, sea, shock } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { between2, breaker, memory, pointing, tone, WATER } from './shore-pieces'

const TURN = Math.PI * 2
const LOVE = ['#ff5f8f', '#ffffff', '#ffc4d6'] as const
const WIND = ['#a9dcd6', '#ffffff', '#4fae9a'] as const
const BRASS = ['#ffd84a', '#fffbe0', '#e0a63c'] as const

const HEART = (share: number): Point => {
  const a = share * TURN
  return { x: Math.sin(a) ** 3, y: -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 }
}
const LETTERS = 22
// Even steps along the outline
const STEPS = (() => {
  const line = range(241).map((i) => HEART(i / 240))
  const far = line.map((_, i) => line.slice(1, i + 1).reduce((sum, { x, y }, j) => sum + Math.hypot(x - line[j]!.x, y - line[j]!.y), 0))
  return range(LETTERS).map((i) => line[far.findIndex((one) => one >= ((i + 0.5) / LETTERS) * far.at(-1)!)]!)
})()
const inHeart = (s: Kit, i: number): Point => {
  const size = Math.min(56, s.width * 0.36)
  const { x, y } = STEPS[i]!
  return { x: s.width / 2 + x * size, y: size + (s.cast.wide ? 16 : 38) + y * size * 0.92 }
}
// Letter by letter: every foe first, then every friend
const reader = (s: Kit, i: number) => {
  const order = range(LETTERS).sort((a, b) => Math.abs(inHeart(s, a).x - s.foeMid.x) - Math.abs(inHeart(s, b).x - s.foeMid.x))
  const [foe, friend] = [order.indexOf(i), order.length - 1 - order.indexOf(i)]
  return { foe: s.foes[foe], friend: foe < s.foes.length ? undefined : s.team[friend] }
}

// Which way the vane looks for each gust, east first and then against the sun
const GUSTS = [4, 1, 7, 2, 5, 0] as const
const compass = (frame: number): Point => ({ x: Math.cos((frame / 8) * TURN), y: -Math.sin((frame / 8) * TURN) * 0.7 })
const facing = memory(() => ({ frame: null as number | null }))
function blow(s: Kit, at: Point, frame: number, strength = 1) {
  const from = compass(frame)
  const [start, end] = [{ x: at.x + from.x * 190, y: at.y + from.y * 190 }, { x: at.x - from.x * 70, y: at.y - from.y * 70 }]
  const side = { x: -from.y, y: from.x }
  const long = Math.hypot(side.x, side.y) || 1
  const spot = (share: number, off: number): Point => {
    const { x, y } = between(start, end, share)
    const curl = off + Math.sin(share * 6) * 5
    return { x: x + (side.x / long) * curl, y: y + (side.y / long) * curl }
  }
  s.paint(0, 0.3, (b, k) => {
    const [head, tail] = [ease.out(span(k, 0, 0.62)), ease.in(span(k, 0.3, 1))]
    if (head - tail < 0.05) return
    // A gust with the head of an arrow
    const arrow = (size: number, color: string) => {
      const [neck, half] = [Math.max(tail, head - 0.13), 9 * size * strength * (1 - span(k, 0.6, 1) * 0.7)]
      const shaft = range(6).map((j) => mix(tail, neck, j / 5))
      b.poly([...shaft.map((share, j) => spot(share, -half * (j / 5) * 0.8)), spot(neck, -half * 2), spot(head, 0), spot(neck, half * 2), ...shaft.map((share, j) => spot(share, half * (j / 5) * 0.8)).reverse()], color)
    }
    arrow(1.3, WIND[2])
    arrow(1, WIND[0])
    arrow(0.5, WIND[1])
    for (const off of [-22, 21]) b.stroke(range(7).map((j) => spot(mix(tail, head * 0.9, j / 6), off * strength)), WIND[1], 1, 3, 1 - span(k, 0.7, 1))
  })
}

// On a narrow stage it rings in the gap between two of them
const buoy = (s: Kit) => ({ ...between2(s), ...(s.cast.wide ? {} : { x: s.width * 0.34 }) })

export const SHORE_POST: Record<string, UltimateScene> = {
  // Letters make a heart, and the heart knows every address
  everyLetter: scene({
    rise: 1060, strike: 640, move: 'stand', dark: 0.45, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.05 } },
    onRise: (s) => {
      range(LETTERS).forEach((i) => {
        const goal = inHeart(s, i)
        s.thing('envelope', 0.04 + i * 0.018, 1.04 - i * 0.018, (_, t) => {
          const share = ease.both(span(t, 0, 0.5))
          const loop = Math.sin(share * Math.PI) * 34
          const spot = between({ x: s.me.x, y: s.me.y }, goal, share, 20)
          return { x: spot.x + Math.sin(share * 7 + i) * loop, y: spot.y + Math.sin(t * 4 + i * 0.8) * 1.6, size: 0.4 + 0.6 * span(share, 0, 0.4), frame: share < 1 ? Math.floor(t * 14 + i) % 4 : 1, turn: Math.sin(t * 9 + i) * 0.04 * (1 - share) }
        })
      })
      s.paint(0.5, 0.96, (b, _, t) => b.glow(s.width / 2, Math.min(s.height * 0.4, 72), 30 + ease.out(Math.min(1, t * 2)) * 56, '#ff5f8f', 0.42 * Math.min(1, t * 3) * (1 - span(t, 0.56, 0.96))), 'floor')
      s.burst(0.1, s.me, twinkle('star', { count: 10 }), LOVE)
    },
    onStrike: (s) => {
      s.flash(0.02, '#ffc4d6', 0.32)
      range(LETTERS).forEach((i) => {
        const home = inHeart(s, i)
        const { foe, friend } = reader(s, i)
        if (foe) {
          const aim = { x: foe.x - s.ahead * 4, y: foe.y - 4 }
          const [starts, turn] = [0.1 + (i % 3) * 0.05, pointing(home, aim)]
          s.thing('heartArrow', 0, starts, (k) => ({ ...home, turn: turn - (1 - ease.out(k)) * 0.5, size: 0.5 + ease.back(k) * 0.5 }))
          s.thing('heartArrow', starts, 0.26, (k) => ({ ...between(home, aim, ease.in(k)), turn }))
          s.paint(starts, 0.32, (b, k) => b.stroke([between(home, aim, ease.in(span(k, 0.3, 1))), between(home, aim, ease.in(Math.min(1, k * 1.2)))], '#ffc4d6', 1, 4, 1 - span(k, 0.8, 1)))
          s.burst(starts + 0.26, foe, rose('petal', 5, { count: 24, size: 2, radius: 46 }), LOVE)
          s.shake(starts + 0.26)
          s.thing('heart', starts + 0.28, 0.3, (k, t) => ({ x: foe.x - s.ahead * foe.w * 0.4, y: foe.top + 16 + Math.sin(t * 4) * 1.6, size: ease.back(k) * (1 + Math.max(0, Math.sin(t * 9)) * 0.14), frame: 1 }), 'front', true)
        } else if (friend) {
          s.thing('envelope', 0, 0.54, (k, t) => ({ x: mix(home.x, friend.x, ease.both(k)) + Math.sin(t * 13) * 13 * (1 - k), y: mix(home.y, friend.y - 10, ease.in(k) * 0.5 + k * 0.5), turn: Math.sin(t * 13) * 0.07 * (1 - k), frame: 1 }))
          s.paint(0.54, 0.4, (b, k) => b.glow(friend.x, friend.y, 20 + k * 26, '#ff9ec4', 0.42 * Math.sin(k * Math.PI)), 'back')
          range(3).forEach((j) => s.thing('heart', 0.54 + j * 0.07, 0.62, (k) => ({ x: friend.x + (j - 1) * 17 + Math.sin(k * 7 + j) * 3, y: friend.y - 8 - ease.out(k) * 38, size: ease.back(span(k, 0, 0.3)) * (1 - ease.in(span(k, 0.7, 1))), frame: j })))
        } else s.thing('heart', 0, 0.44, (k) => ({ x: home.x + (home.x - s.width / 2) * k * 0.5, y: home.y - ease.out(k) * 16, size: (1 - ease.in(k)) * 0.9, frame: i % 3 }), 'back')
      })
      s.burst(0.54, s.team, drift('petal', { count: 10 }), LOVE)
    },
  }),

  // Every wind there is, and one bird that tells them where to go
  allPoints: scene({
    rise: 1040, strike: 280, move: 'stand', dark: 0.5, shot: 110, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      const gap = between2(s)
      const spot = { ...gap, x: gap.x + (s.cast.wide ? s.ahead * 16 : 0) }
      s.paint(0, 0.5, (b, k) => {
        const reach = ease.out(k) * Math.min(150, s.width * 0.46)
        const tip = (i: number, far: number) => ({ x: spot.x + Math.cos((i / 16) * TURN) * far, y: spot.feet + 4 + Math.sin((i / 16) * TURN) * far * 0.26 })
        b.disc(spot.x, spot.feet + 4, reach * 0.8, '#1d3a44', 0.4, 0.26)
        b.hoop(spot.x, spot.feet + 4, reach * 0.8, '#4fae9a', 3, 0.9, 0.26)
        for (const [step, far, color] of [[2, 0.66, '#4fae9a'], [4, 1, '#e0a63c']] as const) for (let i = step === 2 ? 2 : 0; i < 16; i += 4) {
          b.poly([tip(i, reach * far), tip(i + 2, reach * 0.16), { x: spot.x, y: spot.feet + 4 }, tip(i - 2, reach * 0.16)], color, 0.95)
        }
      }, 'floor', true)
      s.thing('weathervane', 0.16, 0.34, (k, t) => ({
        x: spot.x, y: spot.feet + 8 + (1 - ease.out(k)) * 30, foot: true, tall: Math.max(0.05, ease.back(k)), wide: 0.7 + 0.3 * k,
        // Fast, then slower, then where the wind is
        frame: facing(s).frame ?? Math.floor(26 * ease.out(Math.min(1, t / 1.5))) % 8,
      }), 'back', true)
      s.shake(0.3)
      range(22).forEach((i) => s.paint(0.3 + luck(i) * 0.5, 0.42, (b, k) => {
        const angle = luck(i + 5) * TURN + k * 2.6
        const reach = 40 + luck(i) * 90
        const arc = range(6).map((j) => ({ x: spot.x + Math.cos(angle + j * 0.12) * reach, y: spot.feet - 40 + Math.sin(angle + j * 0.12) * reach * 0.4 }))
        b.stroke(arc, i % 2 ? WIND[1] : WIND[0], 1, 3, Math.sin(k * Math.PI))
      }))
    },
    onShot: (s, at, count) => {
      const last = count >= GUSTS.length
      facing(s).frame = GUSTS[(count - 1) % GUSTS.length]!
      if (last) range(8).forEach((frame) => blow(s, s.foeMid, frame, 1.5))
      else blow(s, at, facing(s).frame!)
    },
    onHit: (s, at, count) => {
      s.burst(0, at, rose('streak', 4, { count: 16, radius: 40 }), WIND)
      if (count < GUSTS.length) return s.shake(0)
      s.shake(0, 'big')
      s.flash(0, '#e8fbf6', 0.4)
      shock(s, 0, s.foeMid, { reach: 180, rings: 3, color: '#dff3ef', squash: 0.4, layer: 'front' })
      s.burst(0.02, s.foes, gust('feather', { count: 26 }), ['#ffffff', '#a9dcd6', '#d9824a'])
    },
  }),

  // The bell rings, and there is a ring for everybody
  nobodySinks: scene({
    rise: 1060, strike: 780, move: 'sing', dark: 0.45, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.06 } },
    onRise: (s) => {
      const spot = buoy(s)
      const level = spot.feet - 8
      sea(s, 0, 0.4, (k) => mix(s.height + 8, level, ease.out(k)), { colors: WATER })
      const heavy = (t: number) => Math.sin(t * 9.4)
      s.thing('buoyBell', 0.08, 0.34, (k, t) => ({
        x: spot.x, y: spot.feet + (s.cast.wide ? 14 : 4) + (1 - ease.back(k)) * 100 + Math.sin(t * 3) * 1.5, foot: true, turn: heavy(t) * 0.035,
        frame: [0, 1, 2][Math.round(1 + heavy(t - 0.08) * 1.2)] ?? 1,
      }), 'back', true)
      s.burst(0.2, { x: spot.x, y: spot.feet - 20 }, geyser('drop', { count: 26, radius: 30 }), WATER)
      // Three strokes, each louder
      ;[0.36, 0.64, 0.92].forEach((when, i) => {
        tone(s, when, { x: spot.x, y: spot.feet - 48 }, { rings: 2, reach: 70 + i * 60, lasts: 0.44, color: BRASS[i % 2]!, thick: 4 })
        s.shake(when)
      })
    },
    onStrike: (s) => {
      const spot = buoy(s)
      s.team.forEach((one, i) => {
        const wide = (one.w + 24) / 75
        const waist = one.feet - one.h * 0.32
        const fall = (k: number) => mix(one.top - 120, waist, ease.in(Math.min(1, k)))
        const bounce = (t: number) => Math.max(0, Math.sin(span(t, 0.24, 0.44) * Math.PI)) * 7
        for (const [frame, layer] of [[0, 'back'], [1, 'front']] as const) {
          s.thing('lifebuoy', i * 0.09, 0.24, (k, t) => ({ x: one.x, y: fall(k) - bounce(t) + (k === 1 ? Math.sin(t * 3 + i) : 0), wide, frame, turn: (1 - k) * 0.06 * (i % 2 ? 1 : -1) }), layer, true)
        }
        s.burst(0.24 + i * 0.09, { x: one.x, y: one.feet - 26 }, geyser('drop', { count: 12, radius: 28 }), WATER)
        shock(s, 0.24 + i * 0.09, { x: one.x, y: one.feet, feet: one.feet + 4 }, { reach: one.w * 0.9, rings: 1, color: '#dff3ff' })
      })
      tone(s, 0.26, { x: spot.x, y: spot.feet - 48 }, { rings: 5, reach: Math.max(s.width, s.height) * 0.6, gap: 0.07, lasts: 0.55, color: BRASS[0], thick: 4 })
      s.shake(0.28)
      const off = s.ahead * (s.cast.wide ? s.foeMid.w * 0.5 + 120 : s.width)
      breaker(s, 0.3, 0.7, { x: (k) => mix(s.cast.wide ? spot.x - s.ahead * 10 : s.width / 2 - s.ahead * s.width * 0.8, s.foeMid.x + off, k), high: (k) => 66 * Math.sin(Math.min(1, 0.12 + k) * Math.PI) ** 0.7, feet: s.foeMid.feet + 14, curl: (k) => span(k, 0.1, 0.5) * 0.8 })
      s.foes.forEach((foe, i) => lightning(s, 0.5 + i * 0.08, 0.26, { x: spot.x, y: spot.feet - 80 }, foe, { colors: ['#ffd84a', '#ffffff', '#c98a1a'], thick: 4, bend: 12 }))
      s.shake(0.62, 'big')
      s.flash(0.62, '#fffbe0', 0.4)
    },
    onHit: (s, at) => {
      s.burst(0, at, [rose('star', 5, { count: 20, radius: 44 }), geyser('drop', { count: 10 })], ['#ffd84a', '#ffffff', '#3f9be8'])
      cracks(s, 0, { ...at, feet: at.feet + 4 }, { reach: 34, arms: 6, color: '#e0a63c', stays: false })
    },
  }),
}
