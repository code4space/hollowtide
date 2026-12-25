import type { Point } from '../../elements'
import { drift, rainfall, slash, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span, type Kit, type Stays } from '../kit'
import { cracks, splash } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { amid, blast, debris, inside, puffs, stream, type Three } from './land-kit'

const LEAVES = ['#6cc95a', '#ff9ec4', '#2c7033'] as const
const VENOM = ['#9a4fc4', '#c8f06a', '#4f2370'] as const
const MARSH = ['#3f8f7a', '#bff0cf', '#1f5450'] as const
const CORAL: Three = ['#c9486a', '#ff8f7a', '#ffd8c2']
const PANES = ['#8ff0e0', '#ffe27a', '#ff9ec4', '#a99cff'] as const
const TURN = Math.PI * 2

// Marsh, poison and coral
export const MIRE: Record<string, UltimateScene> = {
  // Every drop of it, and whatever swims inside
  lowWater: scene({
    rise: 1000, strike: 1000, move: 'sing', dark: 0.6, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      marsh(s, 0, 1, (_, t) => ({ level: ease.out(span(t, 0, 0.7)), dry: 0 }), 'phase')
      lilies(s).forEach(({ x, y, i }) => s.thing('lilyPad', 0.3 + i * 0.03, 0.7 - i * 0.03, (k, t) => ({ x: x + Math.sin(t * 2 + i) * 3, y: y + Math.sin(t * 4 + i * 2) * 1.4, frame: i % 3 ? 0 : 1, flip: i % 2 > 0, wide: ease.back(span(k, 0, 0.4)), alpha: span(k, 0, 0.2) }), i % 2 ? 'front' : 'back', 'phase'))
      s.burst(0.5, s.foes, twinkle('bubble', { count: 6, radius: 34 }), MARSH)
    },
    onStrike: (s) => {
      const mouth = { x: s.me.x, y: s.me.feet + 2 }
      marsh(s, 0, 0.8, (k) => ({ level: 1 - ease.in(span(k, 0.55, 1)), dry: ease.both(k) }))
      lilies(s).forEach(({ x, y, i }) => s.thing('lilyPad', 0, 0.42 + luck(i) * 0.36, (k, t) => ({
        x: mix(x, mouth.x, ease.in(k)) + Math.cos(t * 9 + i) * 14 * k * (1 - k) * 3, y: mix(y, mouth.y, ease.in(k)) + Math.sin(t * 9 + i) * 7 * k * (1 - k) * 3, frame: i % 3 ? 0 : 1, flip: i % 2 > 0, alpha: 1 - span(k, 0.9, 1), size: 1,
      }), i % 2 ? 'front' : 'back'))
      // It turns once around whoever drinks
      s.paint(0.1, 0.85, (b, k, t) => range(4).forEach((i) => b.hoop(mouth.x, mouth.y, Math.max(6, (1 - ((k * 2.4 + i / 4) % 1)) * 78), i % 2 ? MARSH[1] : MARSH[0], 3 + Math.round(Math.sin(t * 9) + 1), 0.8 * Math.min(1, k * 5) * (1 - span(k, 0.8, 1)), 0.24)), 'back')
      // Foam on its way there
      range(26).forEach((i) => s.paint(0.04 + luck(i) * 0.5, 0.26, (b, k) => {
        const row = mix(Math.min(s.foeMid.feet, s.teamMid.feet) - 8, s.height - 6, luck(i + 30))
        const spot = between({ x: s.foeMid.x + (luck(i + 8) - 0.5) * s.foeMid.w, y: s.cast.wide ? row : s.foeMid.feet + 8 }, { x: mouth.x, y: s.cast.wide ? row : mouth.y }, ease.in(k))
        if (s.cast.wide) b.rect(spot.x, spot.y, 14 + luck(i) * 22, 2, i % 2 ? MARSH[1] : '#ffffff', 0.9)
        else b.rect(spot.x, spot.y, 2, 12 + luck(i) * 16, i % 2 ? MARSH[1] : '#ffffff', 0.9)
      }))
      s.foes.forEach((foe, i) => {
        s.paint(0.24, 0.6, (b, k) => b.glow(foe.x, foe.y, 14 + 18 * Math.sin(k * Math.PI), '#c8ffb0', 0.5 * (1 - k)), 'front')
        stream(s, 0.26 + i * 0.05, 0.72, foe, { x: s.me.x, y: s.me.y }, { count: 18, colors: ['#c8ffb0', '#fff8c4', '#6cc95a'], arc: 44, wander: 22, size: 3.4 })
      })
      // What is left of the marsh
      cracks(s, 0.6, { ...s.foeMid, feet: s.foeMid.feet + 2 }, { reach: s.foeMid.w * 0.6 + 20, arms: 15, color: '#4a3a2a' })
      s.paint(0.9, 0.4, (b, k) => b.glow(s.me.x, s.me.y, 40 + k * 30, '#c8ffb0', 0.4 * (1 - k * 0.6)), 'back', true)
      s.shake(0.62)
      s.shake(0.94, 'big')
    },
    onHit: (s, at) => {
      puffs(s, 0, { x: at.x, y: at.feet + 3 }, { count: 7, wide: 34, size: 6, lasts: 0.4 })
      s.burst(0, at, twinkle('leaf', { count: 8, radius: 30 }), LEAVES)
    },
  }),

  // Yellow and black. It means what it says
  lastWarning: scene({
    rise: 1080, strike: 440, move: 'blink', dark: 0.75, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'target', zoom: 1.12 } },
    onRise: (s) => {
      tape(s, 0, 1.08, (k) => ease.out(span(k, 0, 0.24)), 'phase')
      const rings = ['#ffd84a', '#1b1330', '#c94cc0', '#1b1330'] as const
      const beat = 0.16
      s.paint(0.2, 0.88, (b, _, t) => {
        const count = 9
        range(count).forEach((i) => {
          const n = count - i
          const far = (n + (t / beat) % 1 - 1) * 15
          const lead = Math.floor(t / beat)
          if (far > 0 && far < ease.out(span(t, 0, 0.5)) * 130) b.disc(s.me.x, s.me.y, far, rings[(((n - lead) % 4) + 4) % 4]!, 0.86 * (1 - far / 190))
        })
      }, 'back', 'phase')
      // First, second, last
      range(3).forEach((i) => {
        const when = 0.34 + i * 0.24
        const at = { x: s.target.x, y: s.target.top + 2 }
        sign(s, when, i < 2 ? 0.24 : 0.26, at, 12 + i * 6, false, i === 2 && 'phase')
        s.shake(when, i < 2 ? 'small' : 'big')
      })
    },
    onStrike: (s) => {
      tape(s, 0, 0.44, () => 1, 'phase')
      // Nothing moves
      s.paint(0, 0.34, (b, k) => b.wash('#120c22', 0.62 * Math.min(1, k * 6)), 'floor', 'phase')
      sign(s, 0, 0.4, { x: s.target.x, y: s.target.top + 2 }, 24, true, 'phase')
      s.paint(0.04, 0.36, (b, k) => range(3).forEach((i) => b.hoop(s.target.x, s.target.y, 20 + (1 - ease.in(k)) * (60 + i * 26), i % 2 ? '#c94cc0' : '#ffd84a', 4, Math.min(1, k * 3))), 'front', 'phase')
    },
    onHit: (s, at) => {
      tape(s, 0, 0.5, (k) => 1 - ease.in(k))
      blast(s, 0, at, { reach: 66, lasts: 0.36, colors: ['#1b1330', '#c94cc0', '#ffd84a'], points: 12 })
      s.burst(0, at, slash(2, { size: 5 }), ['#ffd84a', '#ffffff', '#c94cc0'])
      s.burst(0.05, s.foes, rainfall('bubble', { count: 12, size: 1 }), ['#c94cc0', '#ffd84a', '#7a2f86'])
      s.flash(0, '#ffe27a', 0.42)
      s.shake(0, 'big')
    },
  }),

  // To be taken once, by somebody else
  strongMedicine: scene({
    rise: 1060, strike: 780, move: 'stand', dark: 0.5, shots: { rise: { on: 'team', zoom: 1.04 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      const at = phial(s)
      const mouth = { x: at.x, y: at.y - 44 }
      const layer = s.cast.wide ? 'back' : 'front'
      s.thing('bottle', 0, 0.3, (k) => ({ x: at.x, y: mix(at.y + 90, at.y, ease.back(k)), alpha: span(k, 0, 0.3), frame: 0 }), layer)
      s.thing('bottle', 0.3, 0.76, (k, t) => ({ x: at.x + Math.round(Math.sin(t * 50) * (k < 0.14 ? 1.5 : 0)), y: at.y + Math.sin(t * 6) * 2, frame: span(k, 0.36, 1) * 4.3 }), layer, 'phase')
      s.thing('cork', 0, 0.4, (k) => ({ x: at.x, y: mix(at.y + 90, at.y, ease.back(Math.min(1, k / 0.75))) - 47, alpha: span(k, 0, 0.3) }), layer)
      debris(s, 0.4, mouth, at.y + 46, 'cork', { count: 1, reach: 50, up: 260, spread: 0 })
      blast(s, 0.4, mouth, { reach: 18, lasts: 0.2, colors: ['#8fd6b4', '#d9f5e6', '#ffffff'], layer })
      s.shake(0.4)
      s.team.forEach((mate, i) => range(4).forEach((n) => wisp(s, 0.44 + i * 0.05 + n * 0.08, { x: mate.x + (luck(n + i * 4) - 0.5) * 30, y: mate.y + (luck(n + 9) - 0.5) * 30 }, mouth, n + i)))
    },
    onStrike: (s) => {
      const at = phial(s)
      const over = { x: s.foeMid.x - s.ahead * 26, y: Math.max(50, s.foeMid.top - 10) }
      const tip = 0.3
      s.thing('bottle', 0, 1.02, (k, t) => {
        const way = ease.both(span(t, 0, tip))
        const spot = between(at, over, way, 26)
        const away = ease.in(span(t, 0.78, 1.02))
        return { x: spot.x - s.ahead * away * 26, y: spot.y - away * 90, turn: s.ahead * 0.36 * ease.both(span(t, 0.12, tip + 0.06)) * (1 - away), flip: s.ahead < 0, frame: t < tip + 0.06 ? 4 : 4 - span(t, tip, 0.76) * 4, alpha: 1 - span(k, 0.94, 1) }
      })
      // Spreads over all of them on its way down
      s.paint(tip + 0.02, 0.46, (b, k, t) => {
        const from = { x: over.x + s.ahead * 36, y: over.y + 28 }
        const low = mix(from.y, s.foeMid.feet, ease.in(Math.min(1, t / 0.18)))
        const top = mix(from.y, s.foeMid.feet, ease.in(span(k, 0.72, 1)))
        const half = Math.min(52, s.foeMid.w * 0.4)
        for (const [share, color] of [[1, VENOM[2]], [0.86, VENOM[0]], [0.4, '#c98af0']] as const) {
          const widthAt = (y: number) => mix(9, half, span(y, from.y, s.foeMid.feet) ** 1.6) * share
          const side = (way: 1 | -1) => range(9).map((i) => {
            const y = mix(top, low, i / 8)
            return { x: mix(from.x, s.foeMid.x, span(y, from.y, s.foeMid.feet)) + way * widthAt(y) + Math.sin(t * 24 + i * 1.4) * 2, y }
          })
          b.poly([...side(1), ...side(-1).reverse()], color)
        }
      })
      splash(s, tip + 0.18, { ...s.foeMid, feet: s.foeMid.feet + 8 }, { wide: s.foeMid.w * 0.56, tall: 46, colors: [VENOM[0], '#e0b8f8', VENOM[2]], lasts: 0.6 })
      s.paint(tip + 0.2, 0.3, (b, k) => { b.disc(s.foeMid.x, s.foeMid.feet + 2, s.foeMid.w * 0.66 * ease.out(k), VENOM[2], 0.8, 0.16); b.disc(s.foeMid.x, s.foeMid.feet + 1, s.foeMid.w * 0.6 * ease.out(k), VENOM[0], 0.9, 0.15) }, 'floor', true)
      range(14).forEach((i) => s.paint(tip + 0.4 + luck(i) * 0.9, 0.4, (b, k) => b.hoop(s.foeMid.x + (luck(i + 3) - 0.5) * s.foeMid.w * 1.1, s.foeMid.feet + 4 - k * 12, 2 + luck(i + 6) * 4 * k, '#e0b8f8', 1, 1 - k), 'back'))
      s.shake(tip + 0.18, 'big')
      // The team breathes out
      s.team.forEach((mate) => s.paint(0.3, 0.8, (b, k) => b.glow(mate.x, mate.y, 20 + k * 24, '#8fe0b0', 0.36 * (1 - k)), 'back'))
      s.burst(0.34, s.team, drift('plus', { count: 12, size: 1 }), ['#8fe0b0', '#effff4', '#4fae7c'])
    },
    onHit: (s, at) => s.burst(0, at, twinkle('bubble', { count: 10, radius: 34 }), VENOM),
  }),

  // Built in one breath, with windows
  coralCathedral: scene({
    rise: 1100, strike: 460, move: 'blink', dark: 0.55, shots: { rise: { on: 'team', zoom: 1.03 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      const nave = { x: inside(s, s.teamMid.x, 64), y: s.teamMid.feet - 6 }
      s.thing('coralFront', 0.08, 0.5, (k) => ({ ...nave, foot: true, tall: Math.max(0.01, ease.back(k)), wide: 0.7 + 0.3 * ease.out(k) }), 'back', true)
      puffs(s, 0.06, nave, { count: 14, wide: 90, colors: ['#ffd8c2', '#f0a898', '#c9707e'], layer: 'back' })
      towers(s).forEach(({ x, y, high }, i) => {
        s.thing('coralSpire', 0.26 + i * 0.07, 0.46, (k) => ({ x, y, foot: true, flip: i % 2 > 0, frame: ease.out(k) * (high + 0.9), tall: 0.8 + 0.2 * ease.back(k), alpha: span(k, 0, 0.1) }), 'back', true)
        puffs(s, 0.26 + i * 0.07, { x, y }, { count: 5, wide: 26, size: 7, colors: ['#ffd8c2', '#f0a898', '#c9707e'], layer: 'back' })
      })
      s.shake(0.1)
      s.shake(0.34)
      s.shake(0.52, 'big')
      // Morning behind the glass
      const glass = { x: nave.x, y: nave.y - 66 }
      s.paint(0.66, 0.44, (b, k) => PANES.forEach((color, i) => b.ray(glass, { x: glass.x + (i - 1.5) * 64 + s.ahead * 20, y: nave.y + 24 }, 5, 6 + 22 * ease.out(k), color, 0.3 * k)), 'back', true)
      s.paint(0.66, 0.44, (b, k) => PANES.forEach((color, i) => b.disc(glass.x + (i - 1.5) * 64 + s.ahead * 20, nave.y + 12, 28 * ease.out(k), color, 0.34, 0.24)), 'floor', true)
      s.burst(0.7, s.team, twinkle('star', { count: 8, radius: 34 }), PANES)
    },
    onStrike: (s) => {
      // All four colours turn towards one of them
      const glass = { x: inside(s, s.teamMid.x, 64), y: s.teamMid.feet - 72 }
      s.paint(0, 0.4, (b, k) => b.disc(glass.x, glass.y, 6 + 22 * ease.back(k), '#fff6d8', 0.5 * (1 - span(k, 0.6, 1))), 'back')
      PANES.forEach((color, i) => s.paint(0.04 + i * 0.05, 0.34, (b, k) => {
        const end = between({ x: glass.x + (i - 1.5) * 64, y: s.teamMid.feet + 20 }, { x: s.target.x + (i - 1.5) * 9, y: s.target.feet }, ease.both(k))
        b.ray(glass, end, 4, 15, color, 0.42)
      }, 'back', true))
      s.paint(0.3, 0.16, (b, k) => b.disc(s.target.x, s.target.feet, 40 * ease.out(k), '#fff6d8', 0.5, 0.24), 'floor', true)
      s.burst(0.3, s.target, twinkle('star', { count: 10, radius: 30 }), PANES)
    },
    onHit: (s, at) => {
      range(6).forEach((i) => s.echo(i * 0.014, 0.28, (k) => ({ ...between({ x: s.me.x, y: s.me.feet }, { x: at.x - s.ahead * 30, y: at.feet }, i / 6, 20), alpha: 0.75 * (1 - k) }), { tint: PANES[i % 4] }))
      for (const [i, way] of [-1, 1].entries()) s.thing('coralSpire', 0.02 + i * 0.05, 1, (k, t) => ({ x: at.x + way * 30, y: at.feet + (way > 0 ? -8 : -4), foot: true, flip: way > 0, frame: Math.min(4.5 - i, t * 26), tall: Math.max(0.01, 1 - ease.in(span(k, 0.8, 1))) }), 'back')
      puffs(s, 0, { x: at.x, y: at.feet + 3 }, { wide: 60, colors: ['#ffd8c2', '#f0a898', '#c9707e'] })
      blast(s, 0, at, { reach: 56, colors: CORAL, points: 10 })
      shards(s, 0, at)
      s.burst(0, at, slash(1, { size: 4 }), ['#ffffff', PANES[0], PANES[1]])
      s.shake(0, 'big')
      s.flash(0, '#ffe0d0', 0.36)
    },
  }),
}

// The whole ground under water, until it runs towards the caster
function marsh(s: Kit, from: number, lasts: number, state: (share: number, seconds: number) => { level: number; dry: number }, stays: Stays = false) {
  const ground = Math.min(s.foeMid.feet, s.teamMid.feet)
  const [far, near] = s.ahead > 0 ? [s.width + 30, s.me.x] : [-30, s.me.x]
  const water = (top: number, alpha: number) => (b: Parameters<Parameters<Kit['paint']>[2]>[0], k: number, t: number) => {
    const { level, dry } = state(k, t)
    if (level <= 0.01) return
    // Its edge draws back over the ground
    const edge = mix(far, near, dry)
    const back = s.ahead > 0 ? -30 : s.width + 30
    const row = (drop: number, high: number) => range(33).map((i) => {
      const x = mix(back, edge, i / 32)
      const round = dry > 0 ? (1 - ((i / 32) ** 5)) : 1
      return { x, y: mix(s.height + 8, top + drop, level * round) + Math.sin(i * 0.8 + t * 5) * high }
    })
    const body = (drop: number, high: number, color: string, share: number) => b.poly([...row(drop, high), { x: edge, y: s.height + 9 }, { x: back, y: s.height + 9 }], color, alpha * share)
    body(0, 1.4, MARSH[1], 1)
    body(2, 1.4, MARSH[0], 1)
    body(14, 2, MARSH[2], 0.6)
  }
  s.paint(from, lasts, water(ground - 18, 0.96), 'back', stays)
  s.paint(from, lasts, water(ground + 5, 0.55), 'front', stays)
}
const lilies = (s: Kit) => range(9).map((i) => ({ i, x: s.width * (0.06 + (i / 9) * 0.94), y: mix(s.foeMid.feet, s.teamMid.feet, luck(i + 2)) + (i % 2 ? 10 : -12) }))

// Warning tape along both edges
function tape(s: Kit, from: number, lasts: number, out: (share: number) => number, stays: Stays = false) {
  s.paint(from, lasts, (b, k, t) => {
    const deep = 13
    // Just below the bars of the cinema
    const start = s.cast.wide ? 18 : 28
    for (const [y, way] of [[start - (start + deep + 2) * (1 - out(k)), 1], [s.height - 10 + 22 * (1 - out(k)), -1]] as const) {
      b.rect(0, y - 1, s.width, deep + 2, '#1b1330')
      b.rect(0, y, s.width, deep, '#ffd84a')
      const slide = ((t * 34 * way) % 24 + 24) % 24
      range(Math.ceil(s.width / 24) + 3).forEach((i) => {
        const x = (i - 1) * 24 + slide
        b.poly([{ x, y: y - 0.5 }, { x: x + 12, y: y - 0.5 }, { x: x + 12 - deep, y: y + deep }, { x: x - deep, y: y + deep }], '#1b1330')
      })
    }
  }, 'front', stays)
}
// A triangle nobody can say they did not see
function sign(s: Kit, from: number, lasts: number, at: Point, size: number, held = false, stays: Stays = false) {
  s.paint(from, lasts, (b, k, t) => {
    const big = size * (held ? 1 : mix(1.6, 1, ease.out(Math.min(1, t / 0.1))))
    const alpha = held ? 1 : Math.min(1, t / 0.05)
    const shape = (share: number) => [{ x: at.x, y: at.y - big * share }, { x: at.x + big * 1.02 * share, y: at.y + big * 0.78 * share }, { x: at.x - big * 1.02 * share, y: at.y + big * 0.78 * share }]
    b.poly(shape(1.24), '#1b1330', alpha)
    b.poly(shape(1), '#ffd84a', alpha)
    b.rect(at.x - big * 0.1, at.y - big * 0.42, Math.max(2, big * 0.22), big * 0.62, '#1b1330', alpha)
    b.rect(at.x - big * 0.1, at.y + big * 0.34, Math.max(2, big * 0.22), Math.max(2, big * 0.2), '#1b1330', alpha)
    if (held && Math.floor(t * 16) % 2) b.poly(shape(1), '#ffffff', 0.5 * k)
  }, 'front', stays)
}

const phial = (s: Kit) => {
  const { x, feet } = amid(s, s.cast.wide ? 0.42 : 0.4)
  return { x: s.cast.wide ? x : inside(s, s.width * 0.82, 34), y: s.cast.wide ? feet - 54 : Math.max(84, feet - 54) }
}
// Something bad that would rather stay
function wisp(s: Kit, from: number, a: Point, z: Point, seed: number) {
  s.paint(from, 0.42, (b, k, t) => {
    const spots = range(6).map((i) => {
      const share = Math.max(0, ease.in(k) - i * 0.045)
      const spot = between(a, z, share, 6 + (seed % 3) * 7)
      return { x: spot.x + Math.sin(share * 9 + seed + t * 6) * 8 * (1 - share), y: spot.y + Math.cos(share * 8 + seed) * 5 * (1 - share) }
    })
    const grown = Math.min(1, k * 5)
    spots.reverse().forEach(({ x, y }, i) => b.disc(x, y, (1 + i * 1.1) * grown, i > 3 ? '#4f2370' : '#7b3fa0'))
    const head = spots.at(-1)!
    b.rect(head.x - 3, head.y - 1, 2, 2, '#f0c8ff', grown)
    b.rect(head.x + 2, head.y - 1, 2, 2, '#f0c8ff', grown)
  })
}

const towers = (s: Kit) => {
  const reach = s.teamMid.w / 2
  return [[-0.98, -10, 3], [0.98, -10, 4], [-0.6, -2, 2], [0.62, 0, 2]].map(([way, low, high]) => ({ x: s.teamMid.x + way! * reach, y: s.teamMid.feet + low!, high: high! }))
}

// A window in pieces
function shards(s: Kit, from: number, at: Point) {
  range(18).forEach((i) => s.paint(from, 0.6 + luck(i) * 0.3, (b, k, t) => {
    const angle = (i / 18) * TURN
    const far = 30 + luck(i) * 70
    const [x, y] = [at.x + Math.cos(angle) * far * ease.out(k), at.y + Math.sin(angle) * far * 0.7 * ease.out(k) + 90 * t * t]
    const [spin, size] = [t * 12 + i, 4 + luck(i + 3) * 5]
    b.poly(range(3).map((n) => ({ x: x + Math.cos(spin + n * 2.1) * size, y: y + Math.sin(spin + n * 2.1) * size })), PANES[i % 4]!, 1 - span(k, 0.75, 1))
  }))
}
