import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { geyser, orbit, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, shock, splash } from '../pieces'
import { BLOCK, BOOT, gauge, HANDSET, LANTERN, NOTES, OPEN_HAND, POLE, SHUT_HAND, UMBRELLA } from './arrivals-things'
import { DARK, put } from './drawn'
import { carry, dare, fade, GOLD, NIGHT, pop, shell, struck, TURN, until, volley, type Sketch } from './shared'

const SPARKS = ['#ffd84a', '#ffffff', '#ff8a2e'] as const
const WIRE = ['#2a2140', '#8fa0b8'] as const
const BRASS = ['#6b4416', '#c98a2a', '#f7cf6a'] as const
const TUNES = ['#5cc98a', '#ffcf4a', '#ff7fa0'] as const
const PETALS = [['#ffd0dc', '#ff7fa0'], ['#ffffff', '#c3a8ff'], ['#fff3a8', '#ffb347']] as const
const WATER = ['#5fb6ea', '#ffffff', '#2f6f9e'] as const
const HEALS = ['#9be15d', '#eaffd0', '#ffd84a']

const headOf = (body: Body): Point => ({ x: body.x, y: body.top + body.h * 0.26 })
const aheadOf = (from: Point, to: Point, otherwise: number) => Math.sign(Math.round(to.x - from.x)) || otherwise
// Turns a thing that looks to the right towards a spot
function towards(from: Point, to: Point) {
  const flip = to.x < from.x
  const angle = Math.atan2(to.y - from.y, Math.abs(to.x - from.x)) / TURN
  return { flip, turn: flip ? -angle : angle }
}

// Curls like every telephone cord
function cord(b: Brush, from: Point, to: Point, alpha: number) {
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  const loops = Math.max(3, Math.round(long / 9))
  const path = range(loops * 7 + 1).map((i) => {
    const { x, y } = between(from, to, i / (loops * 7), -22)
    const angle = (i / 7) * TURN
    return { x: x + Math.cos(angle) * 4, y: y + Math.sin(angle) * 5 }
  })
  b.stroke(path, DARK, 4, 4, alpha)
  b.stroke(path, '#dc4a3a', 2, 2, alpha)
}
const rings = (b: Brush, { x, y }: Point, way: number, k: number, color: string) => range(2).forEach((i) => b.stroke(range(7).map((j) => {
  const angle = (j / 6 - 0.5) * 1.5
  const far = 16 + i * 9 + (Math.floor(k * 9) % 2) * 3
  return { x: x + way * Math.cos(angle) * far, y: y + Math.sin(angle) * far }
}), color, 3, 3))

function bird(b: Brush, { x, y }: Point, flaps: boolean, alpha: number) {
  b.disc(x, y, 4, WIRE[0], alpha, 0.8)
  b.rect(x + 3, y - 4, 3, 3, WIRE[0], alpha)
  b.rect(x + 6, y - 3, 2, 1, '#ffb347', alpha)
  if (flaps) b.poly([{ x: x - 5, y: y - 9 }, { x: x + 2, y: y }, { x: x - 3, y: y }], WIRE[0], alpha)
}

// A circle in red pencil, once around and a little further
function pencil(b: Brush, at: Point, wide: number, tall: number, share: number, alpha: number) {
  const steps = Math.round(40 * share)
  if (steps < 2) return
  b.stroke(range(steps).map((i) => {
    const angle = -2.2 + (i / 36) * TURN
    const far = 1 + (i / 40) * 0.09
    return { x: at.x + Math.cos(angle) * wide * far, y: at.y + Math.sin(angle) * tall * far }
  }), '#dc3b3f', 4, 3, alpha)
}

const stave = (b: Brush, lines: (row: number) => Point[], alpha: number) => range(5).forEach((row) => {
  b.stroke(lines(row), DARK, 3, 3, alpha * 0.5)
  b.stroke(lines(row), '#fff6dd', 1, 1, alpha)
})

const flower = (b: Brush, { x, y }: Point, size: number, turn: number, [light, dark]: readonly [string, string], alpha: number) => {
  for (const [grow, color] of [[2, DARK], [0, dark], [-2, light]] as const) range(5).forEach((i) => {
    const angle = (i / 5 + turn) * TURN
    b.disc(x + Math.cos(angle) * 8 * size, y + Math.sin(angle) * 8 * size, Math.max(1, 6.5 * size + grow), color, alpha)
  })
  b.disc(x, y, 5 * size, '#c98a1a', alpha)
  b.disc(x, y - 1, 3.6 * size, '#ffe27a', alpha)
}
const starAt = (b: Brush, { x, y }: Point, size: number, turn = 0, alpha = 1) => {
  b.thing('star', { x, y, size, turn, alpha })
}
// Falls out of the sky, with a tail of light
function fallingStar(s: Kit, body: Body, at: number, side: number) {
  const starts = Math.max(0, at - 0.2)
  const from = { x: body.x - s.ahead * (50 + side * 16), y: -16 }
  s.paint(starts, at - starts, (b, k) => {
    const [now, tail] = [between(from, body, ease.in(k)), between(from, body, ease.in(Math.max(0, k - 0.3)))]
    b.ray(now, tail, 6, 1, GOLD[0], 0.6)
    b.ray(now, tail, 3, 1, GOLD[1], 0.9)
    starAt(b, now, 1.4, k)
  })
  s.burst(at, body, rose('star', 5, { count: 12, size: 1, radius: 40 }), GOLD)
  s.paint(at, 0.2, (b, k) => b.hoop(body.x, body.y, 8 + ease.out(k) * 30, GOLD[1], 5, 1 - k))
}

// Lanterns that go round somebody
const lampAt = (me: Body, i: number, count: number, turn: number): Point & { near: boolean } => {
  const angle = (i / count) * TURN + turn
  return { x: me.x + Math.cos(angle) * (me.w * 0.5 + 16), y: me.y - 6 + Math.sin(angle) * 15, near: Math.sin(angle) > 0 }
}
const lantern = (b: Brush, at: Point, size: number, alpha: number, burns = true) => {
  if (burns) b.glow(at.x, at.y + 1, 15 * size, '#ff9a3a', 0.4 * alpha)
  put(b, LANTERN, { ...at, size, alpha: burns ? alpha : alpha * 0.7 })
  if (!burns) b.disc(at.x, at.y + 1, 4 * size, NIGHT[2], alpha)
}

// Telephones and telescopes
export const WIRE_SKILLS: Record<string, Sketch> = {
  // It is for you
  holdTheLine: (s) => {
    const { me, target, ahead } = s
    const hits = 0.23
    const from = { x: me.x + ahead * me.w * 0.3, y: me.top + 8 }
    const way = aheadOf(me, target, ahead)
    const ear = { x: headOf(target).x - way * target.w * 0.42, y: headOf(target).y }
    const phone = (t: number) => between(from, ear, ease.out(span(t, 0, hits)), 40)
    s.paint(0, 0.95, (b, k, t) => {
      const at = phone(t)
      const rattles = t > hits ? Math.round(Math.sin(t * 85)) * (1 - span(k, 0.6, 0.75)) : 0
      cord(b, from, { x: at.x - way * 8, y: at.y + 14 }, fade(k, 0.85))
      put(b, HANDSET, { x: at.x + rattles * 2, y: at.y, size: 1.15, turn: way * (mix(0.5, 0.29, span(t, 0, hits)) - 0.04), flip: way < 0, alpha: fade(k, 0.88) })
    })
    s.paint(hits, 0.4, (b, k) => rings(b, ear, way, k, k < 0.7 ? SPARKS[0] : '#fff3a8'))
    lightning(s, hits, 0.42, from, ear, { colors: SPARKS, thick: 5, bend: 9 })
    s.burst(hits, target, [twinkle('bolt', { count: 8, radius: 34 }), rose('dot', 6, { count: 12, radius: 40 })], SPARKS)
    dare(s, SPARKS[0])
    shell(s, me, SPARKS[0], '#ffffff', 0.42)
  },
  // Everybody on one wire, and nobody hangs up
  partyLine: (s) => {
    const calls = struck(s, 0.44).sort((a, z) => a.at - z.at)
    const tail = { x: s.me.x + s.ahead * s.me.w * 0.2, y: Math.max(14, s.me.top + 2) }
    const poles = calls.map(({ body: foe, at }) => {
      const size = Math.min(1.35, (foe.h + 34) / 78)
      const foot = { x: foe.x + s.ahead * foe.w * 0.32, y: foe.feet - 2 }
      return { foe, at, size, foot, top: { x: foot.x, y: foot.y - 76 * size } }
    })
    poles.forEach(({ foot, size, at }, i) => s.paint(0.03 + i * 0.05, 1 - i * 0.05, (b, k, t) => {
      const shakes = t + 0.03 + i * 0.05 > at && k < 0.8 ? Math.round(Math.sin(t * 70)) : 0
      put(b, POLE, { x: foot.x + shakes, y: foot.y, foot: true, size, tall: pop(k, 0.16), alpha: fade(k, 0.88) })
    }, 'back'))
    const legs = poles.map(({ top, at }, i) => ({ from: poles[i - 1]?.top ?? tail, to: top, at, before: poles[i - 1]?.at ?? 0.22 }))
    legs.forEach(({ from, to, at, before }, i) => {
      s.paint(0.12 + i * 0.05, 0.9 - i * 0.05, (b, k, t) => {
        const hums = Math.sin((t + i) * 60) * (k > 0.3 && k < 0.8 ? 1.5 : 0)
        const line = range(17).map((j) => { const spot = between(from, to, (j / 16) * ease.out(span(k, 0, 0.12)), -16); return { x: spot.x, y: spot.y + hums * Math.sin((j / 16) * Math.PI) } })
        b.stroke(line, WIRE[0], 4, 4, fade(k, 0.88))
        b.stroke(line, WIRE[1], 2, 2, fade(k, 0.88))
      })
      s.paint(before, Math.max(0.05, at - before), (b, k) => {
        const spark = between(from, to, k, -16)
        b.glow(spark.x, spark.y, 20, SPARKS[0], 0.6)
        b.disc(spark.x, spark.y, 6, SPARKS[0])
        b.disc(spark.x, spark.y, 3, SPARKS[1])
      })
      // They were only sitting there
      s.paint(0.2 + i * 0.04, 0.7, (b, _k, t) => {
        const gone = Math.max(0, t + 0.2 + i * 0.04 - before - 0.03)
        const sits = between(from, to, 0.55, -16)
        bird(b, { x: sits.x + gone * 60 * (i % 2 ? 1 : -1), y: sits.y - 5 - gone * 190 }, gone > 0 && Math.floor(t * 22) % 2 > 0, 1 - span(gone, 0.18, 0.34))
      })
    })
    poles.forEach(({ foe, top, at }, i) => {
      lightning(s, at, until(at, 0.34), { x: top.x, y: top.y + 4 }, { x: foe.x, y: foe.y }, { colors: SPARKS, thick: 6, bend: 13 })
      s.paint(at, until(at, 0.4), (b, k) => put(b, HANDSET, { x: foe.x - s.ahead * foe.w * 0.46 + Math.round(Math.sin(k * 40)) * 2, y: headOf(foe).y, turn: s.ahead * 0.25, flip: s.ahead < 0, alpha: fade(k, 0.7) }))
      s.burst(at, foe, [twinkle('bolt', { count: 7, radius: 36 }), rose('dot', 5, { count: 10, radius: 38 })], SPARKS)
      carry(s, foe, s.me, ({ x, y }, k, b) => { b.disc(x, y, 4, SPARKS[0], fade(k)); b.disc(x, y, 2, SPARKS[1], fade(k)) }, { start: Math.min(0.72, at + 0.06) + i * 0.02, lasts: 0.22, arc: 40 })
    })
    shell(s, s.me, SPARKS[0], '#ffffff', 0.62)
    s.shake(0.44)
  },

  // Now everybody knows where to look
  lookClosely: (s) => {
    const { me, target, ahead } = s
    const hits = 0.23
    const [radius, grows] = [30, 1.9]
    const head = headOf(target)
    const glass = (t: number) => {
      const near = between({ x: me.x + ahead * me.w * 0.5, y: me.top }, { x: head.x, y: head.y + 6 }, ease.both(span(t, 0, 0.16)), 34)
      const wanders = span(t, 0.16, 0.3) * (1 - span(t, 0.5, 0.6))
      return { x: near.x + Math.sin(t * 13) * 7 * wanders, y: near.y + Math.cos(t * 11) * 4 * wanders }
    }
    const size = (k: number) => radius * pop(k, 0.12) * (1 - ease.in(span(k, 0.86, 1)))
    const lasts = 0.74
    s.paint(0, lasts, (b, k, t) => {
      const at = glass(t)
      const angle = 0.95
      const wide = size(k)
      const [root, tip] = [{ x: at.x - ahead * Math.cos(angle) * wide, y: at.y + Math.sin(angle) * wide }, { x: at.x - ahead * Math.cos(angle) * wide * 2.1, y: at.y + Math.sin(angle) * wide * 2.1 }]
      b.stroke([root, tip], DARK, 12, 12)
      b.stroke([root, tip], '#83583a', 8, 8)
      b.disc(at.x, at.y, wide, '#dff3ff')
    })
    s.echo(0, lasts, (_k, t) => {
      const at = glass(t)
      return { x: at.x + (target.x - at.x) * grows, y: at.y + (target.feet - at.y) * grows, size: grows }
    }, { of: target, frame: F.idle[0], lens: (k, t) => ({ ...glass(t), radius: Math.max(0, size(k) - 1) }) })
    s.paint(0, lasts, (b, k, t) => {
      const at = glass(t)
      const wide = size(k)
      if (wide < 4) return
      b.hoop(at.x, at.y, wide + 5, DARK, 7)
      b.hoop(at.x, at.y, wide + 4, BRASS[1], 5)
      b.hoop(at.x, at.y, wide + 3, BRASS[2], 1)
      b.stroke(range(6).map((i) => ({ x: at.x + Math.cos(-2.5 + i * 0.16) * wide * 0.74, y: at.y + Math.sin(-2.5 + i * 0.16) * wide * 0.74 })), '#ffffff', 4, 2, 0.9)
    })
    // The sun gets in, right where it hurts
    s.paint(hits - 0.05, 0.24, (b, k, t) => {
      const at = glass(t + hits - 0.05)
      const bright = Math.sin(Math.min(1, k * 1.2) * Math.PI)
      b.ray({ x: at.x - ahead * 46, y: -8 }, at, 20, 12, '#fff3a8', 0.5 * bright)
      b.glow(at.x, at.y, 26 * bright, GOLD[0], 0.8)
    })
    s.burst(hits, head, rose('star', 6, { count: 16, size: 1, radius: 48 }), GOLD)
    s.paint(0.44, 0.58, (b, k) => pencil(b, { x: target.x, y: target.y }, target.w * 0.62 + 6, target.h * 0.6 + 4, ease.both(span(k, 0, 0.42)), fade(k, 0.84)))
  },
  // First it takes aim. It lands when nobody thinks of it any more
  longShot: (s) => (s.blows.length ? arrives(s, s.blows[0]!) : takesAim(s)),
}

const crosshair = (b: Brush, { x, y }: Point, radius: number, turn: number, color: string, alpha: number) => {
  b.hoop(x, y, radius + 2, DARK, 6, alpha)
  b.hoop(x, y, radius + 1, color, 4, alpha)
  range(4).forEach((i) => {
    const angle = (i / 4 + turn) * TURN
    const [a, z] = [radius * 0.45, radius * 1.3].map((far) => ({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far })) as [Point, Point]
    b.stroke([a, z], DARK, 5, 5, alpha)
    b.stroke([a, z], color, 3, 3, alpha)
  })
}
function takesAim(s: Kit) {
  const { me, target, ahead } = s
  const eye = { x: me.x + ahead * me.w * 0.42, y: me.top + me.h * 0.16 }
  s.paint(0, 1, (b, k) => b.wash(NIGHT[2], 0.34 * span(k, 0, 0.12) * fade(k, 0.84)), 'floor')
  // Steps are counted before the wind is
  s.paint(0.06, 0.92, (b, k) => range(24).forEach((i) => {
    if (i / 24 > ease.out(span(k, 0, 0.36))) return
    const at = between(eye, target, (i + 0.5) / 24, 18)
    b.rect(at.x - 1, at.y - 1, 4, 3, i % 4 ? '#fff6dd' : '#ff8a7a', fade(k, 0.8))
  }))
  const wanders = (t: number) => {
    const loose = 1 - ease.out(span(t, 0, 0.52))
    return { x: target.x + Math.sin(t * 9) * 40 * loose, y: target.y - 2 + Math.cos(t * 7) * 26 * loose }
  }
  s.paint(0, 1, (b, k, t) => {
    const locked = t > 0.54
    const radius = mix(54, 27, ease.both(span(t, 0, 0.52))) * (1 + 0.24 * Math.sin(span(t, 0.54, 0.68) * Math.PI))
    crosshair(b, wanders(t), radius, 0.1 * (1 - ease.out(span(t, 0, 0.54))), locked ? '#ff5a4a' : '#fff6dd', span(t, 0, 0.06) * fade(k, 0.86))
    if (locked) b.disc(target.x, target.y - 2, 4, '#ff5a4a', fade(k, 0.86))
  })
  s.burst(0.54, target, twinkle('star', { count: 6, radius: 40 }), ['#ff8a7a', '#fff6dd'])
  // And a feather, to see where the air goes
  s.paint(0.1, 0.8, (b, k) => range(3).forEach((i) => {
    const share = (k * 1.3 + i * 0.3) % 1
    const at = between(eye, target, share, 34 + i * 9)
    b.stroke([{ x: at.x, y: at.y }, { x: at.x - ahead * 14, y: at.y + 3 }], '#cfeee0', 2, 1, 0.8 * Math.sin(share * Math.PI))
  }))
}
function arrives(s: Kit, { body, at }: { body: Body; at: number }) {
  const { me, ahead } = s
  const from = s.wide ? { x: ahead > 0 ? -30 : s.width + 30, y: Math.max(20, me.top - 24) } : { x: me.x, y: ahead * (body.y - me.y) > 0 ? me.top : me.y }
  const past = between(from, body, 1.5)
  s.paint(0, at + 0.1, (b, k) => crosshair(b, body, 27 + 20 * (1 - ease.out(span(k, 0, 0.5))), 0, '#ff5a4a', fade(k, 0.85)))
  s.paint(at - 0.09, 0.09, (b, k) => {
    const now = between(from, body, k)
    b.ray(now, between(from, body, Math.max(0, k - 0.7)), 9, 1, '#cfeee0', 0.7)
    b.ray(now, between(from, body, Math.max(0, k - 0.45)), 5, 1, '#ffffff', 1)
    b.disc(now.x, now.y, 8, BRASS[0])
    b.disc(now.x, now.y, 6, BRASS[2])
  })
  // The air needs a moment to close again
  s.paint(at, 0.42, (b, k) => {
    b.ray(from, body, 2, 7 * (1 - k), '#eafff4', 0.8 * (1 - k))
    b.ray(body, past, 9 * (1 - k), 1, '#eafff4', 0.8 * (1 - k))
    range(5).forEach((i) => { const spot = between(from, body, (i + 1) / 6); b.hoop(spot.x, spot.y, 5 + ease.out(k) * (9 + i * 3), '#cfeee0', 3, 1 - k) })
  })
  s.burst(at, body, rose('dot', 8, { count: 26, size: 2, radius: 64 }), ['#cfeee0', '#ffffff', BRASS[2]])
  s.paint(at, 0.26, (b, k) => b.hoop(body.x, body.y, 12 + ease.out(k) * 52, '#ffffff', 7, 1 - k))
  shock(s, at, body, { reach: 90, rings: 2, color: '#cfeee0' })
  s.shake(at, 'big')
}

// Music, stars and water
export const SONG_SKILLS: Record<string, Sketch> = {
  // One, two, and the high one
  quickNotes: (s) => {
    const { target, ahead } = s
    const half = target.w * 0.5 + 34
    const climbs = (share: number, row: number) => ({ x: target.x + ahead * share * half, y: target.feet - 8 - row * 9 - (share + 1) * target.h * 0.18 })
    s.paint(0, 1.02, (b, k) => stave(b, (row) => range(15).map((i) => climbs(-1 + (i / 14) * 2 * ease.out(span(k, 0, 0.14)), row)), fade(k, 0.85)), 'back')
    volley(s, 3, 0.17, 0.14, [target]).forEach(({ at }, i) => {
      const big = 1.7 + i * 0.4
      // Its player stands close in front
      const spot = { x: target.x + ahead * (i * 0.46 - 0.34) * target.w, y: target.feet - 14 - i * target.h * 0.36 }
      s.paint(Math.max(0, at - 0.1), 0.1, (b, k) => put(b, NOTES[i]!, { ...between({ x: spot.x - ahead * 60, y: spot.y + 26 }, spot, ease.in(k)), size: big, turn: -ahead * 0.06 * (1 - k) }))
      s.paint(at, Math.min(0.42, 1.06 - at), (b, k) => put(b, NOTES[i]!, { x: spot.x, y: spot.y - 5 * ease.out(k), size: big * (1 + 0.4 * Math.sin(span(k, 0, 0.4) * Math.PI)), alpha: fade(k, 0.6) }))
      s.paint(at, 0.2, (b, k) => {
        b.hoop(spot.x, spot.y, 14 + ease.out(k) * (24 + i * 9), TUNES[i]!, 6, 1 - k)
        b.hoop(spot.x, spot.y, 10 + ease.out(k) * (18 + i * 9), '#ffffff', 2, 1 - k)
      })
      s.burst(at, spot, rose('note', 4 + i, { count: 6 + i * 3, size: 1, radius: 34 + i * 8 }), [TUNES[i]!, '#ffffff'])
    })
  },
  // So fast that every note comes into flower
  trill: (s) => {
    const { me, ahead } = s
    const mouth = { x: me.x + ahead * me.w * 0.36, y: me.top + me.h * 0.3 }
    const end = { x: s.foeMid.x + ahead * 20, y: Math.max(40, s.foeMid.top + 4) }
    const flows = (share: number, row: number, t: number) => {
      const at = between(mouth, end, share, 34)
      return { x: at.x, y: at.y + (row - 2) * (2 + share * 6) + Math.sin(share * 9 - t * 11) * 9 * share }
    }
    s.paint(0, 0.98, (b, k, t) => stave(b, (row) => range(25).map((i) => flows((i / 24) * ease.out(span(k, 0, 0.3)), row, t)), 0.9 * fade(k, 0.8)), 'back')
    range(9).forEach((i) => s.paint(0.05 + i * 0.05, 0.4, (b, k, t) => put(b, NOTES[i % 3]!, { ...flows(k, i % 5, t + i * 0.05), size: 0.9, alpha: fade(k, 0.7) }), 'back'))
    volley(s, 5, 0.39, 0.09).forEach(({ body, at }, i) => {
      const lands = { x: body.x + (luck(i + 2) - 0.5) * body.w * 0.6, y: body.y - 10 + (luck(i + 6) - 0.5) * body.h * 0.5 }
      s.paint(at - 0.16, 0.16, (b, k) => put(b, NOTES[i % 3]!, { ...between(flows(0.55, 2, at), lands, ease.in(k), 30), size: 1.4, turn: k * ahead * 0.12 }))
      s.paint(at, 0.34 - Math.max(0, at - 0.72), (b, k) => flower(b, lands, 1.25 * pop(k, 0.35), k * 0.12, PETALS[i % 3]!, fade(k, 0.6)))
      s.burst(at, lands, rose('petal', 5, { count: 9, size: 1, radius: 34 }), ['#ff9ab4', '#ffd0dc', TUNES[i % 3]!])
    })
    // It is never quite where it was
    range(4).forEach((i) => s.echo(0.5 + i * 0.09, 0.2, (k) => ({ x: me.x + (i % 2 ? 1 : -1) * 20 * ease.out(k), y: me.feet - 4, alpha: 0.5 * (1 - k) }), { frame: F.idle[0], tint: 'rgb(170 255 210 / 0.5)', layer: 'back' }))
  },

  // Gone, there and back again. The star is somebody else's problem now
  fetch: (s) => {
    const { me, target, ahead } = s
    const way = aheadOf(me, target, ahead)
    const far = { x: target.x + way * 30, y: target.feet - 8 }
    const bounces = (k: number) => ({ x: mix(me.x, far.x, k), y: mix(me.feet, far.y, k) - Math.abs(Math.cos(k * Math.PI * 1.5)) * 46 * (1 - k * 0.5) })
    s.paint(0, 0.24, (b, k) => { range(4).forEach((i) => starAt(b, bounces(Math.max(0, k - i * 0.06)), 1.3 - i * 0.24, k * 2, 1 - i * 0.24)) })
    range(2).forEach((i) => s.echo(0.03 + i * 0.045, 0.28, (k) => ({ x: mix(me.x, far.x, ease.both(k)), y: mix(me.feet, target.feet, k) - Math.abs(Math.sin(k * 9)) * 7, alpha: (0.95 - i * 0.5) * fade(k, 0.75), flip: way !== ahead }), { frame: F.strike, tint: 'rgb(120 160 255 / 0.3)', layer: 'back' }))
    // Up you get
    s.paint(0.22, 0.5, (b, k) => [-1, 0, 1].forEach((lane) => {
      const y = target.feet - (k * 1.5 % 1) * target.h - 6
      const x = target.x + lane * target.w * 0.42
      b.stroke([{ x: x - 8, y: y + 8 }, { x, y }, { x: x + 8, y: y + 8 }], '#fff6cf', 4, 4, Math.sin(k * Math.PI))
    }))
    s.paint(0.2, 0.7, (b, k) => starAt(b, { x: target.x, y: Math.max(14, target.top - 12 - Math.sin(k * 7) * 3) }, 1.7 * pop(k, 0.3), Math.sin(k * 9) * 0.04, fade(k, 0.8)))
    s.burst(0.22, target, orbit('star', { count: 7, size: 1, radius: 36 }), GOLD)
    const falls = s.blows[0] ?? { body: s.foes[Math.min(1, s.foes.length - 1)]!, at: 0.52 }
    if (falls.body && falls.at < 0.88) fallingStar(s, falls.body, falls.at, 1)
  },
  // Stand back a little
  shakeItOff: (s) => {
    const { me } = s
    range(7).forEach((i) => s.echo(i * 0.045, 0.1, () => ({ x: me.x + (i % 2 ? 7 : -7), y: me.feet, turn: (i % 2 ? 1 : -1) * 0.018, alpha: 0.62 }), { frame: F.idle[0], tint: 'rgb(150 180 255 / 0.35)' }))
    s.paint(0, 0.36, (b, k, t) => [-1, 1].forEach((way) => range(3).forEach((i) => {
      const x = me.x + way * (me.w * 0.56 + 6 + i * 6 + (Math.floor(t * 30) % 2) * 4)
      b.stroke(range(5).map((j) => { const angle = (j / 4 - 0.5) * 1.1; return { x: x + way * Math.cos(angle) * 6, y: me.y + Math.sin(angle) * (22 + i * 7) } }), '#ffffff', 3, 3, fade(k, 0.7))
    })))
    range(20).forEach((i) => s.paint(0.03 + i * 0.013, 0.42, (b, k) => {
      const angle = -Math.PI * (0.05 + luck(i) * 0.9)
      const out = (44 + luck(i + 8) * 70) * ease.out(k)
      starAt(b, { x: me.x + Math.cos(angle) * out, y: me.y + Math.sin(angle) * out + 60 * k * k }, 0.5 + luck(i + 3) * 0.6, k * (i % 2 ? 2 : -2), fade(k, 0.6))
    }))
    volley(s, 4, 0.44, 0.1).forEach(({ body, at }, i) => {
      const from = { x: me.x, y: me.top }
      s.paint(at - 0.24, 0.24, (b, k) => {
        const [now, tail] = [between(from, body, ease.both(k), 88), between(from, body, ease.both(Math.max(0, k - 0.2)), 88)]
        b.ray(now, tail, 5, 1, GOLD[0], 0.7)
        starAt(b, now, 1.7, k * 1.5)
      })
      s.paint(at, 0.2, (b, k) => b.hoop(body.x, body.y, 8 + ease.out(k) * 32, GOLD[1], 5, 1 - k))
      s.burst(at, body, rose('star', 5 + (i % 2), { count: 12, size: 1, radius: 42 }), SPARKS)
    })
    s.team.forEach((mate, i) => s.burst(0.5 + i * 0.05, mate, geyser('plus', { count: 7 }), HEALS))
  },

  // From very high up, and flat
  bellyFlop: (s) => {
    const { me, target, ahead } = s
    const hits = 0.17
    // It turns around its feet, so they start further back
    const heels = target.x - ahead * me.h * 0.6
    s.paint(0, hits, (b, k) => b.disc(target.x, target.feet, mix(8, target.w * 0.86, ease.in(k)), '#10182e', 0.5, 0.26), 'back')
    range(3).forEach((i) => s.echo(i * 0.012, hits, (k) => ({ x: heels - ahead * 34 * (1 - k), y: mix(-24 - i * 26, target.y + 6, ease.in(k)), turn: ahead * 0.25, size: 1.2, alpha: 0.95 - i * 0.34 }), { frame: F.strike, tint: i ? 'rgb(120 200 255 / 0.6)' : undefined }))
    s.echo(hits, 0.15, (k) => ({ x: heels, y: target.y + 6 + k * 8, turn: ahead * 0.25, size: 1.2, wide: 0.62, tall: 1.12, alpha: fade(k, 0.4) }), { frame: F.hurt })
    splash(s, hits, target, { wide: target.w + 20, tall: target.h + 40, lasts: 0.6, colors: WATER, layer: 'back' })
    splash(s, hits + 0.02, { ...target, feet: target.feet + 8 }, { wide: target.w * 0.86, tall: target.h * 0.5, lasts: 0.5, colors: WATER })
    shock(s, hits, target, { reach: 150, rings: 3, color: WATER[0], lasts: 0.55 })
    s.paint(hits, 0.14, (b, k) => b.hoop(target.x, target.y, 20 + ease.out(k) * 60, '#ffffff', 8, 1 - k))
    s.foes.filter(({ id }) => id !== target.id).forEach((foe, i) => {
      const at = Math.min(0.5, s.blows.find(({ body }) => body.id === foe.id)?.at ?? 0.32 + i * 0.05)
      range(5).forEach((n) => s.paint(at - 0.13, 0.13, (b, k) => {
        const spot = between(target, { x: foe.x + (n - 2) * 8, y: foe.y + (n % 2) * 10 }, k, 40 + n * 7)
        b.disc(spot.x, spot.y, 5, WATER[2])
        b.disc(spot.x, spot.y, 3, WATER[0])
      }))
      splash(s, at, foe, { wide: foe.w * 0.6, tall: 30, lasts: 0.4, colors: WATER })
    })
    s.shake(hits, 'big')
  },
  // Left boot, right boot. As it was planned
  gracefulLanding: (s) => {
    const { me, target, ahead } = s
    const steps = volley(s, 2, 0.33, 0.2, [target])
    const spot = (i: number) => ({ x: target.x + ahead * (i ? 17 : -15), y: target.top + target.h * (i ? 0.62 : 0.5), feet: target.feet })
    // It comes in on the water
    s.paint(0, 0.33, (b, k) => range(2).forEach((lane) => {
      const wake = range(15).map((i) => { const share = (i / 14) * ease.in(k); const at = between({ x: me.x, y: me.feet }, { x: target.x, y: target.feet }, share); return { x: at.x, y: at.y + lane * 7 + Math.sin(i * 1.4) * 2 } })
      b.stroke(wake, WATER[2], 2, 7, 0.8)
      b.stroke(wake, WATER[1], 1, 3)
    }), 'back')
    steps.forEach(({ at }, i) => {
      const foot = spot(i)
      s.paint(at - 0.13, 0.13, (b, k) => {
        const down = ease.in(k)
        put(b, BOOT, { x: foot.x - ahead * 40 * (1 - down), y: mix(-20, foot.y, down), size: 1.7, turn: -ahead * 0.09 * (1 - down), flip: ahead < 0, foot: true })
      })
      s.paint(at, 0.3, (b, k) => put(b, BOOT, { x: foot.x + ahead * 7 * ease.out(k), y: foot.y - 12 * ease.in(span(k, 0.4, 1)), size: 1.7, turn: ahead * 0.05 * Math.sin(k * 8), flip: ahead < 0, foot: true, tall: 1 - 0.28 * Math.sin(span(k, 0, 0.4) * Math.PI), alpha: fade(k, 0.6) }))
      splash(s, at, foot, { wide: target.w * (0.7 + i * 0.25), tall: target.h * (0.6 + i * 0.3), lasts: Math.min(0.36, 1 - at), colors: WATER, layer: 'back' })
      s.paint(at, 0.18, (b, k) => b.hoop(foot.x, foot.y, 8 + ease.out(k) * 32, '#ffffff', 6, 1 - k))
      s.shake(at, i ? 'big' : 'small')
    })
    // Somebody in the front row liked it
    range(3).forEach((i) => s.paint(0.64 + i * 0.04, 0.34, (b, k) => b.thing('thrownRose', { ...between({ x: target.x - ahead * (80 - i * 60), y: s.height + 12 }, { x: target.x + (i - 1) * 26, y: target.feet + 6 }, ease.out(k), 40), turn: k * (i % 2 ? 1 : -1), alpha: fade(k, 0.8) })))
  },
}

// A pouch that keeps things and a cloak that keeps lights
export const POUCH_SKILLS: Record<string, Sketch> = {
  // Somebody thought of it in time
  rainyDay: (s) => {
    const { me, target, ahead } = s
    const top = { x: target.x, y: Math.max(40, target.top - 2) }
    const cloud = { x: target.x, y: Math.max(16, top.y - 58) }
    s.thing('cloud', 0, 0.94, (k, t) => ({ ...cloud, x: cloud.x + Math.sin(t * 5) * 3, size: 1.1 * pop(k, 0.14), alpha: fade(k, 0.86) }), 'back')
    const canopy = (x: number) => top.y - 30 * Math.sqrt(Math.max(0, 1 - ((x - top.x) / 44) ** 2))
    range(64).forEach((i) => s.paint(0.06 + luck(i) * 0.6, 0.15, (b, k) => {
      const x = top.x + (luck(i + 64) - 0.5) * 122
      const stops = Math.abs(x - top.x) < 43 ? canopy(x) : target.feet
      const y = mix(cloud.y + 10, stops, k)
      b.rect(x, y - 9, 2, 9, i % 3 ? WATER[0] : WATER[1], 0.9)
      if (k > 0.8) b.rect(x + (i % 2 ? 4 : -4), stops - 4, 2, 2, WATER[1])
    }))
    s.paint(0.04, 0.92, (b, k, t) => {
      const open = ease.back(span(t, 0.05, 0.17))
      put(b, UMBRELLA, { x: top.x, y: top.y + 26, foot: true, size: 1.3, wide: Math.max(0.16, open), tall: 1.12 - 0.12 * open, turn: Math.sin(t * 7) * 0.008, alpha: span(t, 0, 0.03) * fade(k, 0.87) })
    })
    s.burst(0.22, target, geyser('plus', { count: 10 }), HEALS)
    s.paint(0.2, 0.5, (b, k) => b.hoop(target.x, target.feet, 10 + ease.out(k) * 42, SPARKS[0], 4, 1 - k, 0.26), 'back')
    // What the storm had left over
    const store = { x: me.id === target.id ? me.x - ahead * 54 : me.x, y: me.id === target.id ? me.y : Math.max(22, me.top - 18) }
    lightning(s, 0.36, 0.16, cloud, { x: top.x, y: canopy(top.x) }, { colors: SPARKS, thick: 6, bend: 8 })
    range(4).forEach((i) => s.paint(0.42 + i * 0.03, 0.2, (b, k) => {
      const at = between({ x: top.x, y: canopy(top.x) }, store, ease.both(k), 26)
      b.disc(at.x, at.y, 5 - i * 0.7, SPARKS[0])
      b.disc(at.x, at.y, 2, SPARKS[1])
    }))
    s.paint(0.3, 0.7, (b, k, t) => gauge(b, store, t < 0.32 ? 1 : t < 0.38 ? 2 : 3, pop(k, 0.2), fade(k, 0.84)))
    s.burst(0.64, store, twinkle('bolt', { count: 5, radius: 20 }), SPARKS)
  },
  // Four corners each, and nothing gets round them
  squareUp: (s) => {
    const { me } = s
    const gives = Math.max(0, s.held) > 0
    s.team.forEach((mate, i) => {
      const [side, floor] = [25, mate.feet + 10]
      const places = [[-1, 0], [1, 0], [0, 0], [-1, 1], [1, 1]] as const
      places.forEach(([column, row], n) => {
        const lands = 0.16 + i * 0.05 + n * 0.045
        const at = { x: mate.x + column * Math.max(side, mate.w * 0.36), y: floor - row * side }
        s.paint(lands - 0.12, 0.12, (b, k) => put(b, BLOCK, { x: at.x, y: mix(-10, at.y, ease.in(k)), foot: true, turn: 0.05 * (1 - k) * (n % 2 ? 1 : -1) }))
        s.paint(lands, 0.98 - lands, (b, k, t) => {
          const lands = Math.sin(span(t, 0, 0.1) * Math.PI)
          put(b, BLOCK, { ...at, foot: true, tall: 1 - lands * 0.2, wide: 1 + lands * 0.1, alpha: fade(k, 0.86) })
        }, row ? 'back' : 'front')
      })
      const done = 0.4 + i * 0.05
      s.paint(done, 0.3, (b, k) => { for (const [grow, color] of [[2, SPARKS[0]], [0, '#ffffff']] as const) frame(b, mate.x, floor - side, side * 1.62 + grow + k * 8, side + grow + k * 8, color, 1 - k) })
      if (gives || mate.id === me.id) range(3).forEach((n) => carry(s, me, mate, ({ x, y }, _k, b) => { b.disc(x, y, 5 - n, SPARKS[0]); b.disc(x, y, 2, SPARKS[1]) }, { start: done + n * 0.03, lasts: 0.2, arc: 46 }))
      s.burst(done + 0.22, mate, twinkle('bolt', { count: 6, radius: 34 }), SPARKS)
    })
    s.shake(0.38)
  },

  // There is always a hook free
  oneMoreLamp: (s) => {
    const { me, target, ahead } = s
    const own = target.id === me.id
    const from = { x: me.x + ahead * me.w * 0.24, y: me.y }
    const prey = own ? { x: me.x + ahead * (me.w * 0.5 + 34), y: me.y - 18 } : { x: target.x, y: target.y - 6 }
    const { flip, turn } = towards(from, prey)
    const count = Math.min(6, s.held + 1)
    const joins = 0.46
    const spot = (t: number) => (t < 0.2 ? between(from, prey, ease.out(t / 0.2), 14) : between(prey, { x: me.x + ahead * 6, y: me.top - 4 }, ease.both(span(t, 0.23, joins)), 30))
    s.paint(0, joins, (b, _k, t) => {
      const at = spot(t)
      const sleeve = range(13).map((i) => between(from, at, i / 12, 12))
      b.stroke(sleeve, '#0d0a24', 12, 8)
      b.stroke(sleeve, NIGHT[0], 8, 5)
      const shut = t > 0.19
      if (!shut) b.disc(prey.x, prey.y, 9 + Math.sin(t * 40), '#c3a8ff')
      if (!shut) b.disc(prey.x - 1, prey.y - 1, 5, '#ffffff')
      if (shut) b.glow(at.x, at.y, 22, '#c3a8ff', 0.5)
      put(b, shut ? SHUT_HAND : OPEN_HAND, { ...at, size: 1.5, flip, turn })
    })
    s.paint(0.19, 0.16, (b, k) => b.hoop(prey.x, prey.y, mix(34, 8, k), '#c3a8ff', 4, 1 - k * 0.4))
    for (const layer of ['back', 'front'] as const) range(count).forEach((i) => s.paint(i ? 0 : joins, i ? 1 : 1 - joins, (b, k, t) => {
      const at = lampAt(me, i, count, (i ? t : t + joins) * 2.4 + 1.2)
      if (at.near !== (layer === 'front')) return
      lantern(b, at, i ? 1 : 1.35 * pop(k, 0.3), fade(k, 0.85))
    }, layer))
    s.burst(joins, { x: me.x, y: me.top }, rose('star', 5, { count: 10, size: 1, radius: 30 }), ['#ffc04a', '#fffbe0', '#c3a8ff'])
    shell(s, me, '#7a64c8', '#ffd98a', 0.48)
  },
  // Out they go, all of them, and it is very dark in there
  lastLamp: (s) => {
    const { me } = s
    const count = Math.min(6, s.held || 3)
    const opens = 0.2
    s.paint(0, 1, (b, k) => b.wash(NIGHT[2], 0.6 * span(k, 0, 0.14) * fade(k, 0.82)), 'floor')
    for (const layer of ['back', 'front'] as const) range(count).forEach((i) => s.paint(0, 0.98, (b, k, t) => {
      const at = lampAt(me, i, count, t * 3)
      if (at.near === (layer === 'front')) lantern(b, at, 1.2 * pop(k, 0.1), fade(k, 0.8), t < opens + i * 0.02)
    }, layer))
    const calls = struck(s, 0.44)
    calls.forEach(({ body: foe, at }, f) => {
      range(count).forEach((i) => {
        const starts = opens + i * 0.02
        const lands = { x: foe.x + (luck(i + f * 7) - 0.5) * foe.w * 0.7, y: foe.y + (luck(i + f * 5 + 2) - 0.5) * foe.h * 0.6 }
        s.paint(starts, Math.max(0.1, at - starts + i * 0.012), (b, k) => {
          const loops = (share: number) => {
            const spot = between(lampAt(me, i, count, starts * 3), lands, ease.in(share), 60 + i * 12 - f * 14)
            const swirl = Math.sin(share * Math.PI) * 20
            return { x: spot.x + Math.cos(share * 9 + i * 2) * swirl, y: spot.y + Math.sin(share * 9 + i * 2) * swirl }
          }
          b.stroke(range(9).map((j) => loops(Math.max(0, k - 0.26 + (j / 8) * 0.26))), i % 2 ? '#ffc04a' : '#c3a8ff', 1, 5, 0.8)
          starAt(b, loops(k), 0.9 + (i % 2) * 0.3, k * 2)
        })
      })
      s.paint(at, 0.24, (b, k) => { b.glow(foe.x, foe.y, 40 * (1 - k), '#ff9a3a', 0.7); b.hoop(foe.x, foe.y, 10 + ease.out(k) * 42, '#fffbe0', 6, 1 - k) })
      s.burst(at, foe, [rose('star', 6, { count: 14 + count, size: 1, radius: 52 }), twinkle('star', { count: count * 2, delay: 0.08 })], ['#ffc04a', '#fffbe0', '#c3a8ff'])
    })
    s.team.forEach((mate, i) => {
      s.paint(0.56 + i * 0.04, 0.4, (b, k) => starAt(b, { x: mate.x, y: mix(mate.top - 34, mate.y, ease.both(k)) }, 0.9 * (1 - k * 0.4), k, fade(k, 0.7)))
      s.burst(0.66 + i * 0.04, mate, geyser('plus', { count: 7 }), HEALS)
    })
    s.shake(0.44)
  },
}

function frame(b: Brush, x: number, y: number, wide: number, tall: number, color: string, alpha: number) {
  b.rect(x - wide, y - tall, wide * 2, 3, color, alpha)
  b.rect(x - wide, y + tall - 3, wide * 2, 3, color, alpha)
  b.rect(x - wide, y - tall, 3, tall * 2, color, alpha)
  b.rect(x + wide - 3, y - tall, 3, tall * 2, color, alpha)
}
