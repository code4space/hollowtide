import { chorus, dome, drift, geyser, pillars, rainfall, rose, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span } from '../kit'
import { cracks, reachOut, rush, shine, shock, smoke } from '../pieces'
import { bite, carry, shell, dare, swallow, steal, cut, over, type Sketch } from './shared'

export const LAND: Record<string, Sketch> = {
  // Leaf
  mirrorRun: (s) => {
    s.echo(0, 0.3, (k) => ({ x: mix(s.me.x, s.target.x + s.ahead * 60, k), y: s.target.feet - 10, alpha: 0.7 }), { tint: '#cfe8ff', layer: 'back' })
    swallow(s, ['#cfe8ff', '#ffffff', '#8fb8e8'])
    cut(s, 0.1, 0.2)
  },
  sapLash: (s) => {
    reachOut(s, 0, 0.4, s.me, s.target, { thick: 5, sway: 10 })
    range(5).forEach((i) => carry(s, s.target, s.me, ({ x, y }, _k, b) => b.disc(x, y, 3, '#9af08c'), { start: 0.2 + i * 0.03, lasts: 0.22 }))
  },
  nectar: (s) => {
    s.paint(0, 0.44, (b, k) => {
      const y = mix(s.target.top - 50, s.target.y, ease.in(span(k, 0, 0.6)))
      if (k < 0.6) {
        b.disc(s.target.x, y, 8, '#ffb52e')
        b.disc(s.target.x - 2, y - 3, 3, '#fff0b8')
      } else b.hoop(s.target.x, s.target.y, 40 * span(k, 0.6, 1), '#ffb52e', 4, 1 - span(k, 0.8, 1), 0.8)
    })
    s.burst(0.26, s.target, drift('petal', { count: 14 }))
  },
  sporeCloud: (s) => {
    smoke(s, 0.02, s.target, { count: 12, reach: 38, size: 12, colors: ['#c9e27a', '#8fbf4d', '#4d7a35'], lasts: 0.6, rise: 12 })
    s.burst(0.1, s.target, twinkle('dot', { count: 12, size: 2 }))
  },
  brambleDare: (s) => {
    dare(s, '#ff7fa0')
    s.paint(0.04, 0.5, (b, k) => range(14).forEach((i) => {
      const angle = (i / 14) * Math.PI * 2 + 0.2
      const far = mix(20, i % 2 ? 62 : 50, ease.back(span(k, 0, 0.45)))
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const alpha = 1 - span(k, 0.8, 1)
      b.stroke([{ x: s.me.x + cos * 18, y: s.me.y + sin * 18 }, { x: s.me.x + cos * far, y: s.me.y + sin * far }], i % 2 ? '#3f7d4a' : '#6fb04f', 9, 1, alpha)
    }), 'back')
  },
  playIn: (s) => {
    const next = s.team.find(({ id }) => id !== s.me.id) ?? s.me
    s.burst(0, s.me, chorus('note', { count: 2, size: 2 }))
    shine(s, 0.12, 0.4, { x: next.x, y: next.feet }, { rays: 8, reach: 70, color: '#ffd35c', alpha: 0.4 })
  },
  mossBed: (s) => {
    s.paint(0, 0.46, (b, k) => {
      b.disc(s.target.x, s.target.feet + 2, 46 * ease.out(k), '#4d8f45', 1 - span(k, 0.8, 1), 0.22)
      b.disc(s.target.x, s.target.feet, 38 * ease.out(k), '#8ed06a', 1 - span(k, 0.8, 1), 0.2)
    }, 'back')
    s.burst(0.12, s.target, geyser('leaf', { count: 14 }))
  },
  packCall: (s) => {
    s.burst(0, s.me, chorus('crescent', { count: 2 }))
    s.team.filter(({ id }) => id !== s.me.id).forEach((mate, i) => s.echo(0.08 + i * 0.07, 0.28, (k) => ({ x: mix(mate.x, s.target.x + (i ? 26 : -26), ease.in(k)), y: mix(mate.feet, s.target.feet, k), alpha: 0.8 * (1 - span(k, 0.8, 1)) }), { of: mate, tint: '#2b2140' }))
  },
  wetSeeds: (s) => {
    range(3).forEach((i) => carry(s, s.me, s.target, ({ x, y }, _k, b) => {
      b.disc(x, y, 5, '#3f7d4a')
      b.disc(x - 1, y - 2, 2, '#c9f0a0')
    }, { start: i * 0.05, lasts: 0.26, arc: 40 - i * 12 }))
    s.burst(0.26, s.target, pillars('leaf', { count: 6 }))
  },

  // Fire
  headlong: (s) => {
    rush(s, 0, 0.26, { color: s.colors[1], count: 18 })
    s.echo(0, 0.24, (k) => ({ ...between(s.me, s.target, k), y: s.target.feet, alpha: 0.6 * (1 - k) }), { tint: s.colors[0], layer: 'back' })
    shock(s, 0.16, s.target, { reach: 70 })
  },
  kindlebrand: (s) => {
    s.paint(0, 0.34, (b, k) => {
      const far = 26 * ease.out(k)
      b.hoop(s.target.x, s.target.y, far, s.colors[0], 4)
      b.stroke([{ x: s.target.x - 9, y: s.target.y + 10 }, { x: s.target.x, y: s.target.y - 12 }, { x: s.target.x + 9, y: s.target.y + 10 }], k < 0.6 ? '#fff0b8' : s.colors[0], 4, 4)
    })
    s.burst(0.2, s.target, geyser('flame', { count: 18, size: 2 }))
  },
  whistle: (s) => {
    range(3).forEach((i) => carry(s, s.me, s.target, ({ x, y }, k, b) => b.hoop(x, y, 4 + k * 8, i % 2 ? '#ffffff' : s.colors[1], 2, 1 - k * 0.4), { start: i * 0.07, lasts: 0.3 }))
    smoke(s, 0, over(s.me, 6), { count: 5, reach: 10, size: 7, lasts: 0.4 })
  },
  wildfireRun: (s) => {
    s.foes.forEach((foe, i) => {
      s.burst(i * 0.06, foe, geyser('flame', { count: 18, size: 2, radius: 22 }))
      const next = s.foes[i + 1]
      if (next) carry(s, foe, next, ({ x, y }, _k, b) => {
        b.disc(x, y, 7, s.colors[0])
        b.disc(x, y, 4, s.colors[1])
      }, { start: 0.08 + i * 0.07, lasts: 0.16, arc: 20 })
    })
  },
  snuffOut: (s) => {
    s.paint(0, 0.2, (b, k) => b.poly([{ x: s.target.x, y: mix(s.target.top - 60, s.target.top - 12, ease.in(k)) }, { x: s.target.x + 26, y: mix(s.target.top - 14, s.target.y + 14, ease.in(k)) }, { x: s.target.x - 26, y: mix(s.target.top - 14, s.target.y + 14, ease.in(k)) }], '#2b2440'))
    smoke(s, 0.18, s.target, { count: 9, reach: 30, size: 11, lasts: 0.5 })
  },
  glassTeeth: (s) => {
    bite(s, 0, ['#ffd58a', '#c2541a'], { teeth: 6 })
    s.burst(0.14, s.target, rose('crystal', 5), ['#ffb04a', '#fff0b8', '#ff7a2a'])
  },

  // Stone
  screeFall: (s) => {
    range(7).forEach((i) => s.paint(i * 0.035, 0.22, (b, k) => {
      const x = s.target.x + (luck(i) - 0.5) * 54
      const y = mix(s.target.top - 70, s.target.y + luck(i + 3) * 26, ease.in(k))
      b.disc(x, y, 5 + luck(i) * 4, '#6b6257')
      b.disc(x - 1, y - 2, 3 + luck(i) * 3, '#b0a48f')
    }))
    smoke(s, 0.2, { x: s.target.x, y: s.target.feet }, { count: 6, reach: 30, size: 8, colors: ['#d8cbb0', '#b0a48f', '#8a7d69'], rise: 8 })
  },
  curlUp: (s) => {
    range(3).forEach((i) => s.paint(i * 0.06, 0.34, (b, k) => b.hoop(s.me.x, s.me.y, mix(60 - i * 6, 34, ease.out(k)), i % 2 ? '#fff0b8' : s.colors[0], 5, 1 - span(k, 0.7, 1), s.me.h / s.me.w)))
    s.shake(0.2)
  },
  stoneStare: (s) => {
    dare(s, '#d9b878')
    range(4).forEach((i) => s.paint(i * 0.04, 0.5, (b, k) => {
      const tall = [44, 70, 62, 38][i]! * ease.back(span(k, 0, 0.4)) * (1 - ease.in(span(k, 0.8, 1)))
      if (tall < 2) return
      const x = s.me.x + (i - 1.5) * 30 - 11
      b.rect(x, s.me.feet - tall, 22, tall, '#8a8478')
      b.rect(x, s.me.feet - tall, 7, tall, '#b5ae9e')
      b.rect(x, s.me.feet - tall, 22, 5, '#dcd5c2')
    }, 'back'))
    smoke(s, 0.02, { x: s.me.x, y: s.me.feet }, { count: 6, reach: 52, size: 7, colors: ['#d8cbb0', '#b0a48f', '#8a7d69'], rise: 4, layer: 'back' })
  },
  digIn: (s) => {
    cracks(s, 0, s.me, { reach: 46, arms: 7, stays: false })
    smoke(s, 0.05, { x: s.me.x, y: s.me.feet }, { count: 9, reach: 40, size: 9, colors: ['#d8cbb0', '#b0a48f', '#8a7d69'], rise: 14 })
    s.burst(0.05, s.me, geyser('rock', { count: 14 }))
  },
  geodeGift: (s) => {
    carry(s, s.me, s.target, ({ x, y }, k, b) => {
      b.disc(x, y, 9, '#6b6257')
      if (k > 0.5) b.disc(x, y, 6, '#c08cf0')
    }, { lasts: 0.22 })
    s.burst(0.2, s.target, dome('crystal', { count: 13, size: 2 }), ['#c08cf0', '#ffffff', '#8a5cc8'])
    shell(s, s.target, '#c08cf0', '#ffffff', 0.2)
  },
  roll: (s) => {
    s.paint(0, 0.3, (b, k) => range(5).forEach((i) => b.rect(mix(s.me.x, s.target.x, k) - s.ahead * i * 12, s.target.feet - 4 - i, 8, 2, '#d8cbb0', 1 - i * 0.18)))
    smoke(s, 0.14, { x: s.target.x, y: s.target.feet }, { count: 7, reach: 34, size: 9, colors: ['#d8cbb0', '#b0a48f', '#8a7d69'], rise: 6 })
  },
  ropeAndHush: (s) => {
    s.paint(0, 0.42, (b, k) => range(3).forEach((i) => b.hoop(s.target.x, s.target.y - 12 + i * 12, mix(48, 28, ease.out(k)), i % 2 ? '#d9b878' : '#a37b42', 4, 1 - span(k, 0.8, 1), 0.3)))
  },

  // Poison
  murkNeedle: (s) => {
    range(3).forEach((i) => carry(s, s.me, { ...s.target, y: s.target.y - 12 + i * 12 }, ({ x, y }, _k, b) => b.stroke([{ x: x - s.ahead * 16, y }, { x, y }], i % 2 ? '#e4a8ff' : s.colors[0], 1, 3), { start: i * 0.05, lasts: 0.16, arc: 4 }))
    s.burst(0.18, s.target, geyser('bubble', { count: 10 }))
  },
  bitterTaste: (s) => {
    bite(s, 0, ['#f1e4ff', '#5d2a78'], { teeth: 4, wide: 52, long: 18 })
    s.paint(0.14, 0.36, (b, k) => {
      const { x, y } = over(s.target, 14)
      const alpha = 1 - span(k, 0.8, 1)
      b.rect(x - 3, y - 9, 6, 18, '#9af08c', alpha)
      b.rect(x - 9, y - 3, 18, 6, '#9af08c', alpha)
      b.stroke([{ x: x - 12, y: y - 12 }, between({ x: x - 12, y: y - 12 }, { x: x + 12, y: y + 12 }, ease.out(span(k, 0, 0.5)))], '#b04ad0', 4, 4, alpha)
    })
  },
  secondOpinion: (s) => {
    const sick = s.foes[0]!
    range(5).forEach((i) => carry(s, s.target, sick, ({ x, y }, k, b) => b.disc(x, y + Math.sin(k * 8 + i) * 4, 4, i % 2 ? '#b04ad0' : '#5d2a78'), { start: 0.04 * i, lasts: 0.32, arc: 44 }))
    s.burst(0.1, s.target, rainfall('plus', { count: 10, size: 1 }), ['#9af08c', '#ffffff', '#9af08c'])
  },
  gulp: (s) => {
    steal(s)
    bite(s, 0.14, ['#fff4dc', '#4a2f5c'], { teeth: 4, wide: 84, long: 32 })
  },
  toxicDare: (s) => {
    dare(s, s.colors[0])
    smoke(s, 0.06, s.me, { count: 8, reach: 42, size: 9, colors: ['#c98cf0', '#8a4ab8', '#5d2a78'], rise: 6 })
  },
}
