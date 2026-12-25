import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { geyser, rose } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, shock, sky, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { curve, memory, pointing, spikes } from './shore-pieces'

const TURN = Math.PI * 2
const NIGHT = ['#cdeefb', '#ffffff', '#6a7cf0'] as const
const MANE = ['#7df0c0', '#46c8e0', '#6a7cf0', '#a85cf0', '#c3a8ff'] as const
const STORM = ['#48646f', '#7d9ea8', '#22363f'] as const
const ARM = ['#2a7d92', '#79cfda', '#123c50'] as const
const WIND = ['#a9dcd6', '#ffffff', '#4fae9a'] as const

function twinkling(b: Brush, { x, y }: Point, size: number, color: string, alpha = 1) {
  b.rect(x - size, y, size * 2 + 1, 1, color, alpha)
  b.rect(x, y - size, 1, size * 2 + 1, color, alpha)
  b.rect(x - 1, y - 1, 3, 3, color, alpha)
}

// Five ways down, each across the last
const DIVES: readonly Point[] = [{ x: -1, y: -0.72 }, { x: 0.9, y: -0.8 }, { x: -0.86, y: 0.5 }, { x: 0.95, y: 0.44 }, { x: 0.06, y: -1.1 }]

function stormRing(s: Kit, from: number, lasts: number, part: 'far' | 'near', stays: boolean) {
  const count = 64
  s.paint(from, lasts, (b, k, t) => {
    // The near half blows out below
    const away = stays ? 0 : ease.in(span(k, 0.7, 1)) * 90
    const open = 1 + 0.5 * (1 - ease.out(span(t, 0, 0.6)))
    const onRing = (angle: number, out: number): Point => ({ x: s.width / 2 + Math.cos(angle) * s.width * 0.55 * open * out, y: s.height * 0.46 + Math.sin(angle) * s.height * 0.51 * open * out + away })
    const isPart = (angle: number) => (Math.sin(angle) > 0.35) === (part === 'near')
    const puffs = range(count).map((i) => {
      const angle = (i / count) * TURN + luck(i) * 0.12 + t * 2.3
      return { i, angle, ...onRing(angle, 1 + (luck(i + 9) - 0.4) * 0.16), big: (11 + luck(i) * 17) * (0.9 + Math.sin(angle) * 0.16) }
    }).filter(({ angle }) => isPart(angle))
    puffs.forEach(({ x, y, big }) => b.disc(x, y + 2, big + 5, STORM[2], 1, 0.82))
    puffs.forEach(({ i, x, y, big }) => b.disc(x, y, big, i % 3 ? STORM[0] : '#3a545f', 1, 0.78))
    puffs.forEach(({ i, x, y, big }) => i % 2 && b.disc(x, y - big * 0.4, big * 0.6, STORM[1], 1, 0.42))
    // What makes it a storm and not a cloud
    range(18).forEach((i) => {
      const start = (i / 18) * TURN + t * (3.6 + luck(i) * 1.6)
      const line = range(7).map((j) => start + j * 0.05)
      if (line.every(isPart)) b.stroke(line.map((angle) => onRing(angle, 0.86 + luck(i + 4) * 0.2)), i % 3 ? '#a9dcd6' : '#ffffff', 1, 3, 0.85)
    })
  }, part === 'far' ? 'floor' : 'front', stays)
}

interface Lash { at: Point; since: number | null }
const lashes = memory(() => new Map<number, Lash>())
const armRoot = (s: Kit, i: number) => {
  const { x, w, feet, top } = s.foeMid
  const side = [-0.62, 0.62, -0.2, 0.24][i % 4]!
  // Four out of the ground, four out of the dark
  return i < 4
    ? { root: { x: x + side * w, y: feet + (i < 2 ? 4 : -14) }, rest: { x: x + side * w * 0.74 + (i % 2 ? -14 : 14), y: Math.max(16, top - 12 - (i % 3) * 8) }, up: true }
    : { root: { x: x + side * w * 1.1 + 12, y: -14 }, rest: { x: x + side * w * 0.9 + (i % 2 ? 16 : -16), y: Math.max(26, top * 0.6) }, up: false }
}
function rainArm(b: Brush, root: Point, tip: Point, { up, t, seed, thick, coil }: { up: boolean; t: number; seed: number; thick: number; coil: number }) {
  const turnsTo = tip.x > root.x ? 1 : -1
  const lift = up ? -1 : 1
  const path = curve([
    root, { x: mix(root.x, tip.x, 0.12) + Math.sin(t * 3 + seed) * 9, y: mix(root.y, tip.y, 0.42) + lift * 10 },
    { x: mix(root.x, tip.x, 0.5) + Math.sin(t * 3 + seed + 1.4) * 12, y: mix(root.y, tip.y, 0.8) + lift * 12 }, tip,
    // Rolled up at the end
    ...range(5).map((i) => {
      const [angle, size] = [-Math.PI / 2 + (i + 1) * 1.1, (10 - i * 1.5) * coil]
      return { x: tip.x + turnsTo * Math.cos(angle) * size, y: tip.y - lift * (10 * coil + Math.sin(angle) * size) }
    }),
  ], 6)
  b.stroke(path, ARM[2], thick + 4, 5)
  b.stroke(path, ARM[0], thick, 3)
  b.stroke(path.map(({ x, y }, i) => ({ x: x - thick * 0.24 * (1 - i / path.length), y: y - 1 })), ARM[1], Math.max(1, thick * 0.2), 1)
  path.forEach(({ x, y }, i) => {
    if (i % 3 !== 1 || i > path.length - 14) return
    const size = Math.max(1.6, thick * 0.24 * (1 - i / path.length))
    b.disc(x + thick * 0.2, y + 1, size + 1, ARM[2])
    b.disc(x + thick * 0.2, y + 1, size, '#cfe9c8')
  })
  // It is made of rain, and it drips
  range(5).forEach((i) => {
    const from = path[(i * 4 + 3) % path.length]!
    const fall = (t * 1.8 + luck(i + seed)) % 1
    b.rect(from.x, from.y + fall * 34, 2, 5, '#79cfda', 1 - fall)
  })
}

export const SHORE_SKY: Record<string, UltimateScene> = {
  // The light goes out, the stars take aim, and there is no sound at all
  polarNight: scene({
    rise: 1040, strike: 480, move: 'leap', dark: 0.75, shots: { rise: { on: 'all', zoom: 1.04 }, strike: { on: 'target', zoom: 1.4 } },
    onRise: (s) => {
      sky(s, 0, 0.3, '#04050f', 0.92)
      starfield(s, 0.24, { count: 46, color: '#cdeefb' })
      const { target } = s
      const reach = Math.max(target.w, target.h) * 0.62
      s.paint(0.1, 0.94, (b, k) => b.glow(s.me.x, s.me.y, 22 + k * 22, '#46e0a8', 0.32 * k), 'back')
      s.paint(0.2, 0.84, (b, _, t) => {
        const close = ease.both(span(t, 0, 0.46))
        const locked = t > 0.62
        const spin = (1 - ease.out(span(t, 0, 0.62))) * 0.34
        const ring = range(12).map((i) => {
          const angle = (i / 12 + spin) * TURN
          const goal = { x: target.x + Math.cos(angle) * reach * (i % 3 ? 1 : 1.24), y: target.y + Math.sin(angle) * reach * (i % 3 ? 1 : 1.24) }
          return between({ x: luck(i) * s.width, y: luck(i + 60) * s.height * 0.6 }, goal, close)
        })
        ring.forEach((star, i) => twinkling(b, star, (i % 3 ? 2 : 4) + (locked ? 1 : 0), i % 3 ? '#cdeefb' : '#ffffff'))
        if (close < 1) return
        b.hoop(target.x, target.y, reach, locked ? '#ffffff' : '#8fd0ee', locked ? 2 : 1, locked ? 1 : 0.7)
        if (!locked) return
        for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) b.stroke([{ x: target.x + x * reach * 1.3, y: target.y + y * reach * 1.3 }, { x: target.x + x * reach * 0.62, y: target.y + y * reach * 0.62 }], '#ffffff', 2, 1)
      })
      s.paint(0.82, 0.22, (b, k) => b.hoop(target.x, target.y, reach * (1 + ease.out(k) * 0.7), '#cdeefb', 2, 1 - k))
    },
    onStrike: (s) => {
      const { target } = s
      // Its mane is all one sees of it
      MANE.forEach((tint, i) => s.echo(0.02 + i * 0.035, 0.3, (k) => ({ ...between({ x: s.me.x, y: s.me.feet }, { x: target.x - s.ahead * 34, y: target.feet }, k, 64), alpha: (0.9 - i * 0.14) * (1 - span(k, 0.8, 1)) }), { tint, frame: F.strike, layer: 'back' }))
      const [a, z] = [{ x: target.x - s.ahead * 210, y: target.y + 112 }, { x: target.x + s.ahead * 210, y: target.y - 112 }]
      s.paint(0.29, 0.3, (b, k) => {
        const [head, tail] = [ease.out(span(k, 0, 0.3)), ease.in(span(k, 0.4, 1))]
        if (tail >= 1) return
        const spot = (share: number, off: number) => { const { x, y } = between(a, z, share); return { x, y: y + off } }
        const thick = 13 * (1 - span(k, 0.3, 1))
        b.poly([spot(tail, 0), spot(mix(tail, head, 0.55), -thick - 3), spot(head, 0), spot(mix(tail, head, 0.55), thick + 3)], '#6a7cf0')
        b.poly([spot(tail, 0), spot(mix(tail, head, 0.55), -thick), spot(head, 0), spot(mix(tail, head, 0.55), thick)], '#ffffff')
      })
      s.flash(0.32, '#ffffff', 0.42)
    },
    onHit: (s, at) => {
      spikes(s, 0, { ...at, feet: at.feet + 8 }, { count: 11, tall: 74, wide: at.w * 0.66, lasts: 0.52, colors: ['#8fd0ee', '#ffffff', '#3f5fa8'] })
      s.burst(0.02, at, [rose('crystal', 7, { count: 30, size: 2, radius: 72 }), geyser('flake', { count: 16, size: 2 })], NIGHT)
      shock(s, 0, at, { reach: 150, rings: 2, color: '#cdeefb' })
      s.shake(0, 'big')
    },
  }),

  // All around them it storms, and out of it comes a kite, again and again
  eyeOfTheStorm: scene({
    rise: 1000, strike: 260, move: 'aloft', dark: 0.5, shot: 110, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      sky(s, 0, 0.6, '#1c2f3c', 0.5)
      stormRing(s, 0.04, 0.96, 'far', true)
      stormRing(s, 0.04, 1.2, 'near', false)
      // Quiet in the middle
      s.paint(0.4, 0.5, (b, k) => {
        b.ray({ x: s.width / 2, y: -12 }, { x: s.width / 2, y: s.foeMid.feet + 14 }, s.width * 0.1, s.width * 0.24, '#fff6cf', 0.13 * k)
        b.disc(s.width / 2, s.foeMid.feet + 14, s.width * 0.24, '#fff6cf', 0.2 * k, 0.16)
      }, 'floor', true)
      for (const [when, left, right] of [[0.42, 0.06, 0.3], [0.62, 0.7, 0.95], [0.86, 0.36, 0.64]] as const) lightning(s, when, 0.16, { x: s.width * left, y: 8 }, { x: s.width * right, y: 14 }, { thick: 3, bend: 9, layer: 'floor', colors: ['#ffe27a', '#ffffff', '#c98a1a'] })
    },
    onShot: (s, at, count) => {
      const way = DIVES[(count - 1) % DIVES.length]!
      const from = { x: at.x + s.ahead * way.x * 170, y: at.y + way.y * 130 }
      const to = { x: at.x - s.ahead * way.x * 74, y: at.y - way.y * 56 }
      const turn = pointing(from, to) + 0.25
      const lean = turn > 0.5 ? turn - 1 : turn
      s.echo(0, 0.24, (k) => ({ ...between(from, to, ease.both(k)), foot: false, turn: lean, size: 1, alpha: 1 - span(k, 0.8, 1) }), { frame: F.strike })
      s.paint(0, 0.26, (b, k) => {
        const [head, tail] = [ease.both(span(k, 0, 0.92)), ease.in(span(k, 0.3, 1))]
        for (const off of [-9, 0, 9]) {
          const spot = (share: number) => { const { x, y } = between(from, to, share); return { x: x + off * way.y, y: y - off * way.x * s.ahead } }
          b.stroke([spot(tail), spot(Math.max(tail, head - 0.12))], off ? '#a9dcd6' : '#ffffff', 1, off ? 3 : 6, 0.95)
        }
      })
    },
    onHit: (s, at, count) => {
      s.burst(0, at, rose('streak', 4 + count, { count: 16 + count * 4, radius: 38 + count * 6 }), WIND)
      if (count < 5) return s.shake(0)
      s.shake(0, 'big')
      s.flash(0, '#e8fbf6', 0.38)
      lightning(s, 0, 0.26, { x: at.x + 30, y: 0 }, { x: at.x, y: at.feet }, { colors: ['#ffe27a', '#ffffff', '#c98a1a'], thick: 6 })
      shock(s, 0, at, { reach: 170, rings: 3, color: '#dff3ef' })
    },
  }),

  // Eight arms, and every one of them is rain
  eightArms: scene({
    rise: 1000, strike: 260, move: 'float', dark: 0.62, shot: 90, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'foes', zoom: 1.06 } },
    onRise: (s) => {
      sky(s, 0, 0.6, '#0d2330', 0.62)
      s.paint(0.1, 0.5, (b, k, t) => range(60).forEach((i) => {
        const fall = (t * 2.6 + luck(i)) % 1
        b.rect(luck(i + 20) * (s.width + 40) - fall * 16 * s.ahead, fall * s.height, 1 + (i % 2), 8, i % 3 ? '#4f9fb8' : '#a6ecf0', 0.8 * k)
      }), 'floor', true)
      range(8).forEach((i) => {
        const { root, rest, up } = armRoot(s, i)
        const draw = (front: boolean) => (b: Brush, _: number, t: number) => {
          const out = ease.back(span(t, 0, 0.42))
          const lash = lashes(s).get(i)
          if (lash && lash.since === null) lash.since = t
          const age = lash ? t - lash.since! : Infinity
          // There in no time, back at leisure
          const hit = age < 0.1 ? ease.in(age / 0.1) : 1 - ease.both(span(age, 0.16, 0.56))
          if (front !== (age < 0.3)) return
          const calm = { x: rest.x + Math.sin(t * 2.6 + i) * 9, y: rest.y + Math.cos(t * 2.1 + i) * 6 }
          const tip = lash ? between(calm, lash.at, hit) : calm
          rainArm(b, root, between(root, tip, out), { up, t, seed: i * 1.7, thick: 15 * Math.min(1, out + 0.2), coil: lash ? 1 - hit * 0.9 : 1 })
        }
        s.paint(0.12 + i * 0.07, 0.6, draw(false), 'back', true)
        s.paint(0.12 + i * 0.07, 0.6, draw(true), 'front', true)
        if (up) s.burst(0.14 + i * 0.07, { x: root.x, y: root.y - 30 }, geyser('drop', { count: 10 }), ARM)
      })
      s.paint(0.1, 0.8, (b, k) => range(4).forEach((i) => { const { root } = armRoot(s, i); b.disc(root.x, root.y, 17 * ease.out(k), '#17506a', 0.9, 0.3); b.disc(root.x, root.y, 12 * ease.out(k), '#2f93a8', 0.9, 0.3) }), 'floor', true)
    },
    onShot: (s, at, count) => { lashes(s).set((count * 5) % 8, { at: { x: at.x + (luck(count) - 0.5) * 16, y: at.y + (luck(count + 4) - 0.5) * 20 }, since: null }) },
    onHit: (s, at, count) => {
      const lean = luck(count) * TURN
      const [x, y] = [Math.cos(lean) * 44, Math.sin(lean) * 44]
      s.paint(0, 0.16, (b, k) => b.stroke([{ x: at.x - x, y: at.y - y }, { x: at.x + x * k, y: at.y + y * k }], '#ffffff', 2, 5, 1 - span(k, 0.5, 1)))
      s.burst(0, at, rose('drop', 5, { count: 14 + count * 2, radius: 34 + count * 3 }), ARM)
      if (count < 8) return
      s.shake(0, 'big')
      s.flash(0, '#a6ecf0', 0.36)
      shock(s, 0, at, { reach: 150, rings: 3, color: '#a6ecf0' })
    },
  }),
}
