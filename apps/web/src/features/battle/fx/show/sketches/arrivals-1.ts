import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { geyser, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shine, shock, smoke } from '../pieces'
import { BEAR_PAW, CLOVER, COLD, FEATHER, LOAF, MATCH, MOUND, NIGHTCAP, PIECE, PILLOW, quilt, speech, TORN, zed } from './arrivals-things'
import { DARK, put } from './drawn'
import { flame, steam } from './dreams'
import { carry, fade, over, pop, shell, struck, TURN, until, type Sketch } from './shared'

const FIRE = ['#ff8a2e', '#ffd84a', '#fffbe0'] as const
const TOAST = ['#f0b45a', '#fff3d6'] as const
const HEALS = ['#9be15d', '#eaffd0', '#ffd84a']
const ROPE = { edge: '#24507a', main: '#86cbec', light: '#effbff', knot: '#4d8fc4' }
const POOL = ['#1f2c66', '#33488f', '#a9c4ff'] as const

// Never above the edge of the stage
const above = (body: Body, by: number, least: number) => ({ x: body.x, y: Math.max(least, body.top - by) })
const mouthOf = ({ me, ahead }: Kit): Point => ({ x: me.x + ahead * me.w * 0.3, y: me.top + me.h * 0.34 })

// A linen cloth over something round that is still growing
function cloth(b: Brush, { x, y }: Point, half: number, tall: number, alpha: number) {
  const rim = (grow: number) => range(25).map((i) => {
    const angle = Math.PI * (i / 24)
    return { x: x - Math.cos(angle) * (half + grow), y: y - Math.sin(angle) ** 0.7 * (tall + grow) }
  })
  const hem = (grow: number) => range(17).map((i) => ({ x: x + (half + grow) * (1 - i / 8), y: y + 4 + grow + Math.abs(Math.sin(i * 1.18)) * 5 }))
  b.poly([...rim(2), ...hem(2)], DARK, alpha)
  b.poly([...rim(0), ...hem(0)], '#fbf4e4', alpha)
  b.poly([...rim(0).slice(15), ...hem(0).slice(0, 5), { x: x + half * 0.5, y: y - tall * 0.5 }], '#e3d5ba', alpha)
  for (const [at, color] of [[-0.62, '#6f94cf'], [-0.5, '#6f94cf'], [0.42, '#5a7fb8'], [0.54, '#5a7fb8']] as const)
    b.stroke(range(11).map((i) => ({ x: x + at * half * Math.sqrt(1 - (i / 10.4) ** 2.6), y: y + 5 - (i / 10) * tall * 0.97 })), color, 3, 2, alpha)
}
// What a warm loaf sends out to everybody's nose
function scent(s: Kit, from: Point, foe: Body, start: number) {
  const nose = { x: foe.x - s.ahead * foe.w * 0.4, y: foe.top + foe.h * 0.3 }
  const long = Math.max(1, Math.hypot(nose.x - from.x, nose.y - from.y))
  const [acrossX, acrossY] = [(from.y - nose.y) / long, (nose.x - from.x) / long]
  s.paint(start, 0.6, (b, k, t) => {
    const [head, tail] = [ease.out(span(k, 0, 0.6)), ease.in(span(k, 0.45, 1))]
    if (head - tail < 0.04) return
    const path = range(17).map((i) => {
      const share = mix(tail, head, i / 16)
      const { x, y } = between(from, nose, share, 26)
      const sway = Math.sin((share * long) / 13 - t * 9) * 6
      return { x: x + acrossX * sway, y: y + acrossY * sway }
    })
    b.stroke(path, '#d98a3a', 2, 6, 0.55)
    b.stroke(path, '#fff3d6', 1, 3, 0.95)
  })
}

const SMOKES = [['#7da52a', '#a9d03e', '#c6e660'], ['#4a78c4', '#6fa3ea', '#94c1f8'], ['#7a4fb8', '#9c6cd6', '#bb91ec'], ['#c46a20', '#ee9440', '#fbb56a']] as const
function puff(b: Brush, x: number, y: number, size: number, [dark, main, light]: readonly [string, string, string], alpha = 1) {
  if (size < 1.5) return
  b.disc(x, y, size, dark, alpha)
  b.disc(x - size * 0.7, y + size * 0.3, size * 0.55, main, alpha)
  b.disc(x + size * 0.72, y + size * 0.1, size * 0.5, main, alpha)
  b.disc(x - size * 0.06, y - size * 0.14, size * 0.86, main, alpha)
  b.disc(x - size * 0.16, y - size * 0.34, size * 0.56, light, alpha)
}

// Something that weighs on somebody, and knows it
function trouble(b: Brush, { x, y }: Point, size: number) {
  range(8).forEach((i) => b.stroke([{ x, y }, { x: x + Math.cos((i / 8) * TURN) * size * 1.5, y: y + Math.sin((i / 8) * TURN) * size * 1.4 }], '#2a1438', size * 0.7, 1))
  b.disc(x, y, size, '#2a1438')
  b.disc(x - 1, y - 1, size * 0.72, '#6a3a8a')
  for (const way of [-1, 1]) { b.rect(x + way * size * 0.38 - 1, y - 1, 3, 3, '#fff6dd'); b.stroke([{ x: x + way * size * 0.7, y: y - 4 }, { x: x + way * size * 0.15, y: y - 2 }], '#2a1438', 2) }
}
const clover = (b: Brush, at: Point, k: number, size = 1, alpha = 1) => { if (k > 0) put(b, CLOVER, { ...at, foot: true, size: size * pop(k, 0.5), turn: Math.sin(k * 9) * 0.02, alpha }) }

const ringed = (b: Brush, { x, y }: Point, radius: number, back: boolean, alpha: number) => {
  const arc = (lift: number) => range(17).map((i) => { const angle = (i / 16) * Math.PI + (back ? Math.PI : 0); return { x: x + Math.cos(angle) * radius, y: y - lift + Math.sin(angle) * radius * 0.26 } })
  b.stroke(arc(0), ROPE.edge, 13, 13, alpha)
  b.stroke(arc(0), back ? ROPE.knot : ROPE.main, 10, 10, alpha)
  if (back) return
  b.stroke(arc(3), ROPE.light, 3, 3, alpha)
  arc(-1).forEach((at, i) => i % 2 && b.stroke([{ x: at.x - 2, y: at.y - 4 }, { x: at.x + 2, y: at.y + 3 }], ROPE.knot, 2, 2, alpha))
}

const spring = (b: Brush, { x, y }: Point, turn: number, long: number, alpha: number) =>
  b.stroke(range(10).map((i) => ({ x: x + Math.cos(turn) * long * (i / 9) - Math.sin(turn) * (i % 2 ? 5 : -5), y: y + Math.sin(turn) * long * (i / 9) + Math.cos(turn) * (i % 2 ? 5 : -5) })), '#eef2fb', 2, 2, alpha)

// Out of a pillow or a quilt, and then slowly down
const feathers = (s: Kit, at: Point, from: number, count: number, reach: number) => range(count).forEach((i) => s.paint(from + luck(i) * 0.05, 0.54, (b, k) => {
  const [angle, out] = [(i / count) * TURN + luck(i + 9), ease.out(span(k, 0, 0.5))]
  const sway = Math.sin(k * 7 + i * 2)
  put(b, FEATHER, { x: at.x + Math.cos(angle) * reach * (0.5 + luck(i + 3) * 0.5) * out + sway * 5 * k, y: at.y + Math.sin(angle) * reach * 0.6 * out - 10 * out + k * k * 36, turn: sway * 0.09, flip: i % 2 > 0, alpha: fade(k, 0.7) })
}))

// Letters go up from whoever sleeps
const snores = (s: Kit, at: Body, from: number, color = '#cfe6ff') => range(3).forEach((i) => s.paint(from + i * 0.12, 0.42, (b, k) =>
  zed(b, at.x + s.ahead * (10 + i * 7) + Math.sin(k * 7 + i) * 3, Math.max(8, at.top + 4 - i * 6 - ease.out(k) * 22), 8 + i * 3, color, fade(k, 0.7))))

// Bread and smoke
export const REED_SKILLS: Record<string, Sketch> = {
  // Under a cloth, where it is warm. Everybody can smell it
  restTheDough: (s) => {
    const { x, feet, w, h } = s.me
    s.paint(0, 0.95, (b, k, t) => {
      const falls = ease.in(span(t, 0, 0.11))
      const rises = ease.back(span(t, 0.18, 0.5))
      const size = 1 + 0.2 * rises + Math.sin(t * 13) * 0.015
      cloth(b, { x, y: feet - h * 0.24 - (1 - falls) * 60 }, (w / 2 + 5) * size, (h * 0.76 + 5) * size, span(t, 0, 0.05) * fade(k, 0.86))
    })
    s.paint(0.16, 0.7, (b, k) => b.disc(x, feet + 1, w * 0.86, FIRE[0], 0.45 * Math.sin(k * Math.PI), 0.26), 'back')
    s.paint(0.2, 0.7, (b, k, t) => [-1, 1].forEach((way) => steam(b, { x: x + way * 15, y: Math.max(34, s.me.top - 18) }, t, 4 * ease.out(k), fade(k, 0.6))))
    s.foes.forEach((foe, i) => scent(s, above(s.me, 6, 30), foe, 0.24 + i * 0.06))
    shell(s, s.me, TOAST[0], TOAST[1], 0.12)
  },
  // A piece for everyone, and nobody is asked
  breakBread: (s) => {
    const size = 1 + Math.min(5, s.held) * 0.1
    const at = above(s.teamMid, 14, 34)
    shine(s, 0.04, 0.5, at, { rays: 12, reach: 84, color: '#ffe0a0', alpha: 0.5 })
    s.paint(0, 0.17, (b, k) => put(b, LOAF, { ...at, size: size * pop(k, 0.6) }))
    TORN.forEach((half, i) => s.paint(0.17, 0.36, (b, k) => {
      const way = i ? 1 : -1
      put(b, half, { x: at.x + way * 15 * ease.out(k), y: at.y - 5 * Math.sin(k * Math.PI), size, turn: way * 0.05 * ease.out(k), alpha: fade(k, 0.6) })
    }))
    s.paint(0.18, 0.5, (b, k, t) => steam(b, at, t, 5 * ease.out(k), fade(k, 0.4)))
    range(12).forEach((i) => s.paint(0.17, 0.4, (b, k) => b.rect(at.x + (luck(i) - 0.5) * 60 * k, at.y - 8 + (luck(i + 5) - 0.7) * 30 * k + 60 * k * k, 2, 2, i % 2 ? TOAST[0] : TOAST[1])))
    s.team.forEach((mate, i) => {
      const lands = 0.36 + i * 0.05
      const plate = { x: mate.x + s.ahead * 4, y: mate.feet + 5 }
      s.paint(0.19 + i * 0.02, lands - 0.19 - i * 0.02, (b, k) => put(b, PIECE, { ...between(at, { x: plate.x, y: plate.y - 6 }, ease.both(k), 34), size: 1.5, turn: k * (i % 2 ? 1 : -1) }))
      s.paint(lands, 0.62 - i * 0.05, (b, k) => {
        const bitten = 1 - Math.floor(span(k, 0.35, 0.95) * 4) / 4
        put(b, PIECE, { ...plate, foot: true, size: 1.5 * Math.max(0.1, bitten), tall: 1 - Math.sin(span(k, 0, 0.2) * Math.PI) * 0.25 })
      })
      s.paint(lands, 0.4, (b, k) => b.hoop(mate.x, mate.feet, 12 + ease.out(k) * 34, TOAST[0], 4, 1 - k, 0.26), 'back')
      s.burst(lands + 0.04, mate, geyser('plus', { count: 9 }), HEALS)
    })
  },

  // One colour for each of them, and all of it is bad for you
  colouredSmoke: (s) => {
    const from = above(s.me, -6, 20)
    struck(s, 0.28).forEach(({ body: foe, at }, i) => {
      const [own, other] = [SMOKES[i % 4]!, SMOKES[(i + 2) % 4]!]
      range(9).forEach((n) => s.paint(n * 0.022, Math.max(0.14, at - 0.05), (b, k) => {
        const spot = between({ x: from.x + (i - 1) * 9, y: from.y }, { x: foe.x, y: foe.y + 8 }, ease.both(k), 44 + i * 6)
        puff(b, spot.x + (luck(n) - 0.5) * 14, spot.y + (luck(n + 4) - 0.5) * 12, 4 + k * 8 + luck(n + i) * 3, n % 3 ? own : other, 0.92)
      }))
      const cloud = (n: number, draw: Parameters<Kit['paint']>[2]) => { const from = at - 0.05 + luck(n + i) * 0.1; s.paint(from, until(from, 0.62), draw, n % 3 ? 'front' : 'back') }
      range(12).forEach((n) => cloud(n, (b, k) => {
        const angle = (n / 12) * TURN + k * 1.6
        const wide = foe.w * 0.52 * ease.out(span(k, 0, 0.4))
        puff(b, foe.x + Math.cos(angle) * wide, foe.feet - 12 - luck(n + 7) * foe.h * 0.5 - k * 16 + Math.sin(angle) * 8, (8 + luck(n) * 6) * pop(k, 0.3) * (1 - ease.in(span(k, 0.45, 1))), n % 4 ? own : other, 0.86)
      }))
      // It has a face for a moment
      s.paint(at + 0.1, until(at + 0.1, 0.52), (b, k) => {
        const { x, y } = above(foe, 6 + k * 12, 18)
        const alpha = Math.sin(k * Math.PI) ** 0.6
        puff(b, x, y, 13, own, alpha)
        b.rect(x - 7, y + 8, 14, 7, own[1], alpha)
        for (const way of [-1, 1]) b.disc(x + way * 5, y + 1, 3, DARK, alpha)
        b.rect(x - 1, y + 6, 2, 2, DARK, alpha)
        for (const tooth of [-4, 0, 4]) b.rect(x + tooth, y + 11, 1, 4, DARK, alpha)
      })
      s.burst(at + 0.02, foe, geyser('bubble', { count: 9, size: 1 }))
    })
  },
  // Somebody has a match, and there was smoke already
  strikeALight: (s) => {
    const { me, foeMid, ahead } = s
    const strip = { x: me.x + ahead * (me.w / 2 + 12), y: me.y }
    s.paint(0, 0.3, (b, k) => {
      b.stroke([{ x: strip.x - ahead * 6, y: strip.y + 28 }, { x: strip.x + ahead * 6, y: strip.y - 24 }], DARK, 13, 13, fade(k, 0.7))
      b.stroke([{ x: strip.x - ahead * 6, y: strip.y + 27 }, { x: strip.x + ahead * 6, y: strip.y - 23 }], '#8a4a34', 10, 10, fade(k, 0.7))
      b.stroke([{ x: strip.x - ahead * 6, y: strip.y + 26 }, { x: strip.x + ahead * 6, y: strip.y - 22 }], '#c47a52', 3, 3, fade(k, 0.7))
    }, 'back')
    // Its head, on the strip and then in the air
    const sky = { x: foeMid.x, y: Math.max(26, foeMid.top - 18) }
    const headAt = (t: number) => (t < 0.16 ? between({ x: strip.x - ahead * 6, y: strip.y + 28 }, { x: strip.x + ahead * 6, y: strip.y - 26 }, ease.in(t / 0.16)) : between({ x: strip.x + ahead * 6, y: strip.y - 26 }, sky, ease.both(span(t, 0.18, 0.4)), 26))
    s.paint(0, 0.42, (b, _k, t) => {
      const head = headAt(t)
      const turn = t < 0.18 ? -0.07 * ahead : ahead * mix(-0.07, 0.93, span(t, 0.18, 0.4))
      const angle = turn * TURN
      put(b, MATCH, { x: head.x - Math.sin(angle) * 19, y: head.y + Math.cos(angle) * 19, turn })
      if (t < 0.15) return
      b.glow(head.x, head.y, 26 + Math.sin(t * 60) * 4, FIRE[0], 0.5)
      flame(b, { x: head.x, y: head.y + 3 }, t, 1.6)
    })
    range(16).forEach((i) => s.paint(0.02 + luck(i) * 0.14, 0.2, (b, k) => {
      const at = headAt(0.02 + luck(i) * 0.14)
      b.rect(at.x + ahead * (8 + luck(i + 3) * 40) * k, at.y - (luck(i + 6) - 0.2) * 40 * k + 50 * k * k, 2 + (i % 2), 2 + (i % 2), i % 3 ? FIRE[1] : FIRE[2])
    }))
    s.burst(0.4, sky, rose('star', 6, { count: 18, size: 1, radius: 34 }), FIRE)
    struck(s, 0.44).forEach(({ body: foe, at }, i) => {
      range(4).forEach((n) => s.paint(at - 0.13 + n * 0.02, 0.13, (b, k) => {
        const spot = between(sky, { x: foe.x + (n - 1.5) * 14, y: foe.y + (n % 2) * 12 }, ease.in(k), 12)
        b.disc(spot.x, spot.y, 4, FIRE[0])
        b.disc(spot.x, spot.y, 2, FIRE[2])
      }))
      s.paint(at, until(at, 0.58), (b, k, t) => [-0.42, 0.4, -0.12, 0.16].forEach((way, n) => {
        const big = (n < 2 ? 1.7 : 2.4) * pop(k, 0.3) * (1 - ease.in(span(k, 0.6, 1)))
        if (big > 0.2) flame(b, { x: foe.x + way * foe.w, y: foe.feet - 2 - n }, t + n * 0.3, big)
      }))
      s.paint(at, until(at, 0.4), (b, k) => b.disc(foe.x, foe.feet + 1, foe.w * 0.7 * ease.out(k), FIRE[0], 0.5 * (1 - k), 0.26), 'back')
      smoke(s, at + 0.06, { x: foe.x, y: foe.top }, { count: 5, reach: 18, size: 8, colors: SMOKES[i % 4], lasts: until(at + 0.18, 0.36), rise: 24 })
    })
  },

  // In it goes, and something nice comes up
  buryIt: (s) => {
    const { target, me, ahead } = s
    const grave = { x: target.x + ahead * 3, y: target.feet + 9 }
    s.paint(0, 0.4, (b, k) => {
      const open = 22 * pop(k, 0.3)
      b.disc(grave.x, grave.y - 3, open + 3, '#6b4226', 1, 0.34)
      b.disc(grave.x, grave.y - 2, open, '#2a1812', 1, 0.3)
    })
    range(3).forEach((i) => {
      const from = { x: target.x + (i - 1) * target.w * 0.36, y: target.top + target.h * (0.2 + (i % 2) * 0.24) }
      s.paint(i * 0.03, 0.26 + i * 0.03, (b, k) => trouble(b, between(from, { x: grave.x, y: grave.y - 4 }, ease.in(span(k, 0.2, 1)), 34), 8 * (1 - span(k, 0.86, 1) * 0.7)))
    })
    s.paint(0.3, 0.76, (b, k, t) => put(b, MOUND, { ...grave, foot: true, wide: pop(k, 0.16) * (1 + Math.sin(span(t, 0.12, 0.2) * Math.PI) * 0.12), tall: pop(k, 0.16) * (1 - Math.sin(span(t, 0.12, 0.2) * Math.PI) * 0.35), alpha: fade(k, 0.88) }))
    ;[0, -13, 13].forEach((dx, i) => s.paint(0.46 + i * 0.06, 0.6 - i * 0.06, (b, k) => clover(b, { x: grave.x + dx, y: grave.y - (i ? 11 : 16) }, k, i ? 1 : 1.5, fade(k, 0.86))))
    s.burst(0.46, target, [geyser('plus', { count: 8 }), twinkle('leaf', { count: 7, delay: 0.08 })], HEALS)
    s.paint(0.2, 0.3, (b, k) => b.hoop(me.x, me.feet, 10 + ease.out(k) * 34, '#93dc6a', 3, 1 - k, 0.26), 'back')
  },
  // There is always space for one more
  roomOnTop: (s) => {
    const { x, w, feet, h } = s.teamMid
    const [wide, tall] = [w * 0.5 + 20, Math.min(h * 0.78, feet - 30)]
    const ridge = (share: number) => (1 - Math.abs(share) ** 2.6) ** 0.8
    s.paint(0, 0.98, (b, k) => {
      const up = ease.back(span(k, 0, 0.32)) * (1 - ease.in(span(k, 0.88, 1)))
      if (up < 0.03) return
      const hill = (low: number, squeeze: number) => [...range(29).map((i) => { const share = (i / 28) * 2 - 1; return { x: x + share * wide * squeeze, y: feet - ridge(share) * tall * up * low + (i % 2) } }), ...range(15).map((i) => { const share = 1 - i / 7; return { x: x + share * wide * squeeze, y: feet + 2 + Math.sqrt(1 - share ** 2) * 11 } })]
      b.poly(hill(1.05, 1.02), DARK)
      b.poly(hill(1, 1), '#5fb552')
      b.poly(hill(0.86, 0.99), '#3f9148')
      b.poly(hill(0.5, 0.97), '#2f7a3e')
      range(46).forEach((i) => {
        const share = (luck(i) - 0.5) * 1.84
        const y = feet + 6 - ridge(share) * tall * up * luck(i + 50) * 0.94
        const color = i % 9 ? '#6cc05a' : '#fff6dd'
        b.rect(x + share * wide, y, 2, i % 9 ? 4 : 2, color)
        if (i % 9) b.rect(x + share * wide + 3, y + 1, 1, 3, color)
      })
    }, 'back')
    range(5).forEach((i) => s.paint(0.18 + i * 0.03, 0.74 - i * 0.03, (b, k) => {
      const share = (i - 2) * 0.36
      const foot = { x: x + share * wide, y: feet - ridge(share) * tall + 5 }
      const high = (15 + (i % 2) * 5) * pop(k, 0.3)
      const stone = (left: number, right: number, grow: number, color: string) => b.poly([{ x: foot.x + left, y: foot.y }, { x: foot.x + left + 1, y: foot.y - high + 4 - grow }, { x: foot.x + left + 4, y: foot.y - high - grow }, { x: foot.x + right - 3, y: foot.y - high + 2 - grow }, { x: foot.x + right, y: foot.y }], color)
      stone(-8, 8, 2, DARK)
      stone(-6, 6, 0, '#8d93a8')
      stone(-6, 1, 0, '#bcc3d4')
    }, 'back'))
    range(5 + Math.min(5, s.held)).forEach((i) => s.paint(0.28 + i * 0.03, 0.66 - i * 0.03, (b, k) => {
      const share = (luck(i * 3 + 1) - 0.5) * 1.6
      clover(b, { x: x + share * wide, y: feet - ridge(share) * tall * (0.45 + luck(i + 9) * 0.5) }, k, 1)
    }, 'back'))
    s.team.forEach((mate, i) => {
      s.paint(0.2 + i * 0.05, 0.78 - i * 0.05, (b, k, t) => put(b, MOUND, { x: mate.x, y: mate.feet + 11, foot: true, wide: Math.max(1, mate.w / 44) * pop(k, 0.25), tall: pop(k, 0.25) * (1 - 0.3 * Math.sin(span(t, 0.16, 0.26) * Math.PI)), alpha: fade(k, 0.9) }))
      s.burst(0.36 + i * 0.05, mate, [geyser('plus', { count: 8 }), twinkle('leaf', { count: 6 })], HEALS)
    })
  },
}

// Cold and sleep
export const STAIR_SKILLS: Record<string, Sketch> = {
  // It is not cold. It only says so
  brrr: (s) => {
    const { target, ahead } = s
    const mouth = mouthOf(s)
    range(8).forEach((i) => s.paint(i * 0.018, 0.22, (b, k) => {
      const at = between(mouth, target, ease.out(k), 8)
      b.disc(at.x, at.y + Math.sin(i * 2) * 8, 4 + k * 9, i % 2 ? '#eafaff' : '#b9e4f6', 0.6 * (1 - k))
    }))
    range(4).forEach((i) => {
      // Always read from left to right
      const place = ahead > 0 ? 3 - i : i
      const drawing = place ? COLD.R : COLD.B
      const lies = { x: target.x + (place - 1.5) * 23, y: target.feet + 12 }
      const [start, hits] = [0.02 + i * 0.03, 0.23 + i * 0.03]
      const chest = { x: target.x - ahead * 6, y: target.y - 14 + i * 7 }
      s.paint(start, hits - start, (b, k, t) => put(b, drawing, { ...between(mouth, chest, k, 10), y: between(mouth, chest, k, 10).y + Math.sin(t * 90 + i) * 2, size: 0.8 + k * 0.5 }))
      s.paint(hits, 1.02 - hits, (b, k, t) => {
        const down = span(t, 0, 0.14)
        const spot = between(chest, { x: lies.x, y: lies.y - 17 }, ease.in(down), 14)
        const shivers = down < 1 ? 0 : Math.round(Math.sin(t * 70 + i * 2)) * (1 - span(k, 0.6, 0.8))
        put(b, drawing, { x: spot.x + shivers, y: spot.y, size: 1.3, turn: (1 - down) * 0.12 * (i % 2 ? 1 : -1), alpha: fade(k, 0.86) })
      })
      s.burst(hits, chest, twinkle('crystal', { count: 4, radius: 22 }))
    })
    // Frost on its boots
    s.paint(0.24, 0.76, (b, k) => range(7).forEach((i) => {
      const x = target.x + (i - 3) * target.w * 0.2
      const high = (22 + luck(i) * 26) * ease.out(span(k, 0, 0.3))
      for (const [grow, color] of [[1.5, '#2f5f98'], [0, i % 2 ? '#c5ecfa' : '#8fd0ee']] as const) b.poly([{ x: x - 6 - grow, y: target.feet - 1 + grow }, { x: x + (i - 3) * 5, y: target.feet - 1 - high - grow * 2 }, { x: x + 6 + grow, y: target.feet - 1 + grow }], color, fade(k, 0.86))
    }), 'back')
    s.paint(0.26, 0.5, (b, k, t) => [-1, 1].forEach((way) => range(2).forEach((i) => {
      const x = target.x + way * (target.w * 0.56 + 6 + i * 7) + Math.sin(t * 80) * 1.5
      b.stroke(range(6).map((j) => ({ x: x + (j % 2 ? 3 : -3), y: target.y - 22 + j * 8 })), i ? '#b9e4f6' : '#ffffff', 2, 2, fade(k, 0.6))
    })))
  },
  // A hug, with no way out of it
  tightCoil: (s) => {
    const { target, me } = s
    const turns = 4
    const hits = 0.33
    s.paint(0, 0.2, (b, k) => {
      const path = range(33).map((i) => { const at = between({ x: me.x, y: me.feet }, { x: target.x, y: target.feet }, ease.out(k) * (i / 32)); return { x: at.x, y: at.y + Math.sin(i * 0.5 + k * 6) * 6 } })
      b.stroke(path, ROPE.edge, 10, 7, fade(k, 0.7))
      b.stroke(path, ROPE.main, 7, 4, fade(k, 0.7))
    }, 'back')
    for (const layer of ['back', 'front'] as const) range(turns).forEach((i) => {
      const start = 0.05 + i * 0.035
      s.paint(start, 1 - start, (b, k, t) => {
        const now = t + start
        const loose = target.w / 2 + 24 - i * 2
        const tight = target.w / 2 - 3 - i
        const radius = mix(loose * pop(k, 0.12), tight, ease.in(span(now, hits - 0.07, hits))) + (now > hits ? Math.sin(now * 38) * 1.4 * (1 - span(now, hits, 0.75)) : 0)
        ringed(b, { x: target.x, y: target.feet - 5 - i * Math.min(19, target.h * 0.23) }, radius, layer === 'back', fade(k, 0.86))
      }, layer)
    })
    s.burst(hits, target, [rose('drop', 5, { count: 18, size: 2, radius: 46 }), geyser('bubble', { count: 12, size: 1, delay: 0.05 })], ['#b065d6', '#d9f26a', '#5b2478'])
    s.paint(hits, 0.42, (b, k) => range(8).forEach((i) => {
      const angle = (i / 8) * TURN + 0.3
      const far = target.w * (0.55 + 0.35 * ease.out(k))
      b.stroke([{ x: target.x + Math.cos(angle) * far, y: target.y + Math.sin(angle) * far * 0.8 }, { x: target.x + Math.cos(angle) * (far + 11 * (1 - k)), y: target.y + Math.sin(angle) * (far + 11 * (1 - k)) * 0.8 }], '#ffffff', 4, 2, 1 - k)
    }))
    shock(s, hits, target, { reach: 60, rings: 2, color: '#eafaff' })
    s.shake(hits)
  },

  // No. What it meant was this
  sayItAgain: (s) => {
    const { target, ahead } = s
    const at = above(target, 24, 22)
    range(4).forEach((i) => s.paint(i * 0.11, 0.34, (b, k) => {
      b.hoop(target.x, target.feet + 1, mix(62, 8, ease.both(k)), POOL[2], 3, Math.sin(k * Math.PI), 0.27)
      b.hoop(target.x, target.feet + 2, mix(56, 5, ease.both(k)), '#ffffff', 1, Math.sin(k * Math.PI), 0.27)
    }, 'back'))
    range(3).forEach((i) => s.echo(0.04 + i * 0.08, 0.22, (k) => ({ x: target.x - ahead * mix(26 - i * 7, 0, k), y: target.feet, alpha: 0.6 * (1 - k * 0.8) }), { of: target, frame: i > 1 ? F.idle[0] : F.hurt, tint: 'rgb(150 200 255 / 0.7)', layer: 'back' }))
    s.paint(0, 0.95, (b, k, t) => {
      const alpha = fade(k, 0.9)
      speech(b, at, pop(k, 0.12), ahead, alpha)
      const written = (row: number, share: number) => range(Math.floor(13 * share)).map((i) => ({ x: at.x - 18 + i * 3, y: at.y - 5 + row * 9 + Math.sin(i * 2.3 + row) * 3 }))
      if (t < 0.34) {
        for (const row of [0, 1]) { const line = written(row, span(t, 0.03 + row * 0.04, 0.12 + row * 0.04)); if (line.length > 1) b.stroke(line, '#3a3560', 2, 2, 1 - span(t, 0.26, 0.34)) }
        const struck = span(t, 0.17, 0.25)
        if (struck) b.stroke([{ x: at.x - 21, y: at.y + 7 }, { x: at.x - 21 + 42 * struck, y: at.y + 7 - 14 * struck }], '#dc3b3f', 4, 4, 1 - span(t, 0.28, 0.34))
      } else b.thing('heart', { x: at.x, y: at.y, size: pop(span(t, 0.34, 0.95), 0.2) * (1 + Math.max(0, Math.sin(t * 16)) * 0.08), alpha })
    })
    s.burst(0.36, target, [geyser('plus', { count: 10 }), twinkle('star', { count: 6 })], ['#9be15d', '#eaffd0', POOL[2]])
  },
  // Down there it goes better, so it comes up and shows you
  betterReflection: (s) => {
    const { target, ahead } = s
    const line = target.feet + 3
    s.paint(0, 0.98, (b, k) => {
      const wide = (target.w * 0.5 + 22) * ease.back(span(k, 0, 0.2))
      if (wide < 2) return
      b.disc(target.x, line + 2, wide + 3, POOL[2], fade(k, 0.86), 0.3)
      b.disc(target.x, line + 2, wide, POOL[0], fade(k, 0.86), 0.3)
      b.disc(target.x, line + 3, wide * 0.72, POOL[1], fade(k, 0.86), 0.26)
      range(2).forEach((i) => b.hoop(target.x, line + 2, wide * ((k * 1.6 + i / 2) % 1), POOL[2], 2, 0.7 * fade(k, 0.7), 0.3))
    }, 'back')
    const tint = 'rgb(96 120 230 / 0.42)'
    // Upside down, then on its feet
    s.echo(0.06, 0.34, (k, t) => {
      const up = ease.both(span(t, 0.18, 0.32))
      return { x: target.x + ahead * 30 * up, y: line + 4 * (1 - up), tall: mix(-0.82, 1, up) || 0.01, alpha: span(k, 0, 0.2) * 0.9 }
    }, { of: target, frame: F.idle[0], tint })
    s.echo(0.4, 0.5, (k) => ({ x: target.x + ahead * (30 + 34 * ease.out(span(k, 0, 0.5))), y: line, alpha: 0.95 * fade(k, 0.55) }), { of: target, frame: F.strike, tint })
    range(3).forEach((i) => s.echo(0.44 + i * 0.05, 0.24, (k) => ({ x: target.x + ahead * (30 + i * 9), y: line, alpha: 0.35 * (1 - k) }), { of: target, frame: F.strike, tint: '#a9c4ff', layer: 'back' }))
    s.burst(0.3, { x: target.x + ahead * 26, y: target.feet - 26 }, geyser('drop', { count: 16, size: 1, radius: 20 }), [POOL[2], '#ffffff', '#5b7bd0'])
    s.burst(0.4, target, geyser('plus', { count: 7 }), HEALS)
  },

  // Down it goes. Do not knock
  lieDown: (s) => {
    const { me, ahead } = s
    const nose = { x: me.x + ahead * me.w * 0.2, y: me.top + me.h * 0.36 }
    s.paint(0, 1, (b, k, t) => put(b, PILLOW, { x: me.x, y: me.feet + 13 - (1 - ease.in(span(t, 0, 0.1))) * 46, foot: true, size: me.w / 30, wide: 1 + Math.sin(span(t, 0.1, 0.22) * Math.PI) * 0.14, tall: 0.66 - Math.sin(span(t, 0.1, 0.22) * Math.PI) * 0.24, alpha: span(t, 0, 0.04) * fade(k, 0.9) }), 'back')
    shock(s, 0.1, me, { reach: 58, rings: 2, color: '#fff6dd' })
    smoke(s, 0.1, { x: me.x, y: me.feet }, { count: 8, reach: 50, size: 7, colors: ['#ffffff', '#ece2cc', '#cbb994'], rise: 5, lasts: 0.4 })
    // In, out, in, and it bursts
    s.paint(0.14, 0.72, (b, _k, t) => {
      const breath = [[0, 2], [0.24, 15], [0.42, 8], [0.72, 21]] as const
      const next = breath.findIndex(([at]) => at >= t)
      const [[a, small], [z, large]] = [breath[Math.max(0, next - 1)]!, breath[Math.max(1, next)] ?? breath[3]]
      const size = mix(small, large, ease.both(span(t, a, z)))
      const at = { x: nose.x + ahead * (size + 2), y: nose.y - size * 0.3 }
      b.disc(at.x, at.y, size, '#9fd8f2', 0.5)
      b.hoop(at.x, at.y, size + 1, '#2f6f9e', 2)
      b.hoop(at.x, at.y, size, '#dff6ff', 1)
      if (size > 6) b.rect(at.x - size * 0.5, at.y - size * 0.55, 4, 3, '#ffffff')
    })
    s.burst(0.85, { x: nose.x + ahead * 22, y: nose.y - 6 }, rose('drop', 6, { count: 14, radius: 26 }), ['#dff6ff', '#9fd8f2', '#ffffff'])
    snores(s, me, 0.2)
    // The noise reaches the other side
    range(3).forEach((i) => carry(s, me, s.foeMid, ({ x, y }, k, b) => b.stroke(range(9).map((j) => { const angle = (j / 8 - 0.5) * 1.7; return { x: x + Math.cos(angle) * (18 + k * 16) * ahead, y: y - 8 + Math.sin(angle) * (18 + k * 16) } }), i % 2 ? '#bfe8ff' : '#ffffff', 3, 3, 0.9 * (1 - k)), { start: 0.16 + i * 0.16, lasts: 0.4, arc: 10 }))
    shell(s, me, '#5fb6ea', '#dff6ff', 0.12)
  },
  // There is a clock on you, and it is ringing
  fiveMoreMinutes: (s) => {
    const { target, me } = s
    const hits = 0.33
    const spot = { x: target.x, y: target.y - 4 }
    const size = 0.62
    const flat = (t: number) => (t < hits ? 0 : ease.out(span(t, hits, hits + 0.05)))
    s.paint(0, 0.72, (b, k, t) => {
      const rings = t < hits ? Math.sin(t * 95) : 0
      const [tall, wide] = [1 - flat(t) * 0.62, 1 + flat(t) * 0.3]
      const at = { x: spot.x + rings * 2.5, y: spot.y + 34 }
      b.thing('clock', { ...at, foot: true, size: size * pop(k, 0.12), turn: rings * 0.018, tall, wide, alpha: fade(k, 0.8) })
      const centre = { x: at.x, y: at.y - 32 * tall }
      b.stroke([centre, { x: centre.x, y: centre.y - 17 * tall }], '#3a2a58', 3, 2, fade(k, 0.8) * span(t, 0.05, 0.08))
      b.stroke([centre, { x: centre.x - 9 * wide, y: centre.y + 7 * tall }], '#3a2a58', 3, 3, fade(k, 0.8) * span(t, 0.05, 0.08))
    })
    s.paint(0.06, hits - 0.06, (b, _k, t) => [-1, 1].forEach((way) => range(3).forEach((i) => {
      const angle = -Math.PI / 2 + way * (0.55 + i * 0.34)
      const far = 44 + (Math.floor(t * 26) % 2) * 6
      const from = { x: spot.x, y: spot.y + 2 }
      b.stroke([{ x: from.x + Math.cos(angle) * far, y: from.y + Math.sin(angle) * far }, { x: from.x + Math.cos(angle) * (far + 12), y: from.y + Math.sin(angle) * (far + 12) }], DARK, 6, 5)
      b.stroke([{ x: from.x + Math.cos(angle) * far, y: from.y + Math.sin(angle) * far }, { x: from.x + Math.cos(angle) * (far + 12), y: from.y + Math.sin(angle) * (far + 12) }], '#ffd84a', 4, 3)
    })))
    s.paint(hits - 0.13, 0.5, (b, k, t) => {
      const down = ease.in(span(t, 0, 0.13))
      const back = ease.in(span(t, 0.3, 0.5))
      put(b, BEAR_PAW, { x: spot.x, y: mix(-10, spot.y + 14, down) - back * 130, foot: true, size: 1.2, tall: 1 - Math.sin(span(t, 0.13, 0.22) * Math.PI) * 0.12, alpha: fade(k, 0.9) })
    })
    ;[-2.5, -0.6, -1.9, -1.1].forEach((turn, i) => s.paint(hits, 0.5, (b, k) => {
      const far = 70 * ease.out(k)
      const at = { x: spot.x + Math.cos(turn) * far, y: spot.y + 8 + Math.sin(turn) * far + 70 * k * k }
      if (i < 2) return spring(b, at, turn + k * 9, 34, fade(k, 0.6))
      b.hoop(at.x, at.y, 7, '#8a5a14', 5, fade(k, 0.6))
      range(6).forEach((j) => b.rect(at.x + Math.cos((j / 6 + k) * TURN) * 8 - 1, at.y + Math.sin((j / 6 + k) * TURN) * 8 - 1, 3, 3, '#ffd35c', fade(k, 0.6)))
    }))
    shock(s, hits, target, { reach: 84, rings: 2, color: '#fff0b8' })
    s.shake(hits, 'big')
    snores(s, me, 0.42)
  },

  // Up to the chin, and the corners under
  tuckIn: (s) => {
    const { target } = s
    const [wide, full] = [target.w + 16, target.h * 0.64]
    s.paint(0, 1, (b, k, t) => {
      const up = ease.back(span(t, 0, 0.2))
      const tugs = Math.max(0, Math.sin(span(t, 0.28, 0.48) * TURN)) * 5
      quilt(b, { x: target.x, y: target.feet + 6 - full * up + Math.sin(t * 6) }, wide - tugs, full * up, fade(k, 0.88))
    })
    ;[-1, 1].forEach((way, i) => s.paint(0.28 + i * 0.1, 0.34, (b, k) => {
      const at = { x: target.x + way * (wide / 2 + 2), y: target.feet }
      range(4).forEach((n) => { const angle = -Math.PI / 2 + way * (0.2 + n * 0.45); b.stroke([{ x: at.x + Math.cos(angle) * 8, y: at.y + Math.sin(angle) * 8 }, { x: at.x + Math.cos(angle) * (10 + 14 * ease.out(k)), y: at.y + Math.sin(angle) * (10 + 14 * ease.out(k)) }], '#ffffff', 3, 1, 1 - k) })
    }))
    feathers(s, { x: target.x, y: target.y - 6 }, 0.16, 9, target.w * 0.9)
    s.paint(0.42, 0.56, (b, k) => b.thing('heart', { ...above(target, 8 + 12 * ease.out(k), 14), size: pop(k, 0.3), alpha: fade(k, 0.7) }))
  },
  // Lights out, and no discussion
  bedtime: (s) => {
    const { target, me, ahead } = s
    const hits = 0.39
    const candle = { x: me.x + ahead * me.w * 0.46, y: me.top + me.h * 0.34 }
    s.paint(0, 0.1, (b, _k, t) => { b.glow(candle.x, candle.y, 26, FIRE[0], 0.6); flame(b, candle, t, 1.4) })
    smoke(s, 0.1, candle, { count: 4, reach: 8, size: 6, colors: ['#e9e2ff', '#bdb3d8', '#8a7fae'], rise: 24, lasts: 0.4 })
    s.paint(0.1, 0.9, (b, k) => b.wash('#151042', 0.6 * span(k, 0, 0.12) * fade(k, 0.8)), 'floor')
    s.paint(0.14, 0.84, (b, k, t) => range(22).forEach((i) => b.rect(luck(i) * s.width, luck(i + 60) * s.height * 0.55, 2, 2, i % 3 ? '#fff6cf' : '#c3a8ff', fade(k, 0.8) * (0.4 + 0.6 * Math.abs(Math.sin(t * 5 + i))))), 'floor')
    const chest = { x: target.x - ahead * 8, y: target.y - 6 }
    s.paint(0.1, hits - 0.1, (b, k) => put(b, PILLOW, { ...between({ x: me.x, y: me.top }, chest, ease.in(k) * 0.5 + k * 0.5, 54), turn: ahead * k * 1.25, size: 1.25 }))
    s.paint(hits, 0.42, (b, k) => {
      const flat = Math.sin(span(k, 0, 0.3) * Math.PI)
      put(b, PILLOW, { x: chest.x + flat * ahead * 5, y: chest.y + ease.in(span(k, 0.25, 1)) * 44, size: 1.25, turn: ahead * (0.25 + k * 0.1), tall: 1 - flat * 0.4, wide: 1 + flat * 0.25, alpha: fade(k, 0.6) })
    })
    feathers(s, chest, hits, 14, 62)
    s.burst(hits, target, twinkle('flake', { count: 8, delay: 0.1 }), ['#ffffff', '#e9e2ff', '#cfeefb'])
    s.paint(hits, 0.16, (b, k) => b.hoop(chest.x, chest.y, 14 + ease.out(k) * 34, '#ffffff', 5, 1 - k))
    s.paint(0.5, 0.52, (b, k) => {
      const head = over(target, -9)
      put(b, NIGHTCAP, { x: head.x + 3, y: mix(-10, Math.max(26, head.y), ease.in(span(k, 0, 0.26))), foot: true, size: 1.15, tall: 1 - Math.sin(span(k, 0.26, 0.42) * Math.PI) * 0.25, alpha: fade(k, 0.88) })
    })
    range(2).forEach((i) => s.paint(0.64 + i * 0.09, 0.34, (b, k) => zed(b, target.x + ahead * (22 + i * 9), Math.max(8, target.top - i * 9 - k * 14), 9 + i * 3, '#c3a8ff', fade(k, 0.7))))
  },
}
