import { F } from '../../../../../life/frames'
import { chorus, dome, drift, gust, rainfall, rose, slash, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span } from '../kit'
import { lightning, sea, shock, sky, smoke, splash, spotlight, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'

const VELVET = ['#7d1f3a', '#a62c4c', '#5a142c'] as const

export const REFERENCE: Record<string, UltimateScene> = {
  // A shield as tall as a house comes down before the team
  underOath: scene({
    rise: 760, strike: 520, move: 'stand', dark: 0.55, shots: { strike: { on: 'team', zoom: 1.2 } },
    onRise: (s) => {
      s.paint(0, 0.7, (b, k) => b.glow(s.me.x, s.me.y, 20 + k * 34, s.colors[0], 0.34 * k), 'back')
      s.thing('shield', 0.3, 0.46, (k) => ({ x: s.me.x + s.ahead * 10, y: mix(s.me.top, -60, ease.in(k)), turn: k * 2, size: 1, wide: 0.4 + k * 0.6, tall: 0.4 + k * 0.6 }), 'front')
    },
    onStrike: (s) => {
      const spot = s.cast.wide ? { x: mix(s.teamMid.x, s.foeMid.x, 0.5), y: s.teamMid.feet + 2 } : { x: s.teamMid.x, y: mix(s.teamMid.feet, s.foeMid.feet, 0.5) }
      s.thing('shield', 0, 0.16, (k) => ({ x: spot.x, y: mix(-20, spot.y, ease.in(k)), foot: true }))
      s.thing('shield', 0.16, 0.1, (k) => ({ ...spot, foot: true, tall: 1 - Math.sin(k * Math.PI) * 0.16, wide: 1 + Math.sin(k * Math.PI) * 0.1 }), 'front', true)
      shock(s, 0.16, spot, { reach: 150 })
      s.shake(0.16, 'big')
      s.flash(0.16, '#dff3ff', 0.45)
      s.burst(0.18, { ...s.me, x: spot.x, y: spot.y - 20 }, rose('drop', 7, { count: 40, radius: 70 }))
      s.burst(0.24, s.team, dome('drop', { count: 18 }))
    },
    onHit: (s, at) => s.burst(0, at, [slash(1, { size: 4 }), rose('drop', 5, { radius: 50 })]),
  }),

  // It leaps out of sight, its shadow grows, and then it is there
  whaleFall: scene({
    rise: 980, strike: 460, move: 'crash', dark: 0.5, shots: { strike: { on: 'foes', zoom: 1.15 } },
    onRise: (s) => {
      s.burst(0.2, { ...s.me, y: s.me.feet - 30 }, rainfall('drop', { count: 16 }))
      s.paint(0.34, 0.64, (b, k) => {
        const reach = mix(6, s.foeMid.w * 0.62, ease.in(k))
        b.disc(s.foeMid.x, s.foeMid.feet, reach, '#0f0c22', 0.6, 0.22)
      }, 'floor')
      range(16).forEach((i) => s.paint(0.4 + i * 0.03, 0.5, (b, k) => b.hoop(s.foeMid.x + (luck(i) - 0.5) * s.foeMid.w * 1.2, s.foeMid.feet - k * 70, 2 + (i % 3), '#bfe8ff', 1, 1 - k)))
    },
    onStrike: (s) => {
      s.shake(0.27, 'big')
      s.flash(0.27, '#bfe8ff', 0.5)
      splash(s, 0.27, { ...s.foeMid, feet: s.foeMid.feet + 8 }, { wide: s.foeMid.w * 0.6, tall: 104, lasts: 0.8 })
      shock(s, 0.27, s.foeMid, { reach: 150, rings: 3, color: '#dff3ff' })
    },
    onHit: (s, at) => s.burst(0, at, rose('drop', 6, { count: 30, radius: 54 })),
  }),

  // One after the other, until there is nowhere left to hide
  allLampsLit: scene({
    rise: 1000, strike: 420, move: 'stand', dark: 0.72, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'foes', zoom: 1.08 } },
    onRise: (s) => {
      const count = 6
      range(count).forEach((i) => {
        const x = mix(s.width * 0.1, s.width * 0.9, i / (count - 1))
        s.thing('lamp', 0, 0.24, (k, t) => ({ x, y: mix(-30, 26 + (i % 2) * 8, ease.back(k)), frame: t > 0.36 + i * 0.09 ? 1 : 0, turn: Math.sin(t * 3 + i) * 0.012 }), 'back', true)
        s.paint(0.36 + i * 0.09, 0.2, (b, k) => b.glow(x, 28 + (i % 2) * 8, 16 + k * 12, '#ffe27a', 0.4), 'back', true)
      })
    },
    onStrike: (s) => {
      const count = 6
      range(count).forEach((i) => {
        const from = { x: mix(s.width * 0.1, s.width * 0.9, i / (count - 1)), y: 34 + (i % 2) * 8 }
        const foe = s.foes[i % s.foes.length]!
        s.paint(0, 0.24, (b, k) => b.ray(from, between({ x: from.x, y: s.height }, { x: foe.x, y: foe.feet }, ease.both(k)), 3, 22, i % 2 ? '#fff6cf' : '#ffe27a', 0.3), 'front', true)
      })
      s.flash(0.26, '#fff6cf', 0.45)
      s.burst(0.26, s.foes, twinkle('star', { count: 12, size: 2 }))
    },
    onHit: (s, at) => s.burst(0, at, rose('star', 6, { radius: 44 })),
  }),

  // The curtain comes down, one spot of light, one cut
  curtainFalls: scene({
    rise: 820, strike: 760, move: 'gone', dark: 0.6, shots: { rise: { on: 'caster', zoom: 1.3 }, strike: { on: 'target', zoom: 1.45 } },
    onRise: (s) => {
      const folds = Math.ceil(s.width / 12)
      const cloth = (share: number) => (b: Parameters<Parameters<typeof s.paint>[2]>[0]) => range(folds).forEach((i) => {
        const long = share * s.height * (1 + Math.sin(i * 1.7) * 0.012)
        b.rect(i * 12, 0, 12, long, VELVET[i % 3]!)
        b.rect(i * 12 + 2, 0, 2, long, '#c94c68', 0.5)
        b.rect(i * 12, long - 5, 12, 5, '#e0a63c')
      })
      s.paint(0.36, 0.44, (b, k) => cloth(ease.in(k))(b), 'floor', true)
    },
    onStrike: (s) => {
      const { target } = s
      spotlight(s, 0, 0.2, target, { wide: 46 })
      s.echo(0.3, 0.26, (k) => ({ x: target.x + s.ahead * mix(-70, 74, ease.both(k)), y: target.feet, flip: false }), { frame: F.strike, tint: '#140d2a' })
      s.paint(0.42, 0.3, (b, k) => {
        const reach = 92
        const [from, to] = [{ x: target.x - s.ahead * reach, y: target.y + 26 }, { x: target.x + s.ahead * reach, y: target.y - 26 }]
        b.stroke([between(from, to, span(k, 0.3, 1)), between(from, to, span(k, 0, 0.3))], '#ffffff', 1, 5)
      })
      s.flash(0.6, '#ffffff', 0.4)
    },
    onHit: (s, at) => {
      s.burst(0, at, [slash(1, { size: 5 }), rose('petal', 5, { radius: 60 })], ['#ffffff', '#ff6fa6', '#a62c4c'])
      s.shake(0, 'big')
    },
  }),

  // A ship slides in and lets go of everything it has
  fullBroadside: scene({
    rise: 900, strike: 260, move: 'stand', dark: 0.4, shot: 120, shots: { rise: { on: 'team', zoom: 1.12 }, strike: { on: 'all', zoom: 1.04 } },
    onRise: (s) => {
      const home = s.teamMid.x - s.ahead * 14
      s.thing('ship', 0.1, 0.7, (k, t) => ({ x: mix(home - s.ahead * 220, home, ease.out(k)), y: s.teamMid.feet - 20 + Math.sin(t * 2.4) * 2, foot: true, turn: Math.sin(t * 2) * 0.006, flip: s.ahead < 0 }), 'back', true)
      const deck = s.teamMid.feet - 32
      sea(s, 0, 0.4, (k) => mix(deck + 34, deck, ease.out(k)), { low: deck + 34 })
    },
    onShot: (s, at, count) => {
      const mouth = { x: s.teamMid.x + s.ahead * (10 + (count % 4) * 12), y: s.teamMid.feet - 62 + (count % 2) * 6 }
      s.thing('cannonball', 0, 0.12, (k) => ({ ...between(mouth, at, k, 26), size: 1 }))
      s.paint(0, 0.14, (b, k) => b.disc(mouth.x + s.ahead * 6, mouth.y, 8 + k * 9, '#fff0b8', 1 - k))
      smoke(s, 0.03, { x: mouth.x + s.ahead * 14, y: mouth.y }, { count: 5, reach: 14, size: 9, lasts: 0.45, rise: 12 })
      s.shake(0)
    },
    onHit: (s, at) => { s.burst(0, at, rose('rock', 6, { count: 22, radius: 44 }), ['#ffb04a', '#fff0b8', '#6a4c2c']) },
  }),

  // The moon comes up, and everybody hears the same song
  goodNightAll: scene({
    rise: 1050, strike: 640, move: 'sing', dark: 0.7, shots: { rise: { on: 'caster', zoom: 1.25 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      const high = (k: number) => mix(s.height * 0.62, s.height * 0.24, ease.out(k))
      sky(s, 0, 0.6, '#1b1542', 0.72)
      starfield(s, 0.3)
      s.paint(0.05, 0.9, (b, k) => b.glow(s.width / 2, high(k), 74, '#8a78c8', 0.34 * k), 'floor', true)
      s.thing('moon', 0.05, 0.9, (k) => ({ x: s.width / 2, y: high(k), alpha: span(k, 0, 0.3) }), 'floor', true)
      s.burst(0.35, s.me, chorus('note', { count: 3, size: 2 }), ['#c3a8ff', '#fff6cf', '#8a78c8'])
    },
    onStrike: (s) => {
      range(26).forEach((i) => s.thing('star', luck(i) * 0.4, 0.8, (k, t) => ({
        x: luck(i + 40) * s.width + Math.sin(t * 3 + i) * 5, y: mix(-10, s.height * (0.5 + luck(i + 9) * 0.45), k), frame: Math.floor(t * 8 + i) % 3, size: 1, alpha: 1 - span(k, 0.75, 1),
      })))
      // A blanket of dusk is drawn over the foes
      s.paint(0.1, 0.5, (b, k) => b.disc(s.foeMid.x, s.foeMid.feet, s.foeMid.w * 0.64 * ease.out(k), '#8a78c8', 0.3, 0.24), 'floor', true)
      s.burst(0.3, s.team, drift('star', { count: 14 }), ['#fff6cf', '#c3a8ff', '#ffffff'])
    },
  }),

  // One flower for everybody
  fullBloom: scene({
    rise: 980, strike: 620, move: 'float', dark: 0.35, shots: { rise: { on: 'caster', zoom: 1.35 }, strike: { on: 'team', zoom: 1.15 } },
    onRise: (s) => {
      s.paint(0, 0.9, (b, k) => b.glow(s.me.x, s.me.feet - 24, 16 + k * 40, '#ff9ec4', 0.4 * k), 'back')
      s.thing('blossom', 0.1, 0.85, (k) => ({ x: s.teamMid.x, y: s.teamMid.feet + 6, foot: true, frame: Math.floor(span(k, 0.35, 1) * 4.99), size: 1, tall: ease.back(span(k, 0, 0.4)), wide: 0.6 + 0.4 * ease.out(span(k, 0, 0.5)) }), 'back', true)
    },
    onStrike: (s) => {
      s.paint(0, 0.4, (b, k) => b.glow(s.teamMid.x, s.teamMid.y, 60 + k * 60, '#ffd84a', 0.3), 'floor', true)
      s.burst(0, s.team, [rainfall('petal', { count: 16, size: 2, color: 1 }), dome('petal', { count: 20, delay: 0.2 })])
      s.burst(0.3, s.team, twinkle('leaf', { count: 12 }))
      s.flash(0.05, '#ffd9e8', 0.35)
    },
  }),

  // Seen first, heard later
  beforeTheThunder: scene({
    rise: 640, strike: 160, move: 'blink', dark: 0.75, shot: 60, shots: { rise: { on: 'caster', zoom: 1.5 }, strike: { on: 'foes', zoom: 1.12 } },
    onRise: (s) => {
      s.paint(0, 0.62, (b, k, t) => {
        const jump = Math.floor(t * 20)
        range(4).forEach((i) => {
          const angle = luck(jump * 7 + i) * Math.PI * 2
          const reach = 24 + luck(jump + i) * 22 * k
          b.stroke([{ x: s.me.x, y: s.me.y }, { x: s.me.x + Math.cos(angle) * reach * 0.5 + 5, y: s.me.y + Math.sin(angle) * reach * 0.5 - 4 }, { x: s.me.x + Math.cos(angle) * reach, y: s.me.y + Math.sin(angle) * reach }], '#ffd84a', 2, 1)
        })
      })
    },
    onShot: (s, at, count) => {
      const from = count === 1 ? s.me : s.foes[(count - 2) % s.foes.length]!
      s.echo(0, 0.22, (k) => ({ x: at.x - s.ahead * 24, y: at.feet, alpha: 0.7 * (1 - k) }), { tint: '#ffe98c' })
      lightning(s, 0, 0.2, from, at, { colors: ['#ffd84a', '#ffffff', '#c98a1a'], thick: 4 })
    },
    onHit: (s, at, count) => {
      s.burst(0, at, [slash(1, { size: 3 }), rose('star', 4, { count: 18, radius: 40 })])
      if (count < 4) return
      // And there it is
      s.shake(0.12, 'big')
      s.flash(0.12, '#fffbe0', 0.55)
      s.burst(0.12, s.foes, gust('bar', { count: 10 }))
      shock(s, 0.12, s.foeMid, { reach: 170, rings: 3, color: '#fffbe0', squash: 0.5, layer: 'front' })
    },
  }),
}
