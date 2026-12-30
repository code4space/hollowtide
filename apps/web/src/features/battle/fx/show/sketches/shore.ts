import { F } from '../../../../../life/frames'
import { drift, geyser, gust, rainfall, rose, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span } from '../kit'
import { lightning, shine, shock, smoke, splash } from '../pieces'
import { bite, carry, shell, dare, swallow, cut, over, GOLD, type Sketch } from './shared'

export const SHORE: Record<string, Sketch> = {
  // Water
  shieldOath: (s) => {
    shell(s, s.me, s.colors[0], '#ffffff')
    s.team.filter(({ id }) => id !== s.me.id).forEach((mate, i) => s.paint(0.08 + i * 0.05, 0.36, (b, k) => b.stroke([s.me, between(s.me, mate, ease.out(k), 14)], s.colors[1], 3, 1, 1 - span(k, 0.7, 1))))
  },
  riptideCoil: (s) => {
    s.paint(0, 0.36, (b, k) => range(3).forEach((i) => b.hoop(s.target.x, s.target.feet - 10 - i * 22, 40 * ease.out(k) - i * 4, i % 2 ? s.colors[1] : s.colors[0], 4, 1 - span(k, 0.7, 1), 0.34)))
    splash(s, 0.16, s.target, { wide: 34, tall: 44, lasts: 0.4 })
  },
  ebbBack: (s) => {
    range(3).forEach((i) => s.paint(i * 0.07, 0.36, (b, k) => b.hoop(s.target.x, s.target.feet, mix(70, 16, ease.in(k)), i % 2 ? s.colors[0] : s.colors[1], 3, k, 0.28), 'back'))
    s.burst(0.2, s.target, geyser('bubble', { count: 14, size: 2 }))
  },
  heartstring: (s) => {
    const other = [...s.team].filter(({ id }) => id !== s.target.id).at(0) ?? s.me
    s.paint(0, 0.52, (b, k, t) => {
      const path = range(11).map((i) => {
        const at = between(s.target, other, (i / 10) * ease.out(span(k, 0, 0.5)), 22)
        return { x: at.x, y: at.y + Math.sin(t * 26 + i) * 3 }
      })
      b.stroke(path, '#ff7fa0', 3, 2, 1 - span(k, 0.75, 1))
      b.stroke(path, '#ffd9e4', 1, 1, 1 - span(k, 0.75, 1))
    })
    s.burst(0.24, [s.target, other], twinkle('petal', { count: 8, size: 2 }), ['#ff7fa0', '#ffd9e4', '#ff7fa0'])
  },
  rainShare: (s) => {
    s.team.forEach((mate, i) => s.paint(i * 0.04, 0.5, (b, k) => [-10, 0, 10].forEach((dx, j) => b.disc(mate.x + dx, mate.top - 16 - (j === 1 ? 4 : 0), 10 * ease.out(span(k, 0, 0.3)), j === 1 ? '#ffffff' : '#d5e6f5', 1 - span(k, 0.8, 1)))))
    s.burst(0.1, s.team, rainfall('drop', { count: 14, size: 1 }))
  },
  undertoll: (s) => {
    shock(s, 0, s.target, { reach: 60, rings: 3 })
    range(6).forEach((i) => carry(s, s.target, s.me, ({ x, y }, _k, b) => b.disc(x, y, 3, i % 2 ? '#ffd35c' : '#fff6cf'), { start: 0.12 + i * 0.03 }))
  },

  // Ice
  underGlass: (s) => s.paint(0, 0.56, (b, k) => {
    const wide = Math.min(s.teamMid.w * 0.56, s.teamMid.x - 4, s.width - s.teamMid.x - 4) * ease.back(span(k, 0, 0.5))
    if (wide < 6) return
    const alpha = 1 - span(k, 0.75, 1)
    const dome = range(25).map((i) => ({ x: s.teamMid.x - Math.cos((i / 24) * Math.PI) * wide, y: s.teamMid.feet + 4 - Math.sin((i / 24) * Math.PI) * Math.min(150, wide * 0.9) }))
    b.poly(dome, '#d9f4ff', 0.22 * alpha)
    b.stroke(dome, '#ffffff', 3, 3, alpha)
    b.stroke(dome.slice(5, 9).map(({ x, y }) => ({ x: x + 10, y: y + 9 })), '#ffffff', 5, 2, alpha)
  }),
  rimebite: (s) => {
    bite(s, 0, ['#ffffff', '#4a86c8'])
    s.burst(0.12, s.target, [rose('crystal', 6, { size: 2 }), drift('flake', { count: 12 })])
  },
  coldShoulder: (s) => {
    s.paint(0, 0.36, (b, k) => b.poly([{ x: s.target.x - 34, y: s.target.feet }, ...range(9).map((i) => ({ x: s.target.x - 34 + i * 8.5, y: s.target.feet - (i % 2 ? 36 : 18) * ease.out(span(k, 0, 0.5)) - luck(i) * 8 })), { x: s.target.x + 34, y: s.target.feet }], '#bfe8ff', 0.9 * (1 - span(k, 0.7, 1))))
    s.burst(0.1, s.target, drift('flake', { count: 14 }))
  },
  huddle: (s) => {
    s.team.forEach((mate, i) => s.echo(0.03 * i, 0.42, (k) => ({ x: mix(mate.x, s.teamMid.x, Math.sin(k * Math.PI) * 0.5), y: mate.feet, alpha: 0.5 }), { of: mate, frame: F.idle[0], tint: '#ffffff', layer: 'back' }))
    s.burst(0.1, s.team, drift('flake', { count: 10 }))
    shock(s, 0.14, s.teamMid, { reach: s.teamMid.w * 0.6, color: '#d9f4ff' })
  },
  stalk: (s) => s.paint(0, 0.46, (b, k) => {
    const far = mix(60, 24, ease.out(span(k, 0, 0.5)))
    const alpha = 1 - span(k, 0.8, 1)
    b.hoop(s.target.x, s.target.y, far, '#ff6a5c', 2, alpha)
    const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    arms.forEach(([x, y]) => b.stroke([
      { x: s.target.x + x * far * 0.6, y: s.target.y + y * far * 0.6 },
      { x: s.target.x + x * far * 1.3, y: s.target.y + y * far * 1.3 },
    ], '#ff6a5c', 3, 3, alpha))
  }),
  snowblind: (s) => {
    smoke(s, 0, s.me, { count: 14, reach: 46, size: 13, colors: ['#ffffff', '#e4f3ff', '#a8cfe8'], lasts: 0.55, rise: 8 })
    s.burst(0, s.me, gust('flake', { count: 20 }))
  },
  roomForOne: (s) => {
    shell(s, s.me, '#a5dcff', '#ffffff')
    if (s.target.id !== s.me.id) {
      carry(s, s.me, s.target, ({ x, y }, _k, b) => {
        b.disc(x, y, 14, '#d9f4ff', 1, 0.5)
        b.disc(x, y + 3, 14, '#8fc8ff', 1, 0.4)
      }, { start: 0.12, lasts: 0.22, arc: 30 })
      shell(s, s.target, '#a5dcff', '#ffffff', 0.3)
    }
  },

  // Wind
  feint: (s) => {
    [-1, 1].forEach((way, i) => s.echo(0.05 * i, 0.4, (k) => ({ x: s.me.x + way * Math.sin(k * Math.PI) * 44, y: s.me.feet, alpha: 0.55 }), { frame: F.idle[0], tint: '#d9f2ea', layer: 'back' }))
    dare(s, s.colors[0])
  },
  squallDive: (s) => {
    range(9).forEach((i) => s.paint(i * 0.02, 0.16, (b, k) => b.rect(s.target.x + (luck(i) - 0.5) * 90, mix(s.target.top - 110, s.target.y, k), 2 + (i % 2), 40 * (1 - k) + 6, i % 2 ? '#ffffff' : s.colors[1])))
    s.echo(0.02, 0.22, (k) => ({ x: s.target.x - s.ahead * mix(50, 0, k), y: mix(s.target.feet - 120, s.target.feet, ease.in(k)), turn: s.ahead * 0.12 }), { tint: s.colors[1] })
    cut(s, 0.2, 1.1)
  },
  loop: (s) => {
    s.paint(0, 0.34, (b, k) => {
      const path = range(16).map((i) => {
        const angle = -Math.PI / 2 + (i / 15) * ease.out(k) * Math.PI * 2 * s.ahead
        return { x: s.target.x + Math.cos(angle) * 40, y: s.target.y + Math.sin(angle) * 40 }
      })
      b.stroke(path, s.colors[0], 2, 6)
      b.stroke(path, '#ffffff', 1, 2)
    })
    cut(s, 0.22, 0)
  },
  drawIn: (s) => {
    dare(s, s.colors[0])
    s.foes.forEach((foe, i) => range(3).forEach((j) => carry(s, foe, s.me, ({ x, y }, k, b) => b.rect(x, y, 12 * (1 - k) + 2, 2, j % 2 ? '#ffffff' : s.colors[1]), { start: i * 0.04 + j * 0.05, lasts: 0.3, arc: 10 * j })))
  },
  slipVeil: (s) => {
    [0, 1].forEach((i) => s.paint(i * 0.06, 0.46, (b, k, t) => b.poly([...range(9).map((j) => ({ x: s.target.x - 34 + j * 8.5, y: s.target.top - 6 + Math.sin(j + t * 9 + i) * 4 })), ...range(9).map((j) => ({ x: s.target.x + 34 - j * 8.5, y: mix(s.target.top, s.target.feet, ease.out(span(k, 0, 0.6))) + Math.sin(j + t * 9) * 3 }))], i ? '#ffffff' : '#a8e6dc', 0.4 * (1 - span(k, 0.7, 1)))))
  },
  nyam: (s) => swallow(s, ['#8a78c8', '#fff6dd', '#4a3f8c']),
  sweetTooth: (s) => {
    swallow(s, ['#ff9ec4', '#fff6dd', '#ffd35c'])
    s.burst(0.3, s.me, twinkle('note', { count: 6, size: 2 }))
  },
  openUp: (s) => {
    s.paint(0, 0.42, (b, k) => {
      const wide = 44 * ease.back(span(k, 0, 0.5))
      if (wide < 3) return
      const top = s.target.top - 14
      b.poly([{ x: s.target.x - wide, y: top + 14 }, ...range(7).map((i) => {
        const a = Math.PI + (i / 6) * Math.PI
        return { x: s.target.x + Math.cos(a) * wide, y: top + 14 + Math.sin(a) * 26 }
      })], s.colors[0], 1 - span(k, 0.75, 1))
      b.stroke([{ x: s.target.x, y: top - 14 }, { x: s.target.x, y: s.target.y }], s.colors[1], 2)
    })
    lightning(s, 0.2, 0.2, over(s.target, 4), { x: s.target.x, y: s.target.feet }, { colors: GOLD, thick: 3 })
  },
  halcyonDays: (s) => {
    shine(s, 0, 0.5, over(s.target, 20), { rays: 10, reach: 90, color: '#fff0b8', alpha: 0.5 })
    s.burst(0.1, s.target, drift('feather', { count: 12, size: 2 }))
  },
}
