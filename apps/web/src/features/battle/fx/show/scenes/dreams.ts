import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { dome, geyser, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, shock, sky, smoke, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { ONCE_MORE } from './dreams-clock'
import { ROOM } from './dreams-inn'
import { inside } from './night-pieces'

const TURN = Math.PI * 2
const EMBER = ['#ff8a2e', '#ffd84a', '#fffbe0'] as const
const PANE = ['#ffe27a', '#fff6cf'] as const
const CURRENT = ['#7fe6ff', '#ffffff', '#2f8fc4'] as const

const SIGNS = {
  '?': ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
} as const
function says(b: Brush, { x, y }: Point, sign: keyof typeof SIGNS, grown: number, dot = 2) {
  if (grown < 0.3) return
  const [w, h] = [(sign === '?' ? 6 : 3) * dot, 5 * dot].map((half) => Math.round(half * grown)) as [number, number]
  b.rect(x - w - 1, y - h, w * 2 + 2, h * 2, '#1b1433')
  b.rect(x - w, y - h - 1, w * 2, h * 2 + 2, '#1b1433')
  b.rect(x - w, y - h, w * 2, h * 2, '#fffaf0')
  b.poly([{ x: x - 3 * dot, y: y + h }, { x: x + dot, y: y + h }, { x: x - 4 * dot, y: y + h + 4 * dot }], '#fffaf0')
  if (grown < 0.9) return
  SIGNS[sign].forEach((row, j) => [...row].forEach((cell, i) => cell === '#' && b.rect(x + (i - 2.5) * dot, y + (j - 3) * dot, dot, dot, sign === '?' ? '#5b3fae' : '#c2503f')))
}

// A street that was not there a moment ago
interface Home extends Point { kind: 'crookedHouse' | 'narrowHouse'; flip: boolean; window: Point; wakes: number }
function street(s: Kit): Home[] {
  const ground = s.wide ? Math.min(s.teamMid.feet, s.foeMid.feet) - 16 : s.foeMid.feet - 8
  const count = Math.max(3, Math.round(s.width / 66))
  const first = Math.floor(count * 0.4)
  return range(count).map((i) => {
    const [x, y, flip] = [((i + 0.5) / count) * s.width, ground - (i % 3) * 5, i % 4 > 1]
    const kind = i % 2 ? 'narrowHouse' : 'crookedHouse'
    const spot = kind === 'narrowHouse' ? { x: 0, y: -59 } : { x: -12, y: -40 }
    // One, a pause, one more, and then the whole street
    const away = (Math.abs(i - first) * 2 - Number(i > first)) / (count - 1)
    return { x, y, kind, flip, window: { x: x + spot.x * (flip ? -1 : 1), y: y + spot.y }, wakes: i === first ? 0.6 : 0.76 + 0.34 * ease.out(away / 2) }
  })
}
const ALL_ON = 1.1
const GOOD_NIGHT = 2.5

// Someone in there cannot sleep either
function neighbour(b: Brush, { x, y }: Point, t: number, seed: number) {
  const up = ease.back(span(t, 0, 0.18))
  const [nod, foot] = [Math.round(Math.sin(t * 12 + seed) * 1), y + 7]
  b.rect(x - 3, foot - 4 * up, 6, 4 * up, '#2a2f57')
  if (up < 0.8) return
  b.disc(x + nod, foot - 5, 3, '#2a2f57')
  for (const way of [-1, 1]) b.rect(x + nod + way * 2 - 1, foot - 10 - (seed % 2), 2, 3 + (seed % 2), '#2a2f57')
}

// The light of a window, as it lies on the floor
function pane(b: Brush, { x, feet }: Pick<Body, 'x' | 'feet'>, half: number, slant: number, alpha: number) {
  const corner = (u: number, v: number) => ({ x: x + u * half + v * half * 0.5 * slant, y: feet + 2 + v * half * 0.3 })
  for (const [u, v] of [[-1, -1], [0.08, -1], [-1, 0.08], [0.08, 0.08]] as const) b.poly([corner(u, v), corner(u + 0.92, v), corner(u + 0.92, v + 0.92), corner(u, v + 0.92)], PANE[0], alpha)
}

const domeOf = ({ teamMid, wide: beside }: Kit) => {
  const wide = teamMid.w / 2 + 16
  return { x: teamMid.x, y: teamMid.feet + 5, wide, tall: Math.min(teamMid.feet - 40, teamMid.h + (beside ? 20 : 6)) }
}
// Half an egg that stands on the floor
function glass(b: Brush, { x, y, wide, tall }: ReturnType<typeof domeOf>, color: string, alpha: number, thick = 0) {
  const edge = (cut: number) => range(29).map((i) => ({ x: x - Math.cos((i / 28) * Math.PI) * (wide - cut), y: y - Math.sin((i / 28) * Math.PI) ** 0.8 * (tall - cut) }))
  const foot = (cut: number) => range(15).map((i) => ({ x: x + Math.cos((i / 14) * Math.PI) * (wide - cut), y: y + Math.sin((i / 14) * Math.PI) * (wide - cut) * 0.1 }))
  if (thick) b.poly([...edge(0), ...edge(thick).reverse()], color, alpha)
  else b.poly([...edge(0), ...foot(0)], color, alpha)
}
function gleam(b: Brush, { x, y, wide, tall }: ReturnType<typeof domeOf>, alpha: number) {
  const along = (from: number, to: number) => range(8).map((i) => { const a = mix(from, to, i / 7) * Math.PI; return { x: x - Math.cos(a) * wide * 0.86, y: y - Math.sin(a) * tall * 0.84 } })
  b.stroke(along(0.14, 0.34), '#ffffff', 5, 3, alpha)
  b.stroke(along(0.38, 0.42), '#ffffff', 3, 3, alpha)
}

// The reel stands where it stood
const winchOf = ({ me, wide }: Kit) => ({ x: me.x, feet: me.feet + 4, tip: { x: me.x, y: me.feet - (wide ? 84 : 80) } })
const inOrder = (s: Kit) => [...s.foes].sort((a, b) => (s.wide ? (a.x - b.x) * s.ahead : a.x - b.x))
const overboard = (s: Kit, last: Body) => ({ x: last.x + (s.wide ? s.ahead : 1) * (last.w / 2 + 26), y: last.y - 22 })

function wire(b: Brush, points: Point[], alpha = 1) {
  b.stroke(points, '#5a2a20', 5, 5, alpha)
  b.stroke(points, '#dd7b3e', 3, 3, alpha)
  b.stroke(points, '#ffb27a', 1, 1, alpha)
}
// From the reel through everybody, tight or not
function wholeLine(s: Kit, slack: number, seconds: number) {
  const foes = inOrder(s)
  const stops = [winchOf(s).tip, ...foes.map(({ x, y }) => ({ x, y })), overboard(s, foes.at(-1)!)]
  return stops.slice(1).flatMap((stop, leg) => range(13).map((i) => {
    const spot = between(stops[leg]!, stop, i / 12, -(leg ? 8 : 26) * (0.35 + slack))
    return { x: spot.x, y: spot.y + Math.sin((i / 12) * Math.PI * 3 + seconds * 60) * 2 * (1 - slack) }
  }))
}
const loops = (b: Brush, foe: Body, tight: number, alpha = 1) => range(3).forEach((i) => {
  const [y, wide] = [foe.y - 9 + i * 9, foe.w * mix(0.78, 0.44, tight)]
  b.hoop(foe.x, y + 1, wide + 1, '#5a2a20', 5, alpha, 0.28)
  b.hoop(foe.x, y, wide, i % 2 ? '#ffb27a' : '#dd7b3e', 3, alpha, 0.28)
})
// What else was in the water
function catches(s: Kit, b: Brush, seconds: number, slack: number) {
  const foes = inOrder(s)
  const [first, next] = [foes[0]!, foes[1] ?? { ...foes[0]!, ...overboard(s, foes[0]!) }]
  const swing = Math.sin(seconds * 7) * 0.05
  const near = between(winchOf(s).tip, first, s.wide ? 0.62 : 0.5, -26 * (0.35 + slack))
  b.thing('bigFloat', { x: near.x, y: near.y + 14 + Math.sin(seconds * 9) * 2, turn: swing * 0.6 })
  const hook = between(first, next, 0.5, -8 * (0.35 + slack))
  b.stroke([hook, { x: hook.x, y: hook.y + 6 }], '#5a6488', 2)
  b.thing('oldBoot', { x: hook.x + swing * 40, y: hook.y + 24, turn: swing * 2 - 0.06, flip: s.ahead < 0 })
}

export const DREAMS: Record<string, UltimateScene> = {
  // Three in the morning, and a small voice
  stillUp: scene({
    rise: 1100, strike: 560, move: 'stand', dark: 0.5, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'foes', zoom: 1.06 } },
    onRise: (s) => {
      const homes = street(s)
      sky(s, 0, 0.3, '#0c1238', 0.86)
      starfield(s, 0.05, { count: 34, color: '#cfd8ff' })
      homes.forEach(({ x, y, kind, flip, window, wakes }, i) => {
        s.paint(0.02 + luck(i) * 0.12, 0.26, (b, k, age) => {
          const t = age + 0.02 + luck(i) * 0.12
          const asleep = i !== 1 && t > GOOD_NIGHT + luck(i + 9) * 0.5
          const frame = asleep ? 0 : t > ALL_ON ? 2 : t > wakes ? 1 : 0
          const jump = Math.sin(span(t, wakes, wakes + 0.14) * Math.PI) * 0.05
          b.thing(kind, { x, y, foot: true, flip, frame, tall: ease.back(k) + jump, wide: 1.2 - 0.2 * k - jump })
          if (frame) neighbour(b, window, t - wakes, i)
          if (frame === 2) b.glow(window.x, window.y, 26, PANE[0], 0.24)
        }, 'floor', true)
        s.paint(wakes + 0.05, 0.5, (b, k, t) => says(b, { x: window.x + 17, y: Math.max(32, window.y - 18) }, '!', ease.back(span(t, 0, 0.12)) * (1 - span(k, 0.8, 1)) || 0), 'back')
      })
      s.paint(0.24, 0.62, (b, k, t) => says(b, { x: inside(s, s.me.x + s.ahead * s.me.w * 0.3, 22), y: Math.max(40, s.me.top - 18) }, '?', ease.back(span(t, 0, 0.14)) * (1 - span(k, 0.86, 1)), 3))
    },
    onStrike: (s) => {
      const homes = street(s)
      // Every window finds somebody
      s.foes.forEach((foe, i) => {
        const near = [...homes].sort((a, z) => Math.abs(a.x - foe.x) - Math.abs(z.x - foe.x)).slice(0, 2)
        near.forEach((home, n) => s.paint(0.04 + (i * 2 + n) * 0.03, 0.42, (b, k) => {
          const reach = ease.out(span(k, 0, 0.6))
          b.ray(home.window, between(home.window, { x: foe.x, y: foe.feet }, reach), 5, 5 + 15 * reach, n ? PANE[1] : PANE[0], 0.4)
        }, 'front', 'phase'))
      })
      s.foes.forEach((foe) => s.paint(0.26, 0.24, (b, k) => pane(b, foe, 40 * ease.back(k), s.ahead, 0.75), 'floor', true))
      // And everybody on this side gets a cup of company
      s.team.forEach((mate, i) => s.paint(0.1 + i * 0.06, 0.3, (b, k) => pane(b, mate, 32 * ease.back(k), -s.ahead, 0.5), 'floor', true))
      s.burst(0.24, s.team, geyser('star', { count: 9 }), PANE)
      s.flash(0.5, PANE[1], 0.5)
      s.shake(0.5, 'big')
    },
    onHit: (s, at) => {
      s.paint(0, 0.34, (b, k) => {
        const [half, gap] = [20 + ease.out(k) * 24, 2 + k * 5]
        for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) b.rect(at.x + (u < 0 ? -half : gap), at.y + (v < 0 ? -half : gap), half - gap, half - gap, k < 0.3 ? '#ffffff' : PANE[0], (1 - k) * 0.85)
      })
      s.burst(0.02, at, rose('star', 6, { count: 24, radius: 52 }), [...PANE, '#ff8a2e'])
    },
  }),

  // Handle with care
  thisWayUp: scene({
    rise: 1080, strike: 780, move: 'hiccup', dark: 0.5, shots: { rise: { on: 'team', zoom: 1.1 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      const { me } = s
      const bubble = domeOf(s)
      range(22).forEach((i) => s.paint(luck(i) * 0.26, 0.22, (b, k) => {
        const angle = (i / 22) * TURN
        const spot = (far: number) => ({ x: me.x + Math.cos(angle) * far, y: me.y + Math.sin(angle) * far * 0.8 })
        b.stroke([spot(mix(130, 24, ease.in(k))), spot(mix(98, 20, ease.in(k)))], i % 2 ? '#eafff4' : '#a8ecca', 1, 4, k)
      }))
      s.paint(0.46, 0.62, (b, _, t) => {
        // Out of a small mouth, slowly, then all at once
        const grown = ease.both(span(t, 0, 0.5)) ** 1.4
        const wobble = Math.sin(t * 30) * 3 * (1 - grown)
        const at = { x: mix(me.x + s.ahead * me.w * 0.3, bubble.x, grown), y: mix(me.y + 8, bubble.y, grown), wide: mix(5, bubble.wide, grown) + wobble, tall: mix(9, bubble.tall, grown) - wobble }
        glass(b, at, '#c4321a', 0.34)
        glass(b, at, EMBER[0], 0.95, 9)
        glass(b, at, EMBER[1], 1, 5)
        glass(b, at, EMBER[2], 1, 2)
      }, 'front', 'phase')
      s.paint(0.46, 0.6, (b, k) => b.glow(bubble.x, bubble.y - 20, 40 + k * bubble.wide, EMBER[0], 0.36 * k), 'back', 'phase')
      s.burst(0.98, s.team, dome('dot', { count: 18, size: 2 }), EMBER)
    },
    onStrike: (s) => {
      const bubble = domeOf(s)
      const top = { x: bubble.x, y: bubble.y - bubble.tall }
      s.paint(0, 0.42, (b, k) => {
        const hot = 1 - k
        glass(b, bubble, '#a8ecca', 0.2 * k + 0.02)
        glass(b, bubble, '#c4321a', 0.34 * hot)
        glass(b, bubble, '#3f9a7c', k, 5)
        glass(b, bubble, '#d8fff0', k, 2)
        glass(b, bubble, EMBER[0], 0.95 * hot, 9)
        glass(b, bubble, EMBER[1], hot, 5)
        gleam(b, bubble, k)
      }, 'front', true)
      // All that heat has to go somewhere
      s.foes.forEach((foe, i) => range(7).forEach((n) => s.paint(0.24 + i * 0.03 + n * 0.024, 0.4, (b, k) => {
        const spot = between({ x: bubble.x + s.ahead * bubble.wide * 0.5, y: bubble.y - bubble.tall * 0.6 }, foe, ease.in(k), 40 + luck(n + i * 7) * 34)
        const size = (7 - n * 0.7) * (0.6 + 0.6 * k)
        b.disc(spot.x, spot.y, size, EMBER[0])
        b.disc(spot.x, spot.y, size * 0.6, EMBER[1])
        b.disc(spot.x, spot.y, size * 0.3, EMBER[2])
      })))
      shock(s, 0.2, { x: bubble.x, y: bubble.y }, { reach: s.width * 0.7, rings: 3, lasts: 0.6, color: EMBER[0] })
      // Wrong. Then right
      s.paint(0.06, 0.16, (b, k, t) => {
        const right = ease.back(span(t, 0.36, 0.6))
        const hop = Math.sin(span(t, 0.34, 0.6) * Math.PI) * 26
        const squash = 1 - 0.24 * Math.sin(span(t, 0.15, 0.27) * Math.PI)
        b.thing('crateLabel', { x: top.x, y: mix(-30, top.y - 8, ease.in(k)) - hop, turn: 0.5 + 0.5 * right + (t > 0.2 && t < 0.36 ? Math.sin(t * 40) * 0.008 : 0), tall: squash, wide: 2 - squash })
      }, 'front', true)
      s.shake(0.22)
      // Tick
      s.paint(0.62, 0.3, (b, k) => {
        const at = { x: bubble.x - bubble.wide * 0.66, y: bubble.y - bubble.tall * 0.72 }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) b.stroke([{ x: at.x + dx * 2, y: at.y + dy * 2 }, { x: at.x + dx * 15 * ease.out(k), y: at.y + dy * 15 * ease.out(k) }], '#ffffff', 3, 1, 1 - k)
      })
      s.flash(0.7, EMBER[1], 0.3)
      s.shake(0.72, 'big')
    },
    onHit: (s, at) => {
      s.burst(0, at, [rose('flame', 6, { count: 26, size: 2, radius: 46 }), geyser('flame', { count: 12, size: 2 })], EMBER)
      smoke(s, 0.06, { x: at.x, y: at.feet - 6 }, { count: 7, reach: 32, size: 9, colors: ['#ffd9a8', '#c9886a', '#7a4a4e'], layer: 'back' })
    },
  }),

  // One end always was loose
  wholeLine: scene({
    rise: 1060, strike: 820, move: 'gone', dark: 0.48, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'foes', zoom: 1.05 } },
    onRise: (s) => {
      const { x, feet, tip } = winchOf(s)
      const far = overboard(s, inOrder(s).at(-1)!)
      s.paint(0.1, 0.26, (b, k, t) => {
        // Click, click, click, and then no more clicks
        const wound = t < 0.5 ? Math.floor(t * 9) : 4 - Math.floor((t - 0.5) * 22)
        const jolt = t < 0.5 ? Math.max(0, 1 - ((t * 9) % 1) * 3) * 3 : Math.sin(t * 80)
        b.thing('winch', { x: x + jolt * -s.ahead, y: feet, foot: true, flip: s.ahead < 0, tall: ease.back(k), wide: 1.3 - 0.3 * k, frame: ((wound % 4) + 4) % 4 })
      }, 'back', 'phase')
      smoke(s, 0.1, { x, y: feet }, { count: 7, reach: 36, size: 9, lasts: 0.4, rise: 6, colors: ['#ffe2b8', '#d8a878', '#a87a5a'], layer: 'back' })
      s.paint(0.58, 0.48, (b, k, t) => {
        const head = ease.out(k)
        const path = range(25).map((i) => between(tip, far, (i / 24) * head, s.wide ? 46 : 40)).map((spot) => ({ x: spot.x, y: Math.max(20, spot.y) }))
        wire(b, path)
        const end = path.at(-1)!
        b.glow(end.x, end.y, 16, CURRENT[0], 0.7)
        b.disc(end.x, end.y, 4 + Math.sin(t * 60), CURRENT[1])
        range(3).forEach((i) => { const back = path[Math.max(0, 21 - i * 3)]!; b.disc(back.x, back.y, 2, CURRENT[0]) })
      }, 'front', 'phase')
      s.burst(0.58, tip, rose('dot', 5, { count: 14, size: 2 }), CURRENT)
      s.shake(0.58)
    },
    onStrike: (s) => {
      const { x, feet } = winchOf(s)
      const foes = inOrder(s)
      const slackAt = (t: number) => 1 - ease.in(span(t, 0.36, 0.56))
      s.paint(0, 0.82, (b, _, t) => {
        const pull = t > 0.36 && t < 0.56 ? Math.floor(t * 40) : 0
        b.thing('winch', { x: x - s.ahead * (t > 0.36 && t < 0.6 ? 3 : 0), y: feet, foot: true, flip: s.ahead < 0, frame: pull % 4 })
      }, 'back', 'phase')
      s.paint(0, 0.82, (b, _, t) => {
        // It comes down on them from the far end
        const down = ease.in(span(t, 0, 0.2))
        const path = wholeLine(s, slackAt(t), t).map((spot, i, all) => ({ x: spot.x, y: mix(Math.min(spot.y, 30 + luck(i % 5) * 4), spot.y, Math.min(1, down * (1.3 + i / all.length))) }))
        wire(b, path)
        if (down === 1) catches(s, b, t, slackAt(t))
        foes.forEach((foe, i) => { const on = span(t, 0.18 + i * 0.05, 0.3 + i * 0.05); if (on) loops(b, foe, ease.back(on) * (1 - slackAt(t) * 0.5)) })
        // Here it comes
        if (t < 0.58) return
        const spark = path[Math.floor(span(t, 0.58, 0.8) * (path.length - 1))]!
        b.glow(spark.x, spark.y, 26, CURRENT[0], 0.8)
        b.disc(spark.x, spark.y, 6, CURRENT[1])
        b.stroke(path.slice(0, 1 + Math.floor(span(t, 0.58, 0.8) * (path.length - 1))), CURRENT[0], 5, 3, 0.8)
      }, 'front', 'phase')
      s.shake(0.2)
      s.shake(0.56)
      s.flash(0.8, CURRENT[0], 0.4)
    },
    onHit: (s, at, count) => {
      const { x, feet, tip } = winchOf(s)
      const foes = inOrder(s)
      const last = count >= foes.length
      const end = last ? 0.5 : 0.3
      s.paint(0, last ? end + 0.1 : end, (b, _, t) => b.thing('winch', { x: x + (last ? Math.sin(t * 90) * 2 : 0), y: feet, foot: true, flip: s.ahead < 0, frame: last ? Math.floor(t * 26) % 4 : 0, tall: 1 - 0.7 * ease.in(span(t, end, end + 0.1)) }), 'back', last ? false : 'phase')
      s.paint(0, end, (b, k, t) => {
        const path = wholeLine(s, last ? 0 : 0.15, t)
        const home = last ? ease.in(span(k, 0.24, 1)) : 0
        if (home === 1) return
        const left = path.slice(0, Math.max(2, Math.ceil(path.length * (1 - home))))
        wire(b, left)
        b.stroke(left, CURRENT[t * 24 % 2 < 1 ? 0 : 1], 2, 2, 0.8 * (1 - k))
        if (!home) { catches(s, b, t, 0); foes.forEach((foe) => loops(b, foe, 1)) }
        // The boot comes too. It always does
        else { const boot = left.at(-1)!; b.thing('oldBoot', { x: boot.x, y: Math.max(20, boot.y + 8), turn: -k * 2.4 * s.ahead }) }
      }, 'front', 'phase')
      lightning(s, 0, 0.3, { x: at.x - 26, y: at.top - 6 }, { x: at.x + 24, y: at.feet }, { colors: CURRENT, thick: 6 })
      lightning(s, 0.05, 0.24, { x: at.x + 32, y: at.top + 12 }, { x: at.x - 30, y: at.feet - 8 }, { colors: CURRENT, thick: 4 })
      s.burst(0, at, [rose('dot', 7, { count: 28, size: 2, radius: 50 }), twinkle('star', { count: 6 })], CURRENT)
      if (!last) return
      // Wound up again, and first in the queue
      s.burst(end, tip, rose('dot', 6, { count: 16, size: 2 }), ['#dd7b3e', '#ffb27a', '#ffffff'])
      smoke(s, end + 0.04, { x, y: feet - 20 }, { count: 9, reach: 40, size: 12, lasts: 0.45, colors: ['#ffe2b8', '#d8a878', '#a87a5a'] })
      s.echo(end + 0.08, 0.3, (k) => ({ x: s.me.x, y: s.me.feet - Math.sin(k * Math.PI) * 26, foot: true, tall: ease.back(k) }), { frame: F.cast, stays: true })
    },
  }),

  ...ONCE_MORE,
  ...ROOM,
}
