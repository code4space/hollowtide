import type { Point } from '../../elements'
import { drift, rose, slash } from '../../parts'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, sky, smoke, splash } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { blast, puffs, stream } from './land-kit'

const BLOOM = ['#6cc95a', '#ff9ec4', '#2c7033'] as const
const ROSE = ['#ff6f92', '#ffc2d2', '#c22350'] as const
const VENOM = ['#9a4fc4', '#c8f06a', '#4f2370'] as const
const ROOT = { dark: '#3a2820', body: '#6e4d33', light: '#a07a4c' }

// Lies along the ground and grows
function root(s: Kit, from: number, a: Point, z: Point, seed: number) {
  s.paint(from, 0.4, (b, k) => {
    const out = ease.out(k)
    const path = range(17).map((i) => {
      const share = (i / 16) * out
      const spot = between(a, z, share)
      return { x: spot.x + Math.cos(share * 13 + seed) * 5 * Math.sin(share * Math.PI), y: spot.y + Math.sin(share * 11 + seed * 2) * 7 * Math.sin(share * Math.PI) }
    })
    b.stroke(path.map(({ x, y }) => ({ x, y: y + 2 })), ROOT.dark, 9, 4)
    b.stroke(path, ROOT.body, 7, 3)
    b.stroke(path.map(({ x, y }) => ({ x, y: y - 2 })), ROOT.light, 2, 1)
  }, 'back', true)
}
// A ring of thorns at somebody's feet
function thorns(s: Kit, from: number, at: Body) {
  s.paint(from, 0.9, (b, k, t) => range(9).forEach((i) => {
    const angle = (i / 8) * Math.PI
    const up = ease.back(span(t, i * 0.012, 0.16 + i * 0.012)) * (1 - ease.in(span(k, 0.8, 1)))
    if (up < 0.05) return
    const [x, y] = [at.x + Math.cos(angle) * at.w * 0.56, at.feet - 7 + Math.sin(angle) * 5]
    const lean = Math.cos(angle) * 9
    b.poly([{ x: x - 4, y }, { x: x + 4, y }, { x: x + lean, y: y - 22 * up }], BLOOM[2])
    b.poly([{ x: x - 2, y }, { x: x + 3, y }, { x: x + lean, y: y - 21 * up }], '#f0d9a8')
  }))
}
// Winds around a body, only its near half can be seen
function coil(s: Kit, from: number, at: Body, rounds = 3) {
  s.paint(from, 0.3, (b, k, t) => {
    const tight = 1 + 0.16 * (1 - ease.back(span(t, 0.12, 0.34)))
    range(rounds).forEach((i) => {
      const drawn = span(k, i / (rounds + 1), (i + 2) / (rounds + 1))
      if (drawn <= 0) return
      const wide = (at.w * 0.52 - i * 3) * tight
      const y = at.feet - 7 - i * at.h * 0.19
      const arc = range(13).slice(0, Math.max(2, Math.ceil(drawn * 13))).map((n) => {
        const angle = ((i % 2 ? n : 12 - n) / 12) * Math.PI
        return { x: at.x + Math.cos(angle) * wide, y: y + Math.sin(angle) * 9 - (n / 12) * 6 }
      })
      b.stroke(arc.map(({ x, y: low }) => ({ x, y: low + 2 })), ROOT.dark, 7, 5)
      b.stroke(arc, ROOT.body, 5, 4)
      b.stroke(arc.map(({ x, y: low }) => ({ x, y: low - 1 })), ROOT.light, 1, 1)
      // Something new grows on it
      const sprout = span(t, 0.4 + i * 0.1, 0.6 + i * 0.1)
      const bud = arc[Math.floor(arc.length / 2) + (i % 2 ? 2 : -2)]
      if (sprout > 0 && bud) {
        b.rect(bud.x, bud.y - 3 - sprout * 6, 2, sprout * 6, BLOOM[2])
        b.disc(bud.x - 2, bud.y - 4 - sprout * 6, 3 * sprout, BLOOM[0])
        b.disc(bud.x + 4, bud.y - 5 - sprout * 6, 3 * sprout, BLOOM[0])
      }
    })
  }, 'front', true)
}

export const LEAF: Record<string, UltimateScene> = {
  // Thorns meet over their heads, and then it flowers
  roseCage: scene({
    rise: 860, strike: 760, move: 'stand', dark: 0.55, shots: { rise: { on: 'all', zoom: 1.04 }, strike: { on: 'foes', zoom: 1.1 } },
    onRise: (s) => {
      const half = s.foeMid.w / 2 + 6
      // The ground bulges on its way there
      range(9).forEach((i) => {
        const at = between({ x: s.me.x, y: s.me.feet }, { x: s.foeMid.x - s.ahead * (s.cast.wide ? half : 0), y: s.foeMid.feet }, (i + 1) / 9)
        puffs(s, 0.08 + i * 0.045, at, { count: 4, wide: 12, size: 7, lasts: 0.34, colors: ['#7fbf62', '#5b8f48', '#3b5c38'], layer: 'back' })
      })
      for (const way of [-1, 1]) s.thing('thornArch', 0.46, 0.4, (k) => ({ x: s.foeMid.x + way * (half - 28), y: s.foeMid.feet - 4, foot: true, flip: way > 0, frame: k * 1.6, tall: ease.back(k) }), 'back', 'phase')
      s.shake(0.46)
      s.paint(0.4, 0.46, (b, k) => b.disc(s.foeMid.x, s.foeMid.feet, half * 1.1 * k, ROSE[2], 0.24, 0.2), 'floor', true)
    },
    onStrike: (s) => {
      const half = s.foeMid.w / 2 + 6
      const wide = Math.max(0.8, Math.min(1.7, half / 72))
      const shut = 0.34
      for (const way of [-1, 1]) {
        s.thing('thornArch', 0, 0.36, (k) => ({ x: s.foeMid.x + way * (half - 28 - ease.out(k) * (half - 28 - 34 * wide)), y: s.foeMid.feet - 4, foot: true, flip: way > 0, frame: 1.6 + k * 3.4, wide: mix(1, wide, k), tall: mix(1, 0.84, k) }), 'back', true)
        // The near side stays low, faces must be seen
        range(2).forEach((i) => s.thing('thornArch', 0.06 + i * 0.05, 1.1, (k, t) => {
          const up = ease.back(span(t, 0, 0.26)) * (1 - ease.in(span(k, 0.72, 1)))
          return { x: s.foeMid.x + way * (half - 14 - i * half * 0.52), y: s.foeMid.feet + 14 + i * 3, foot: true, flip: way > 0, frame: Math.min(4, 1 + t * 10), tall: Math.max(0.02, up * (0.56 - i * 0.12)), wide: 0.8, alpha: up > 0.03 ? 1 : 0 }
        }))
      }
      s.shake(shut, 'big')
      shock(s, shut, s.foeMid, { reach: half + 30, color: ROSE[1] })
      s.flash(shut, '#ffc2d2', 0.3)
      s.thing('rose', shut + 0.02, 0.3, (k) => ({ x: s.foeMid.x, y: s.foeMid.feet - 76, frame: k * 4.99, size: 1, wide: 0.7 + 0.3 * ease.back(k), tall: 0.7 + 0.3 * ease.back(k) }), 'back', true)
      s.burst(shut + 0.16, { x: s.foeMid.x, y: s.foeMid.feet - 74 }, rose('petal', 5, { count: 40, radius: 74, size: 2 }), ROSE)
      s.burst(shut + 0.2, s.foes, drift('petal', { count: 14, size: 2, life: 0.9 }), ROSE)
      // Everybody on its own side gets thorns as well
      s.team.forEach((mate, i) => thorns(s, 0.36 + i * 0.05, mate))
    },
    onHit: (s, at) => s.burst(0, at, [slash(2, { size: 3 }), drift('petal', { count: 10, size: 2 })], ['#f0d9a8', ROSE[0], ROSE[2]]),
  }),

  // They were here before anybody else, and they have not forgotten
  groveRemembers: scene({
    rise: 1080, strike: 700, move: 'stand', dark: 0.72, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.04 } },
    onRise: (s) => {
      sky(s, 0, 0.5, '#0f2a26', 0.62)
      const ground = s.teamMid.feet - 11
      const reach = s.cast.wide ? s.teamMid.w * 0.5 + 6 : s.width * 0.36
      s.paint(0.1, 0.7, (b, k) => range(6).forEach((i) => b.disc(s.teamMid.x, ground - 44, (s.teamMid.w * 0.78 - i * 20) * k, '#7fd08a', 0.05)), 'floor', true)
      ;[-1, 1, 0].forEach((way, i) => {
        const wakes = 0.72 + i * 0.09
        s.thing('oldTree', 0.1 + i * 0.1, 0.55, (k, t) => ({ x: s.teamMid.x + way * reach, y: ground + (way ? 0 : -8), foot: true, flip: way > 0, tall: ease.back(k), wide: 0.7 + 0.3 * ease.out(k), alpha: span(k, 0, 0.3), frame: t + 0.1 + i * 0.1 > wakes ? (t + 0.04 + i * 0.1 > wakes ? 2 : 1) : 0 }), 'back', true)
        puffs(s, 0.1 + i * 0.1, { x: s.teamMid.x + way * reach, y: ground }, { count: 7, wide: 40, colors: ['#7f9a78', '#5a7560', '#34504a'], layer: 'back' })
      })
      s.shake(0.3)
      range(14).forEach((i) => s.paint(0.5 + luck(i) * 0.4, 0.8, (b, k, t) => b.disc(luck(i + 3) * s.width + Math.sin(t * 3 + i) * 8, s.height * (0.3 + luck(i + 7) * 0.5) - k * 16, 1.6, '#d8ffa0', Math.sin(k * Math.PI)), 'back'))
    },
    onStrike: (s) => {
      s.foes.forEach((foe, i) => {
        root(s, i * 0.07, { x: s.me.x + s.ahead * 8, y: s.me.feet - 2 }, { x: foe.x - s.ahead * foe.w * 0.3, y: foe.feet + 1 }, i * 2.4)
        coil(s, 0.34 + i * 0.07, foe)
        puffs(s, 0.34 + i * 0.07, { x: foe.x, y: foe.feet + 4 }, { count: 6, wide: 34, size: 7, colors: ['#a08a5c', '#6e5a3c', '#4a3a28'] })
      })
      s.shake(0.36)
      s.shake(0.6, 'big')
      s.burst(0.5, s.team, drift('leaf', { count: 10 }), ['#7fd08a', '#d8ffa0', '#2c7033'])
    },
    onHit: (s, at, count) => {
      s.burst(0, at, rose('leaf', 4 + count, { count: 26, radius: 46, size: 2 }), BLOOM)
      s.shake(0)
    },
  }),

  // Local showers of spores
  mushroomWeather: scene({
    rise: 860, strike: 860, move: 'float', dark: 0.5, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'foes', zoom: 1.1 } },
    onRise: (s) => {
      stream(s, 0.05, 0.66, { x: s.me.x, y: s.me.top + 10 }, { x: s.foeMid.x, y: s.foeMid.feet - 10 }, { count: 30, colors: VENOM, arc: 60, wander: s.foeMid.w * 0.34, size: 2.4 })
      patch(s).forEach(({ x, y, layer, turn }, i) => s.thing('mushroom', 0.46 + i * 0.03, 0.4 - i * 0.03, (k) => ({ x, y, foot: true, flip: turn, frame: k * 1.4, tall: ease.back(k), alpha: span(k, 0, 0.2) }), layer, 'phase'))
    },
    onStrike: (s) => {
      const ripe = 0.6
      patch(s).forEach(({ x, y, layer, turn }, i) => {
        s.thing('mushroom', 0, ripe, (k, t) => {
          const full = span(k, 0.55, 1)
          return { x: x + Math.round(Math.sin(t * 60 + i) * full * 1.4), y, foot: true, flip: turn, frame: 1.4 + ease.out(k) * 4.5, wide: 1 + Math.sin(t * 22 + i) * 0.05 + full * 0.12, tall: 1 - Math.sin(t * 22 + i) * 0.05 + full * 0.08 }
        }, layer)
        const cap = { x, y: y - 40 }
        blast(s, ripe, cap, { reach: 34, lasts: 0.22, colors: [VENOM[2], VENOM[0], VENOM[1]], points: 8 + (i % 3), layer })
        smoke(s, ripe + 0.02, cap, { count: 6, reach: 34, size: 13, colors: i % 2 ? ['#d9b8ee', '#a86fd0', '#6a3a94'] : ['#e2f7a0', '#a9d85c', '#648f38'], lasts: 0.8, rise: 34, layer: i % 2 ? 'front' : 'back' })
      })
      s.shake(ripe, 'big')
      s.flash(ripe, '#d8f0a0', 0.36)
      // And then it comes down
      range(44).forEach((i) => s.paint(ripe + 0.1 + luck(i) * 0.4, 1.1, (b, k, t) => {
        const x = s.foeMid.x + (luck(i + 2) - 0.5) * (s.foeMid.w + 70) + Math.sin(t * 4 + i) * 5
        b.rect(x, mix(s.foeMid.top - 40, s.foeMid.feet + 6, k), 2 + (i % 2), 2 + (i % 2), VENOM[i % 2]!, 1 - span(k, 0.8, 1))
      }))
    },
    onHit: (s, at) => s.burst(0, at, rose('orb', 5, { count: 20, radius: 40 }), VENOM),
  }),

  // Manners are for smaller mouths
  swallowWhole: scene({
    rise: 860, strike: 960, move: 'devour', dark: 0.55, shots: { rise: { on: 'caster', zoom: 1.12 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      // Its shadow reaches the target first
      s.paint(0.15, 0.7, (b, k) => b.disc(mix(s.me.x, s.target.x, ease.both(k) * 0.9), mix(s.me.feet, s.target.feet, ease.both(k) * 0.9), mix(30, 74, k), '#0f0c22', 0.5, 0.2), 'floor', 'phase')
      range(3).forEach((i) => {
        s.shake(0.14 + i * 0.22)
        puffs(s, 0.14 + i * 0.22, { x: s.me.x, y: s.me.feet + 2 }, { wide: 34 + i * 18, size: 7 + i * 2 })
      })
      // Mouth waters
      range(12).forEach((i) => s.paint(0.36 + i * 0.035, 0.36, (b, k) => b.disc(s.me.x + s.ahead * (12 + luck(i) * 26), mix(s.me.y, s.me.feet, ease.in(k)), 2.4, i % 2 ? '#dff6d0' : '#a9dc9a')))
    },
    onStrike: (s) => {
      const at = s.target
      const shut = 0.27
      s.shake(shut, 'big')
      s.flash(shut, '#f0ffd8', 0.3)
      shock(s, shut, at, { reach: 120, rings: 3, color: '#dff6d0' })
      puffs(s, shut, { x: at.x, y: at.feet + 4 }, { wide: 96, size: 12, count: 14 })
      // Three bites, each heard and seen
      range(3).forEach((i) => {
        const when = 0.45 + i * 0.17
        s.shake(when)
        range(9).forEach((n) => s.paint(when, 0.3, (b, k) => {
          const way = n - 4
          b.rect(at.x + way * (12 + k * 12), at.y - 26 - Math.sin(k * Math.PI) * (16 + luck(n + i * 9) * 22) + k * 30, 3, 3, [BLOOM[0], '#e0cba4', '#fff8e8'][n % 3]!)
        }))
        for (const way of [-1, 1]) s.paint(when, 0.14, (b, k) => range(3).forEach((n) => b.stroke([{ x: at.x + way * (62 + k * 6), y: at.y - 40 + n * 13 }, { x: at.x + way * (72 + k * 10), y: at.y - 46 + n * 16 }], '#fff8e8', 3, 2)))
      })
    },
    onHit: (s, at) => {
      // Out again, and none the better for it
      splash(s, 0, { ...at, feet: at.feet + 2 }, { wide: 46, tall: 56, colors: ['#a9dc9a', '#effbe2', '#5e9a58'] })
      blast(s, 0, at, { reach: 40, colors: ['#5e9a58', '#a9dc9a', '#effbe2'] })
      s.shake(0, 'big')
      range(4).forEach((i) => s.thing('star', 0.16, 1.3, (k, t) => ({ x: at.x + Math.cos(t * 6 + i * 1.57) * 24, y: at.top + 12 + Math.sin(t * 6 + i * 1.57) * 6, frame: Math.floor(t * 8 + i) % 3, alpha: 1 - span(k, 0.8, 1) })))
      stream(s, 0.14, 0.7, at, s.me, { count: 16, colors: ['#8be07a', '#dff6d0', '#4f9b46'], arc: 50 })
    },
  }),

}

// Mushrooms before and behind every foe
function patch(s: Kit) {
  return s.foes.flatMap((foe, i) => [
    { x: foe.x + 34, y: foe.feet - 6, layer: 'back' as const, turn: i % 2 > 0 },
    { x: foe.x - 24, y: foe.feet + 7, layer: 'front' as const, turn: i % 2 === 0 },
  ])
}
