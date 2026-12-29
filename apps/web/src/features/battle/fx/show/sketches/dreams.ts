import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { drift, geyser, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, shine, shock } from '../pieces'
import { carry, dare, over, type Sketch } from './shared'

const TURN = Math.PI * 2
const [WAX, WICK, LINE] = ['#fff4e0', '#4a3340', '#f4ead2']
const FIRE = ['#ff8a2e', '#ffd84a', '#fffbe0'] as const
const GLASS = ['#a8ecca', '#eafff4', '#3f9a7c'] as const
const CURRENT = ['#7fe6ff', '#ffffff', '#2f8fc4'] as const
const BRASS = ['#ecb545', '#fff5dc', '#9a6a2c'] as const

export const flame = (b: Brush, { x, y }: Point, t: number, size = 1) => {
  const lick = Math.round(Math.sin(t * 40) * 1.5)
  b.disc(x, y - 3 * size, 5 * size, FIRE[0])
  b.poly([{ x: x - 5 * size, y: y - 4 * size }, { x: x + lick, y: y - 15 * size }, { x: x + 5 * size, y: y - 4 * size }], FIRE[0])
  b.disc(x, y - 2 * size, 3 * size, FIRE[1])
  b.disc(x, y - size, 1.6 * size, FIRE[2])
}
// Lies level and gets shorter from both sides
function candle(b: Brush, at: Point, half: number, tilt: number, t: number) {
  const end = (way: number, far: number) => ({ x: at.x + Math.cos(tilt) * far * way, y: at.y + Math.sin(tilt) * far * way })
  b.stroke([end(-1, half + 5), end(1, half + 5)], WICK, 2)
  b.stroke([end(-1, half), end(1, half)], '#c9ab8e', 10)
  b.stroke([end(-1, half), end(1, half)], WAX, 8)
  for (const way of [-1, 1]) flame(b, end(way, half + 7), t + way)
}

// Red below, white above, and a pin through both
function float(b: Brush, { x, y }: Point) {
  b.rect(x - 1, y - 16, 3, 32, '#2c3560')
  b.disc(x, y, 10, '#2c3560')
  b.disc(x, y, 9, '#fff8ea')
  range(9).forEach((row) => { const half = Math.round(Math.sqrt(81 - row ** 2)); b.rect(x - half, y + row, half * 2, 1, '#dc3b3f') })
  b.rect(x - 5, y - 6, 3, 3, '#ffffff')
}
const cord = (b: Brush, path: Point[], alpha = 1) => {
  b.stroke(path, '#4d5a86', 4, 4, alpha)
  b.stroke(path, LINE, 2, 2, alpha)
}

const dialTip = (at: Point, turn: number, far: number): Point => ({ x: at.x + Math.sin(turn * TURN) * far, y: at.y - Math.cos(turn * TURN) * far })
function dial(b: Brush, at: Point, size: number, minute: number, hour: number, alpha: number) {
  b.disc(at.x, at.y, size + 3, BRASS[2], alpha)
  b.disc(at.x, at.y, size + 1, BRASS[0], alpha)
  b.disc(at.x, at.y, size - 2, BRASS[1], alpha)
  range(12).forEach((i) => { const { x, y } = dialTip(at, i / 12, size - 6); b.rect(x - 1, y - 1, i % 3 ? 2 : 3, i % 3 ? 2 : 3, '#7a4a34', alpha) })
  b.stroke([at, dialTip(at, hour, size * 0.45)], '#3c2a35', 4, 3, alpha)
  b.stroke([at, dialTip(at, minute, size * 0.78)], '#3c2a35', 3, 2, alpha)
  b.disc(at.x, at.y, 2, BRASS[0], alpha)
}

const mouthOf = ({ me, ahead }: Kit): Point => ({ x: me.x + ahead * me.w * 0.3, y: me.y - me.h * 0.08 })
const sagging = (a: Point, z: Point, sag: number) => range(15).map((i) => between(a, z, i / 14, sag))

export const steam = (b: Brush, { x, y }: Point, t: number, tall: number, alpha: number) =>
  range(2).forEach((n) => b.stroke(range(7).map((i) => ({ x: x + (n * 2 - 1) * 4 + Math.sin(i * 0.9 - t * 9 + n) * 3, y: y - i * tall })), '#fff6dd', 3, 1, alpha))

const INK = ['#141c4a', '#2d3f8f', '#79b3ec'] as const
// One throw of ink, and what runs down from it
function blot(b: Brush, { x, y }: Point, size: number, seed: number, run: number, alpha: number) {
  range(9).forEach((i) => {
    const [angle, far] = [(i / 9) * TURN + seed, size * (0.62 + luck(seed * 7 + i) * 0.5)]
    b.disc(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8, size * (0.2 + luck(seed + i * 3) * 0.2), INK[0], alpha)
  })
  range(4).forEach((i) => {
    const [at, long] = [x + (i - 1.5) * size * 0.42, size * (0.6 + luck(seed + i) * 1.1) * run]
    b.stroke([{ x: at, y }, { x: at, y: y + size * 0.5 + long }], INK[0], 4, 3, alpha)
    b.disc(at, y + size * 0.5 + long, 3, INK[0], alpha)
  })
  b.disc(x, y, size * 0.8, INK[0], alpha, 0.85)
  b.disc(x - size * 0.3, y - size * 0.3, size * 0.16, INK[2], alpha)
}

const farBehind = (s: Kit, foe: Body) => foe.x + s.ahead * 34

export const DREAM_SKILLS: Record<string, Sketch> = {
  // Along a counter nobody sees, and it stops where you sit
  potOfTheDay: (s) => {
    const seat = { x: s.target.x + s.ahead * 4, y: s.target.feet + 3 }
    const own = s.target.id === s.me.id
    const from = own ? { x: seat.x - s.ahead * 84, y: seat.y } : { x: s.me.x + Math.sign(seat.x - s.me.x || 1) * 10, y: s.me.feet + 3 }
    const at = (k: number) => between(from, seat, ease.out(k))
    s.paint(0.1, 0.5, (b, k, t) => {
      const [head, tail] = [at(span(t, 0, 0.32)), at(span(t, 0.1, 0.44))]
      b.stroke([tail, head], '#ffd84a', 1, 5, 0.6 * (1 - k))
      b.stroke([tail, head], '#fff6dd', 1, 2, 1 - k)
    }, 'back')
    s.paint(0.1, 0.76, (b, _, t) => {
      const [go, stop] = [span(t, 0, 0.32), span(t, 0.3, 0.44)]
      const bowl = at(go)
      const fade = 1 - span(t, 0.66, 0.76)
      range(4).forEach((i) => go < 1 && b.disc(at(Math.max(0, go - 0.09 * (i + 1))).x, bowl.y - 14 - i * 2, 4 - i * 0.7, '#fff6dd', 0.5 - i * 0.1))
      b.thing('soupBowl', { x: bowl.x, y: bowl.y, foot: true, frame: 1, turn: Math.sin(stop * Math.PI) * 0.04 * Math.sign(seat.x - from.x), alpha: fade })
      if (go === 1) steam(b, { x: bowl.x, y: bowl.y - 16 }, t, 6 * ease.out(span(t, 0.32, 0.6)), 0.85 * fade)
    })
    shine(s, 0.42, 0.46, s.target, { rays: 9, reach: 62, color: '#ffe27a', alpha: 0.42 })
    s.burst(0.42, s.target, [geyser('plus', { count: 10 }), twinkle('star', { count: 6 })], ['#9be15d', '#fff6dd', '#ffd84a'])
    // Whatever it hits next will know what was in it
    s.paint(0.5, 0.42, (b, k, t) => {
      const spot = { x: s.target.x, y: Math.max(26, s.target.top - 6) }
      b.glow(spot.x, spot.y - 6, 22, FIRE[0], 0.5 * (1 - k))
      if (k < 0.86) flame(b, spot, t, 1.5 * ease.back(span(k, 0, 0.3)) * (1 - span(k, 0.7, 1)) + 0.2)
    })
  },
  // Nobody looks in, nobody looks out
  inkTheWindows: (s) => {
    const mouth = mouthOf(s)
    s.foes.forEach((foe, i) => {
      const lands = 0.26 + i * 0.07
      const [half, tall] = [Math.max(24, foe.w * 0.5), Math.max(26, foe.h * 0.46)]
      const y = foe.y - 2
      s.paint(0.02 + i * 0.03, 0.96 - i * 0.03, (b, k, t) => {
        const open = ease.back(span(t, 0, 0.16))
        if (open < 0.1) return
        const [w, h] = [half * open, tall * open]
        const [dark, fade] = [span(t, lands - 0.02, lands + 0.12), 1 - span(k, 0.84, 1)]
        b.rect(foe.x - w, y - h, w * 2, h * 2, FIRE[1], 0.28 * (1 - dark) * fade)
        b.rect(foe.x - w, y - h, w * 2, h * 2, INK[1], 0.42 * dark * fade)
        for (const way of [-1, 0, 1]) {
          b.rect(foe.x + way * w - 2, y - h, 5, h * 2, '#4a2a24', fade)
          b.rect(foe.x + way * w - 1, y - h, 2, h * 2, '#bb7a48', fade)
          b.rect(foe.x - w, y + way * h - 2, w * 2 + 2, 5, '#4a2a24', fade)
          b.rect(foe.x - w, y + way * h - 1, w * 2, 2, '#bb7a48', fade)
        }
        b.rect(foe.x - w - 5, y + h, w * 2 + 11, 5, '#6d3d28', fade)
      })
      s.paint(0.1 + i * 0.07, lands - 0.1 - i * 0.07, (b, k) => {
        const spot = between(mouth, { x: foe.x, y }, k, 44)
        const back = between(mouth, { x: foe.x, y }, Math.max(0, k - 0.12), 44)
        b.stroke([back, spot], INK[0], 2, 9)
        b.disc(spot.x, spot.y, 7, INK[0])
        range(3).forEach((n) => b.disc(back.x - s.ahead * n * 6, back.y + (luck(n + i) - 0.5) * 12, 2, INK[0]))
        b.disc(spot.x - 2, spot.y - 3, 2, INK[2])
      })
      s.paint(lands, 0.98 - lands, (b, k, t) => {
        const fade = 1 - span(k, 0.8, 1)
        const grown = ease.back(span(t, 0, 0.12))
        blot(b, { x: foe.x - half * 0.42, y: y - tall * 0.4 }, half * 0.5 * grown, i + 1, ease.out(span(t, 0.1, 0.6)), fade)
        if (t > 0.05) blot(b, { x: foe.x + half * 0.46, y: y + tall * 0.12 }, half * 0.42 * ease.back(span(t, 0.05, 0.18)), i + 4, ease.out(span(t, 0.18, 0.66)), fade)
      })
      s.burst(lands, { x: foe.x, y }, rose('drop', 6, { count: 16, size: 2, radius: 40 }), INK)
    })
    s.shake(0.27)
    // And over here they only see a wet spot
    s.team.forEach((mate, i) => s.paint(0.42 + i * 0.05, 0.44, (b, k) => {
      b.disc(mate.x, mate.feet + 2, mate.w * 0.5 * ease.out(k), INK[1], 0.55 * (1 - k), 0.26)
      b.hoop(mate.x, mate.feet + 2, 8 + mate.w * 0.5 * ease.out(k), INK[2], 3, 1 - k, 0.28)
    }, 'back'))
  },

  // Two flames, one candle, and they meet in the middle
  bothEnds: (s) => {
    carry(s, s.me, s.target, (at, k, b) => candle(b, at, 24, s.ahead * k * TURN * 0.5, k), { lasts: 0.18, arc: 34 })
    s.paint(0.18, 0.4, (b, k, t) => candle(b, { x: s.target.x, y: s.target.y }, mix(40, 1, ease.in(span(k, 0, 0.8))), 0, t))
    s.paint(0.18, 0.4, (b, k) => b.glow(s.target.x, s.target.y, 30 + k * 26, FIRE[0], 0.4), 'back')
    s.burst(0.48, s.target, [rose('flame', 5, { count: 24, size: 2 }), twinkle('dot', { count: 10, size: 2 })], FIRE)
  },
  // One lamp on, everybody else may sleep
  nightShift: (s) => {
    s.paint(0, 0.62, (b, k) => b.wash('#10123a', 0.62 * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.5), 'floor')
    s.team.forEach((mate, i) => s.paint(0.02 + i * 0.04, 0.34, (b, k) => {
      const y = mix(mate.feet, mate.top - 6, ease.out(k))
      b.hoop(mate.x, y, mate.w * 0.42, FIRE[2], 2, 1 - span(k, 0.7, 1), 0.3)
      b.disc(mate.x, y, mate.w * 0.4, FIRE[1], 0.2 * (1 - k), 0.3)
    }))
    s.paint(0.2, 0.42, (b, k, t) => {
      const lamp = { x: s.target.x - s.ahead * 16, y: Math.max(12, s.target.top - 34) }
      const blink = t > 0.05 && t < 0.09 ? 0.15 : 1
      const fade = blink * (1 - span(k, 0.75, 1))
      b.ray(lamp, { x: s.target.x, y: s.target.feet + 3 }, 6, 40, FIRE[1], 0.5 * fade)
      b.ray(lamp, { x: s.target.x, y: s.target.feet + 3 }, 3, 24, '#ffffff', 0.5 * fade)
      b.disc(s.target.x, s.target.feet + 3, 40, FIRE[2], 0.5 * fade, 0.24)
      b.poly([{ x: lamp.x - 5, y: lamp.y - 10 }, { x: lamp.x + 5, y: lamp.y - 10 }, { x: lamp.x + 15, y: lamp.y + 3 }, { x: lamp.x - 15, y: lamp.y + 3 }], '#2f7a5a')
      b.rect(lamp.x - 15, lamp.y + 2, 30, 3, '#e2a53c')
      b.rect(lamp.x - 1, 0, 2, lamp.y - 10, '#1b1433')
    })
    s.burst(0.36, s.target, rose('star', 6, { count: 24, radius: 44 }), FIRE)
  },

  // In, in, in, and hold it
  bigBreath: (s) => {
    range(14).forEach((i) => s.paint(luck(i) * 0.16, 0.2, (b, k) => {
      const angle = (i / 14) * TURN
      const spot = (far: number) => ({ x: s.me.x + Math.cos(angle) * far, y: s.me.y + Math.sin(angle) * far * 0.8 })
      b.stroke([spot(mix(96, 26, ease.in(k))), spot(mix(74, 20, ease.in(k)))], i % 2 ? GLASS[1] : GLASS[0], 1, 3, k)
    }))
    s.paint(0.06, 0.62, (b, k, t) => {
      const wide = (s.me.w / 2) * mix(0.8, 1.5, ease.back(span(k, 0, 0.5))) + Math.sin(t * 34) * span(k, 0.5, 0.8)
      const alpha = 1 - span(k, 0.8, 1)
      b.disc(s.me.x, s.me.y, wide, GLASS[0], 0.34 * alpha)
      b.hoop(s.me.x, s.me.y, wide + 1, GLASS[2], 3, alpha)
      b.hoop(s.me.x, s.me.y, wide - 1, GLASS[1], 2, alpha)
      b.stroke(range(6).map((i) => ({ x: s.me.x - Math.cos(0.3 + i * 0.17) * wide * 0.74, y: s.me.y - Math.sin(0.3 + i * 0.17) * wide * 0.74 })), '#ffffff', 4, 2, alpha)
    })
    dare(s, GLASS[0])
  },
  // And out
  letItGo: (s) => {
    const mouth = mouthOf(s)
    s.paint(0, 0.14, (b, k) => b.hoop(s.me.x, s.me.y, (s.me.w / 2) * mix(1.4, 0.7, ease.in(k)), GLASS[1], 4, 1 - k * 0.5))
    const goal = { x: s.target.x + s.ahead * 22, y: s.target.y }
    const long = Math.hypot(goal.x - mouth.x, goal.y - mouth.y) || 1
    const across = { x: -(goal.y - mouth.y) / long, y: (goal.x - mouth.x) / long }
    s.paint(0.06, 0.62, (b, k, t) => {
      const [head, tail] = [ease.out(span(k, 0, 0.42)), ease.in(span(k, 0.5, 1))]
      if (head - tail < 0.03) return
      // One long breath, hottest in the middle
      for (const [wide, color, alpha] of [[1, '#ff5a2a', 0.5], [0.76, FIRE[0], 0.8], [0.5, FIRE[1], 0.9], [0.22, FIRE[2], 1]] as const) {
        const edge = (way: number) => range(15).map((i) => {
          const share = mix(tail, head, i / 14)
          const at = between(mouth, goal, share)
          const half = way * wide * ((5 + share * 34) * (i === 14 ? 0.6 : 1) + Math.sin(share * 17 - t * 34 + way) * (2 + share * 5))
          return { x: at.x + across.x * half, y: at.y + across.y * half }
        })
        b.poly([...edge(1), ...edge(-1).reverse()], color, alpha)
      }
    })
    s.burst(0.3, s.target, geyser('flame', { count: 16, size: 2, radius: 26 }), FIRE)
    s.foes.filter(({ id }) => id !== s.target.id).forEach((foe, i) => carry(s, s.target, foe, ({ x, y }, k, b) => { b.disc(x, y, 7 * (1 - k * 0.4), FIRE[0]); b.disc(x, y, 4 * (1 - k * 0.4), FIRE[1]) }, { start: 0.36 + i * 0.04, lasts: 0.2, arc: 24 }))
    // Whatever was left of the barrier
    s.burst(0.06, s.me, twinkle('crystal', { count: 9 }), GLASS)
    s.shake(0.34)
  },

  // Out it goes, and round, and off to the back with you
  castOff: (s) => {
    const { target } = s
    const from = { x: s.me.x, y: s.me.top + 8 }
    s.paint(0, 0.2, (b, k) => {
      const tip = between(from, over(target, -6), ease.out(k), 56)
      cord(b, range(13).map((i) => between(from, tip, i / 12, 30 * k)))
      float(b, tip)
    })
    s.paint(0.2, 0.46, (b, k, t) => {
      const pull = 24 * ease.out(span(k, 0.2, 0.7)) * s.ahead
      const alpha = 1 - span(k, 0.8, 1)
      cord(b, sagging(from, { x: target.x + pull - s.ahead * target.w * 0.36, y: target.y }, -10 + Math.sin(t * 50) * 5 * (1 - k)), alpha)
      range(3).forEach((i) => {
        const wide = target.w * 0.46 * ease.back(span(k, i * 0.06, 0.3 + i * 0.06))
        b.hoop(target.x + pull, target.y - 12 + i * 13, wide + 1, '#4d5a86', 5, alpha, 0.3)
        b.hoop(target.x + pull, target.y - 12 + i * 13, wide, i === 1 ? CURRENT[0] : LINE, 3, alpha, 0.3)
      })
      if (alpha > 0.4) float(b, { x: target.x + pull, y: Math.max(18, target.top - 8 + Math.sin(t * 16) * 3) })
      // To the end of the queue
      range(3).forEach((i) => {
        const x = farBehind(s, target) + s.ahead * (i * 11 + k * 14)
        const [shown, sign] = [alpha * span(k, 0.2 + i * 0.1, 0.4 + i * 0.1), [{ x: x - s.ahead * 7, y: target.y - 11 }, { x, y: target.y }, { x: x - s.ahead * 7, y: target.y + 11 }]]
        b.stroke(sign, '#4d8fb5', 6, 6, shown)
        b.stroke(sign, '#ffffff', 3, 3, shown)
      })
    })
    s.echo(0.28, 0.34, (k) => ({ x: target.x + s.ahead * 26 * ease.out(k), y: target.feet, alpha: 0.55 * (1 - k) }), { of: target, frame: F.hurt, tint: '#cdeefb', layer: 'back' })
    s.burst(0.22, target, drift('flake', { count: 12 }), ['#cdeefb', '#ffffff', '#4d8fb5'])
  },
  // Click, click, click, and home
  reelIn: (s) => {
    const { target, me } = s
    const hold = { x: target.x - s.ahead * target.w * 0.3, y: target.y }
    s.paint(0, 0.34, (b, k, t) => {
      // Tight, slack, tighter
      const notch = Math.floor(k * 5) / 5
      const home = { x: me.x, y: me.y }
      const end = between(home, hold, 1 - notch * 0.12)
      const tight = Math.sin(t * 90) * 3 * (1 - (k * 5) % 1)
      const path = range(15).map((i) => { const at = between(home, end, i / 14, 16 * (1 - notch)); return { x: at.x, y: at.y + Math.sin((i / 14) * Math.PI) * tight } })
      b.stroke(path, '#6a2f24', 6)
      b.stroke(path, '#dd7b3e', 4)
      b.stroke(path, '#ffb27a', 1)
      const run = path[Math.floor(((t * 5) % 1) * 14)]!
      b.disc(run.x, run.y, 4, CURRENT[1])
      b.glow(run.x, run.y, 12, CURRENT[0], 0.6)
      range(8).forEach((i) => { const a = (i / 8 - notch) * TURN; b.stroke([{ x: me.x + Math.cos(a) * 30, y: me.y + Math.sin(a) * 30 }, { x: me.x + Math.cos(a) * 38, y: me.y + Math.sin(a) * 38 }], BRASS[0], 3, 2, 1 - span(k, 0.8, 1)) })
    })
    range(4).forEach((i) => s.paint(0.14 + i * 0.05, 0.4 - i * 0.04, (b, k) => b.hoop(target.x, target.feet - 14 - i * 15, target.w * 0.46 * mix(1.5, 1, ease.out(k)), i % 2 ? '#dd7b3e' : '#a8502c', 5, 1 - span(k, 0.8, 1), 0.32)))
    lightning(s, 0.32, 0.24, { x: target.x - 30, y: target.top }, { x: target.x + 30, y: target.feet }, { colors: CURRENT, thick: 4 })
    lightning(s, 0.36, 0.2, { x: target.x + 34, y: target.top + 8 }, { x: target.x - 28, y: target.feet - 6 }, { colors: CURRENT, thick: 3 })
  },

  // The hand goes back, and so does the bruise
  aMinuteAgo: (s) => {
    const { target } = s
    const at = { x: target.x, y: target.y }
    const size = Math.max(30, target.w * 0.56)
    s.paint(0, 0.62, (b, k) => {
      const clock = { x: at.x, y: Math.max(25, target.top - 12) }
      dial(b, clock, 20 * ease.back(span(k, 0, 0.18)), 0.25 - ease.both(span(k, 0.12, 0.7)), 0.02 - 0.08 * k, 1 - span(k, 0.86, 1))
    })
    s.paint(0.06, 0.5, (b, k) => {
      // Where the hand has been
      const [head, tail] = [ease.both(span(k, 0, 0.72)), ease.in(span(k, 0.3, 1))]
      const trail = (far: number) => range(16).map((i) => dialTip(at, 0.25 - mix(tail, head, i / 15), far))
      b.stroke(trail(size + 6), '#4f8a3c', 3, 8, 0.8)
      b.stroke(trail(size + 6), '#d8f5c0', 1, 5)
      const tip = dialTip(at, 0.25 - head - 0.05, size + 6)
      const barb = (far: number) => dialTip(at, 0.25 - head + 0.03, far)
      b.poly([tip, barb(size + 15), barb(size - 3)], '#eaffd0', 1 - span(k, 0.9, 1))
    })
    range(3).forEach((i) => s.echo(0.05 + i * 0.11, 0.2, (k) => ({ x: target.x - s.ahead * mix(20 - i * 6, 0, k), y: target.feet, alpha: 0.55 * (1 - k * 0.7) }), { of: target, frame: i ? F.windup : F.hurt, tint: '#d8f5c0', layer: 'back' }))
    s.burst(0.46, target, twinkle('leaf', { count: 9, size: 2 }), ['#9be15d', '#eaffd0', '#ecb545'])
  },
  // Always poured in time
  teaAtFour: (s) => {
    // Beside the name of the move, not behind it
    const clock = { x: Math.max(24, Math.min(s.width - 24, s.teamMid.x - s.ahead * s.teamMid.w * 0.24)), y: Math.max(26, s.teamMid.top - 16) }
    s.paint(0, 0.9, (b, k, t) => {
      const strikes = Math.max(0, Math.sin(span(t, 0.12, 0.7) * Math.PI * 4)) * 2
      dial(b, { x: clock.x, y: clock.y - strikes }, 17 * ease.back(span(k, 0, 0.16)), 0, 1 / 3, 1 - span(k, 0.85, 1))
    })
    range(4).forEach((i) => s.paint(0.12 + i * 0.13, 0.26, (b, k) => b.hoop(clock.x, clock.y, 20 + k * 26, BRASS[0], 2, 1 - k)))
    s.team.forEach((mate, i) => {
      const y = mate.feet + 2
      s.thing('cup', 0.06 + i * 0.07, 0.8, (k, t) => ({ x: mate.x + s.ahead * 6, y: mix(y - 60, y, ease.in(Math.min(1, t / 0.16))), foot: true, frame: t > 0.3 ? 2 : t > 0.18 ? 1 : 0, tall: t < 0.24 ? 1 - 0.16 * Math.max(0, Math.sin(span(t, 0.16, 0.24) * Math.PI)) : 1, alpha: 1 - span(k, 0.88, 1) }))
      s.paint(0.24 + i * 0.07, 0.6, (b, k, t) => range(2).forEach((n) => b.stroke(range(7).map((j) => ({ x: mate.x + s.ahead * 6 + (n * 2 - 1) * 5 + Math.sin(j * 0.9 - t * 9 + n) * 3, y: y - 22 - j * 6 * ease.out(k) })), '#fff6dd', 3, 1, 0.8 * (1 - span(k, 0.6, 1)))))
      s.burst(0.34 + i * 0.07, mate, geyser('leaf', { count: 7, size: 1 }), ['#9be15d', '#ffd84a', '#fff6dd'])
    })
    shock(s, 0.2, s.teamMid, { reach: s.teamMid.w * 0.6, rings: 1, color: '#fff0b8' })
    shine(s, 0.1, 0.6, clock, { rays: 8, reach: 54, color: '#fff0b8', alpha: 0.4 })
  },
}
