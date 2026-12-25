import { F } from '../../../../../life/frames'
import { rainfall, rose, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { cracks, shock, smoke } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { LEAF } from './land-2'
import { STONE } from './land-3'
import { MIRE } from './land-4'
import { blast, blend, debris, fire, FIRE, HEAT, inside, puffs } from './land-kit'

const STEAM = ['#fff8ea', '#f0dcc0', '#c9a98a'] as const
const TEA = { dark: '#c9782a', body: '#ffb52a', light: '#fff0b0' }
const TURN = Math.PI * 2
const POT = { high: 48, behind: 26, spout: { x: 38, y: -9 } }
// Where the spout is when the pot leans
const spoutAt = (x: number, y: number, lean: number, ahead: number) => {
  const [cos, sin] = [Math.cos(lean * TURN), Math.sin(lean * TURN)]
  return { x: x + ahead * (POT.spout.x * cos - POT.spout.y * sin), y: y + POT.spout.x * sin + POT.spout.y * cos }
}

// Leaf, fire, stone and poison
export const LAND: Record<string, UltimateScene> = {
  ...LEAF,
  ...STONE,
  ...MIRE,

  // A wall. For a moment
  redHotExit: scene({
    rise: 900, strike: 360, move: 'charge', dark: 0.6, shots: { rise: { on: 'caster', zoom: 1.3 }, strike: { on: 'all', zoom: 1.04 } },
    onRise: (s) => {
      const { spot, layer } = masonry(s)
      const shiver = (k: number, t: number) => (k > 0.5 ? Math.round(Math.sin(t * 70) * (k - 0.4) * 3) : 0)
      s.thing('wall', 0, 0.2, (k) => ({ x: spot.x, y: mix(-10, spot.y, ease.in(k)), foot: true, flip: s.ahead < 0 }), layer)
      s.thing('wall', 0.2, 0.7, (k, t) => ({ x: spot.x + shiver(k, t), y: spot.y, foot: true, flip: s.ahead < 0, frame: k < 0.24 ? 0 : k < 0.56 ? 1 : 2, tall: 1 - Math.sin(Math.min(1, t / 0.1) * Math.PI) * 0.08 }), layer, 'phase')
      s.shake(0.2)
      puffs(s, 0.19, { x: spot.x, y: spot.y }, { wide: 74, layer })
      // Its own shape burns through the bricks
      s.echo(0.42, 0.48, (k, t) => ({ x: spot.x + shiver(1, t), y: spot.y - 6, alpha: ease.out(k), size: 0.94 + k * 0.1 }), { frame: F.windup, tint: HEAT, layer, stays: 'phase' })
      range(12).forEach((i) => s.paint(0.4 + i * 0.035, 0.4, (b, k) => b.rect(spot.x + (luck(i) - 0.5) * 90, spot.y - 20 - luck(i + 4) * 60 - k * 34, 2, 2, i % 2 ? FIRE[1] : FIRE[0], 1 - k), layer))
    },
    onStrike: (s) => {
      const { spot, layer } = masonry(s)
      const heart = { x: spot.x, y: spot.y - 44 }
      s.thing('wall', 0.02, 0.9, (k) => ({ ...spot, foot: true, flip: s.ahead < 0, frame: 3, alpha: 1 - span(k, 0.7, 1) }), layer)
      blast(s, 0.02, heart, { reach: 74, lasts: 0.3 })
      debris(s, 0.02, heart, spot.y, 'brick', { count: 26, reach: 150, up: 170, spread: 64, way: s.cast.wide ? s.ahead : 0 })
      s.shake(0.02, 'big')
      s.flash(0.02, '#ffb04a', 0.4)
      range(6).forEach((i) => {
        const at = between({ x: s.me.x, y: s.me.feet }, { x: s.target.x - s.ahead * 24, y: s.target.feet }, (i + 1) / 7)
        s.echo(0.03 + i * 0.022, 0.26, (k) => ({ ...at, alpha: 0.9 * (1 - k) }), { tint: i % 2 ? '#ffd84a' : '#ff7a2a' })
        fire(s, 0.05 + i * 0.022, 0.8, at, { wide: 40, tall: 22 + i * 3, seed: i })
      })
    },
    onHit: (s, at) => {
      blast(s, 0, at, { reach: 68, lasts: 0.34, points: 11 })
      debris(s, 0, at, at.feet, 'brick', { count: 9, reach: 90, up: 190 })
      shock(s, 0.02, at, { reach: 130, color: HEAT })
      fire(s, 0.12, 0.8, { x: at.x, y: at.feet + 4 }, { wide: 74, tall: 34 })
      s.shake(0, 'big')
    },
  }),

  // Nobody is served before the pot has gone all the way round
  longPour: scene({
    rise: 760, strike: 980, move: 'sing', dark: 0.42, shots: { rise: { on: 'all', zoom: 1.01 }, strike: { on: 'all', zoom: 1.01 } },
    onRise: (s) => {
      const first = s.team[0]!
      s.team.forEach((mate, i) => s.thing('cup', 0.12 + i * 0.1, 0.24, (k) => ({ x: mate.x + s.ahead * 16, y: mix(mate.feet + 40, mate.feet + 6, ease.back(k)), foot: true, alpha: span(k, 0, 0.3), flip: s.ahead < 0 }), 'front', true))
      s.thing('kettle', 0.02, 0.74, (k) => {
        const [down, over] = [ease.back(span(k, 0, 0.42)), ease.both(span(k, 0.56, 1))]
        return { x: mix(s.teamMid.x, first.x - s.ahead * POT.behind, over), y: mix(-60, POT.high, down), flip: s.ahead < 0, turn: s.ahead * -0.05 * Math.sin(over * Math.PI) }
      }, 'front', 'phase')
      smoke(s, 0.3, { x: s.me.x, y: s.me.top }, { count: 6, reach: 16, size: 6, colors: STEAM, rise: 24, layer: 'back' })
    },
    onStrike: (s) => {
      const mates = s.team
      const [tip, pour] = [0.14, 0.7]
      const share = (t: number) => span(t, tip, tip + pour) * (mates.length - 1)
      const along = (t: number, pick: (mate: (typeof mates)[number]) => number) => {
        const at = share(t)
        const from = Math.min(mates.length - 1, Math.floor(at))
        const next = Math.min(mates.length - 1, from + 1)
        // Waits a little over every cup
        return mix(pick(mates[from]!), pick(mates[next]!), ease.both(span(at - from, 0.4, 1)))
      }
      const lean = (t: number) => 0.13 * ease.both(span(t, 0, tip)) * (1 - ease.both(span(t, tip + pour, tip + pour + 0.12)))
      s.paint(tip * 0.7, pour + 0.1, (b, k, t) => {
        const now = t + tip * 0.7
        const { x: start, y: top } = spoutAt(along(now, (mate) => mate.x) - s.ahead * POT.behind, POT.high, lean(now), s.ahead)
        const [x, low] = [along(now, (mate) => mate.x) + s.ahead * 14, along(now, (mate) => mate.feet) - 13]
        const fall = (width: number, color: string, off = 0) => b.stroke(range(7).map((i) => ({ x: mix(start, x, Math.sqrt(i / 6)) + Math.sin(t * 26 + i * 1.3) * 0.7 + off, y: mix(top + span(k, 0.93, 1) * (low - top), top + (low - top) * Math.min(1, t / 0.08), i / 6) })), color, width, width)
        fall(7, TEA.dark)
        fall(5, TEA.body)
        fall(2, TEA.light, -s.ahead)
        range(4).forEach((i) => b.disc(x + Math.sin(t * 30 + i * 2) * 7, low - Math.abs(Math.sin(t * 24 + i)) * 7, 1.6, i % 2 ? TEA.light : TEA.body))
      })
      s.thing('kettle', 0, 1.3, (k, t) => {
        const angle = lean(t)
        const away = ease.in(span(t, 0.98, 1.3))
        return { x: along(t, (mate) => mate.x) - s.ahead * POT.behind - away * s.ahead * 30, y: POT.high - away * 120, turn: s.ahead * angle, flip: s.ahead < 0, alpha: 1 - span(k, 0.92, 1) }
      })
      mates.forEach((mate, i) => {
        const full = tip + (mates.length > 1 ? (i / (mates.length - 1)) * pour : 0) + 0.12
        const cup = { x: mate.x + s.ahead * 16, y: mate.feet + 6 }
        s.thing('cup', full, 0.12, (k) => ({ ...cup, foot: true, frame: 2, tall: 1 + Math.sin(k * Math.PI) * 0.2, flip: s.ahead < 0 }), 'front', true)
        // Steam that curls for as long as it is hot
        s.paint(full, 0.4, (b, k, t) => range(3).forEach((n) => b.stroke(range(6).map((j) => ({ x: cup.x - 7 + n * 7 + Math.sin(j * 1.1 + t * 5 + n) * 3, y: cup.y - 26 - j * 5 * k })), '#fff8ea', 2, 1, 0.75)), 'front', true)
        s.burst(full, { ...mate, y: mate.y + 6 }, rainfall('flame', { count: 10, size: 1 }), [TEA.light, TEA.body, FIRE[0]])
        s.paint(full, 0.8, (b, k) => b.glow(mate.x, mate.y, 20 + k * 26, '#ffb52a', 0.34 * (1 - k)), 'back')
      })
    },
  }),

  // What keeps the glaze hot comes out for a moment
  openTheKiln: scene({
    rise: 960, strike: 460, move: 'stand', dark: 0.68, shots: { rise: { on: 'caster', zoom: 1.12 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      const door = { x: inside(s, s.me.x - s.ahead * 4, 58), y: s.me.feet - 8 }
      s.thing('kilnDoor', 0, 0.36, (k) => ({ ...door, foot: true, tall: ease.back(k), alpha: span(k, 0, 0.2) }), 'back')
      puffs(s, 0, door, { wide: 80, layer: 'back' })
      s.shake(0.3)
      // Light in the crack before anything opens
      s.paint(0.4, 0.3, (b, k, t) => b.rect(door.x - 1, door.y - 74, 2 + Math.round(k * 2), 70, HEAT, 0.5 + 0.5 * Math.sin(t * 40)), 'back')
      s.thing('kilnDoor', 0.36, 0.6, (k) => ({ ...door, foot: true, frame: span(k, 0.52, 1) * 2.4 }), 'back', 'phase')
      s.paint(0.68, 0.28, (b, k) => b.disc(door.x, s.me.feet + 4, 20 + k * 60, '#ffb04a', 0.4 * k, 0.24), 'floor', 'phase')
    },
    onStrike: (s) => {
      const door = { x: inside(s, s.me.x - s.ahead * 4, 58), y: s.me.feet - 8 }
      const [mouth, end] = [{ x: door.x, y: door.y - 40 }, s.cast.wide ? { x: s.foeMid.x + s.ahead * s.foeMid.w * 0.8, y: s.foeMid.y } : { x: s.foeMid.x, y: s.foeMid.top - 20 }]
      const far = s.cast.wide ? 62 : s.foeMid.w * 0.6
      s.thing('kilnDoor', 0, 0.12, (k) => ({ ...door, foot: true, frame: 2 + k * 2.9 }), 'back', true)
      s.paint(0.04, 0.95, (b, k, t) => {
        const open = ease.out(Math.min(1, t / 0.2)) * (1 - ease.in(span(k, 0.62, 1)))
        const tip = between(mouth, end, Math.min(1, t / 0.2))
        for (const [share, color, alpha] of [[1, FIRE[2], 0.7], [0.82, FIRE[0], 0.8], [0.6, FIRE[1], 0.9], [0.34, HEAT, 1]] as const) {
          if (open < 0.03) continue
          const [dx, dy] = [tip.x - mouth.x, tip.y - mouth.y]
          const long = Math.max(1, Math.hypot(dx, dy))
          // Both edges lick like flames
          const side = (way: 1 | -1) => range(15).map((i) => {
            const half = mix(32, far, i / 14) * share * open + Math.sin(t * 34 - i * 1.7 + way + share * 5) * (1 + i * 0.35)
            return { x: mouth.x + (dx * i) / 14 - (dy / long) * half * way, y: mouth.y + (dy * i) / 14 + (dx / long) * half * way }
          })
          b.poly([...side(1), ...side(-1).reverse()], color, alpha)
          b.disc(mouth.x, mouth.y, 32 * share * open, color, alpha)
        }
      }, 'back')
      range(34).forEach((i) => s.paint(0.06 + luck(i) * 0.55, 0.26, (b, k) => {
        const spot = between(mouth, end, k)
        const off = (luck(i + 8) - 0.5) * 2 * mix(20, far, k)
        const long = 8 + luck(i + 3) * 18
        if (s.cast.wide) b.rect(spot.x - long / 2, spot.y + off, long, 1 + (i % 3), i % 3 ? HEAT : FIRE[1])
        else b.rect(spot.x + off, spot.y - long / 2, 1 + (i % 3), long, i % 3 ? HEAT : FIRE[1])
      }))
      s.flash(0.06, '#ffe0a0', 0.42)
      s.shake(0.2, 'big')
    },
    onHit: (s, at, count) => {
      blast(s, 0, at, { reach: 50, points: 7 + count })
      fire(s, 0.05, 0.9, { x: at.x, y: at.feet + 4 }, { wide: 62, tall: 36, seed: count })
    },
  }),

  // Where it ran, everything burns
  brushfire: scene({
    rise: 760, strike: 620, move: 'stampede', dark: 0.5, shots: { rise: { on: 'caster', zoom: 1.32 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      fire(s, 0.06, 0.95, { x: s.me.x - s.ahead * 10, y: s.me.feet + 2 }, { wide: 78, tall: (t) => 14 + ease.in(span(t, 0, 0.7)) * 84, layer: 'back' })
      fire(s, 0.2, 0.7, { x: s.me.x - s.ahead * 16, y: s.me.feet + 5 }, { wide: 40, tall: 16, seed: 4 })
      // Hooves strike sparks
      range(3).forEach((i) => {
        const spot = { x: s.me.x + s.ahead * 4, y: s.me.feet }
        puffs(s, 0.12 + i * 0.22, spot, { count: 5, wide: 26, size: 6, lasts: 0.3 })
        range(7).forEach((n) => s.paint(0.12 + i * 0.22, 0.26, (b, k) => b.rect(spot.x - s.ahead * k * (18 + luck(n + i) * 40), spot.y - Math.sin(k * Math.PI) * (8 + luck(n) * 16), 3, 2, n % 2 ? FIRE[1] : HEAT)))
      })
      s.paint(0.3, 0.46, (b, k) => b.disc(s.me.x, s.me.feet, 20 + k * 42, FIRE[0], 0.36 * k, 0.24), 'floor', 'phase')
    },
    onStrike: (s) => {
      const { wide } = s.cast
      tracks(s).forEach(({ i, share, at, row }) => {
        const passed = 0.04 + 0.42 * share ** 0.6
        // Low at first, then all of it at once
        const flare = (t: number) => mix(16, wide ? 66 : 44, ease.out(span(t, 0.58 - passed, 0.72 - passed)) * (1 - ease.in(span(t, 0.8 - passed, 1.15 - passed)))) * (0.8 + luck(i) * 0.4)
        fire(s, passed, 1.35 - passed, at, { wide: row, tall: flare, seed: i * 3, layer: wide && i % 2 ? 'front' : 'back' })
        s.echo(passed, 0.2, (k) => ({ x: at.x, y: at.y - 6, alpha: 0.7 * (1 - k) }), { tint: i % 2 ? '#ff7a2a' : '#ffd84a' })
      })
      s.shake(0.2)
      s.flash(0.56, '#ffb04a', 0.36)
      s.shake(0.56, 'big')
    },
    onHit: (s, at, count) => {
      blast(s, 0, at, { reach: 44, points: 6 + count })
      s.burst(0, at, rose('flame', 5, { count: 24, radius: 46, size: 2 }), FIRE)
    },
  }),

  // First the ground glows, then it is not ground any more
  meltdown: scene({
    rise: 980, strike: 720, move: 'stand', dark: 0.66, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'foes', zoom: 1.12 } },
    onRise: (s) => {
      const mid = { ...s.foeMid, feet: s.foeMid.feet + 2 }
      cracks(s, 0.12, { ...s.me, feet: s.me.feet }, { reach: 80, arms: 9, color: FIRE[1], glow: FIRE[2] })
      s.paint(0.3, 0.3, (b, k) => {
        const [a, z] = [{ x: s.me.x, y: s.me.feet + 2 }, { x: mid.x, y: mid.feet }]
        const path = range(9).map((i) => { const at = between(a, z, (i / 8) * k); return { x: at.x, y: at.y + (i % 2 ? 5 : -4) * Math.sin((i / 8) * Math.PI) } })
        b.stroke(path, FIRE[2], 7, 5)
        b.stroke(path, FIRE[1], 3, 2)
      }, 'floor', true)
      cracks(s, 0.5, mid, { reach: mid.w * 0.66 + 24, arms: 13, color: FIRE[1], glow: FIRE[2] })
      s.shake(0.5)
      // Heat stands over every crack
      range(16).forEach((i) => s.paint(0.5 + luck(i) * 0.2, 0.5, (b, k) => b.rect(mid.x + (luck(i + 2) - 0.5) * mid.w * 1.2, mid.feet - k * (30 + luck(i) * 40), 2, 4, i % 2 ? FIRE[1] : FIRE[0], 1 - k)))
      s.paint(0.5, 0.48, (b, k) => b.disc(mid.x, mid.feet, mid.w * 0.7, FIRE[0], 0.4 * k, 0.2), 'floor', true)
    },
    onStrike: (s) => {
      const { foeMid } = s
      const half = foeMid.w * 0.6 + 14
      const cooled = (t: number) => ease.both(span(t, 0.72, 1.2))
      const flood = (deep: number, base: number, seed: number) => (b: Parameters<Parameters<typeof s.paint>[2]>[0], t: number) => {
        const out = ease.out(span(t, 0, 0.42))
        const swell = ease.back(span(t, 0.1, 0.5)) * (1 - 0.45 * cooled(t))
        const cold = cooled(t)
        // Runs in from the side of the caster
        const lead = s.cast.wide ? foeMid.x - s.ahead * half * (1 - out) * 1.6 : foeMid.x
        const layerOf = (share: number, color: string, alpha = 1) => {
          const edge = range(25).map((i) => {
            const along = (i / 24) * 2 - 1
            return { x: lead + along * half * out * (0.86 + share * 0.14), y: base - deep * swell * share * (1 - Math.abs(along) ** 6) + Math.sin(i * 0.9 + t * 6 + seed) * 2 * (1 - cold) }
          })
          const under = range(13).map((i) => ({ x: lead + Math.cos((i / 12) * Math.PI) * half * out * (0.86 + share * 0.14), y: base + Math.sin((i / 12) * Math.PI) ** 0.7 * mix(15, 4, cold) * share }))
          b.poly([...edge, ...under], color, alpha)
        }
        if (out < 0.05) return
        layerOf(1, blend(FIRE[2], '#ffe6b0', cold))
        layerOf(0.92, blend(FIRE[0], '#dba052', cold))
        layerOf(0.7, blend('#ffa83a', '#c07f3c', cold))
        layerOf(0.36, blend(FIRE[1], '#a8653a', cold))
        range(9).forEach((i) => {
          const x = lead + (luck(i + seed) - 0.5) * 1.5 * half * out
          const y = base - deep * swell * (0.3 + luck(i + 4) * 0.4)
          const beat = (t * 1.6 + luck(i)) % 1
          if (cold < 0.5) b.disc(x, y, 5 * Math.sin(beat * Math.PI), beat > 0.7 ? FIRE[2] : HEAT)
          // Glass, as soon as it is cold
          else b.stroke([{ x, y }, { x: x + 7, y: y - 5 }], '#fff6e0', 2, 1, span(cold, 0.5, 1))
        })
      }
      s.paint(0, 0.7, (b, _, t) => flood(34, foeMid.feet - 2, 0)(b, t), 'back', true)
      s.paint(0.04, 0.7, (b, _, t) => flood(17, foeMid.feet + mix(8, 0, cooled(t)), 5)(b, t), 'front', true)
      s.shake(0.1)
      s.shake(0.44, 'big')
      s.flash(0.44, '#ffb04a', 0.42)
      range(7).forEach((i) => fire(s, 0.3 + i * 0.05, 0.6, { x: foeMid.x + (i / 6 - 0.5) * half * 1.7, y: foeMid.feet + 6 }, { wide: 26, tall: 30 + luck(i) * 34, seed: i, layer: i % 2 ? 'front' : 'back' }))
    },
    onHit: (s, at, count) => {
      blast(s, 0, { x: at.x, y: at.y + 10 }, { reach: 40, points: 6 + count })
      s.burst(0, at, twinkle('flame', { count: 9, radius: 32, size: 2 }), [HEAT, FIRE[1], FIRE[0]])
    },
  }),
}

// Behind everybody who stands nearer to the viewer
const masonry = (s: Kit) => ({
  spot: s.cast.wide ? { x: s.me.x + s.ahead * 64, y: s.me.feet + 6 } : { x: s.me.x, y: s.me.feet - 34 },
  layer: s.cast.wide && s.ahead > 0 ? 'front' as const : 'back' as const,
})

// Two lines of hooves, and a whole row of fire at the end where there is no room beside it
function tracks(s: Kit) {
  const start = { x: s.me.x, y: s.me.feet + 2 }
  if (s.cast.wide) return range(13).map((i) => ({ i, share: (i + 0.4) / 13, at: between(start, { x: s.width * (s.ahead > 0 ? 1 : 0), y: s.foeMid.feet + 5 }, (i + 0.4) / 13), row: 50 }))
  const end = { x: s.foeMid.x, y: s.foeMid.feet + 4 }
  const run = range(10).map((i) => {
    const at = between(start, end, (i + 0.4) / 10)
    return { i, share: (i + 0.4) / 10, at: { x: at.x + (i % 2 ? 9 : -9), y: at.y }, row: 24 + i }
  })
  return [...run, { i: 10, share: 1, at: end, row: s.foeMid.w * 1.1 }].sort((a, b) => a.at.y - b.at.y)
}
