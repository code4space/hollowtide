import { cage, drift, orbit, twinkle } from '../../parts'
import { between, ease, mix, range, span } from '../kit'
import { lightning, shine } from '../pieces'
import { carry, shell, dare, steal, over, NIGHT, GOLD, type Sketch } from './shared'

export const NIGHT_SKILLS: Record<string, Sketch> = {
  // Dark
  dreamSnare: (s) => {
    s.paint(0, 0.44, (b, k) => {
      const far = mix(56, 26, ease.out(k))
      b.hoop(s.target.x, s.target.top + 4, far, NIGHT[1], 3, 1 - span(k, 0.8, 1), 0.4)
      range(5).forEach((i) => b.stroke([{ x: s.target.x, y: s.target.top + 4 }, { x: s.target.x + Math.cos(i * 1.26 + k * 2) * far, y: s.target.top + 4 + Math.sin(i * 1.26 + k * 2) * far * 0.4 }], NIGHT[1], 1, 1, 1 - span(k, 0.8, 1)))
    })
    s.burst(0.16, s.target, drift('star', { count: 10 }), NIGHT)
  },
  graveSeeds: (s) => {
    carry(s, s.me, s.target, ({ x, y }, _k, b) => {
      b.disc(x, y, 5, '#2b2440')
      b.disc(x, y, 2, '#9af08c')
    }, { lasts: 0.2 })
    s.paint(0.18, 0.34, (b, k) => [-14, 0, 14].forEach((dx, i) => b.stroke([{ x: s.target.x + dx, y: s.target.feet }, { x: s.target.x + dx + Math.sin(i + k * 3) * 5, y: s.target.feet - (24 + i * 7) * ease.out(k) }], i % 2 ? '#9af08c' : '#4d8f45', 4, 1, 1 - span(k, 0.8, 1))))
  },
  dirge: (s) => {
    range(3).forEach((i) => carry(s, s.me, s.target, ({ x, y }, k, b) => b.hoop(x, y, 6 + k * 16, i % 2 ? NIGHT[1] : '#8a78c8', 3), { start: i * 0.06, lasts: 0.24, arc: 8 }))
    s.paint(0.24, 0.26, (b, k) => b.stroke([{ x: s.target.x - 16, y: s.target.top + 14 }, { x: s.target.x + 16, y: s.target.top + 14 }], '#1b1542', 6, 6, 1 - span(k, 0.7, 1)))
  },
  bait: (s) => {
    dare(s, '#ffd84a')
    s.paint(0, 0.5, (b, _k, t) => {
      const at = { x: s.me.x + s.ahead * 26 + Math.sin(t * 8) * 4, y: s.me.top - 8 }
      b.disc(at.x, at.y, 9, '#ffd84a', 0.4)
      b.disc(at.x, at.y, 5, '#fff6cf')
    })
  },
  hush: (s) => {
    s.paint(0, 0.44, (b, k) => b.disc(s.target.x, s.target.y, 40 * ease.out(k), NIGHT[2], 0.55 * (1 - span(k, 0.6, 1))))
    range(3).forEach((i) => s.paint(0.06 + i * 0.08, 0.32, (b, k) => {
      const [x, y, w] = [s.target.x + 12 + i * 9, s.target.top - 4 - i * 11 - k * 6, 5 + i * 2]
      b.rect(x, y, w, 2, NIGHT[1])
      b.stroke([{ x: x + w - 1, y: y + 2 }, { x, y: y + w }], NIGHT[1], 2, 2)
      b.rect(x, y + w, w, 2, NIGHT[1])
    }))
  },
  falseHarbour: (s) => {
    s.burst(0, s.me, cage('bar', { count: 8, size: 2, radius: 54 }))
    s.paint(0.06, 0.42, (b, k) => {
      const on = Math.floor(k * 6) % 2 === 0
      b.disc(s.me.x, s.me.top - 12, 7, on ? '#ffd84a' : '#6a5a34')
      if (on) b.ray({ x: s.me.x, y: s.me.top - 12 }, { x: s.me.x + s.ahead * 90, y: s.me.top + 6 }, 3, 18, '#ffe98c', 0.4)
    })
  },

  // Light
  daystarLance: (s) => {
    s.paint(0, 0.3, (b, k) => {
      const from = { x: s.target.x - s.ahead * 90, y: s.target.top - 90 }
      b.stroke([between(from, s.target, Math.max(0, ease.in(k) - 0.4)), between(from, s.target, ease.in(k))], '#fff6cf', 2, 8)
      b.stroke([between(from, s.target, Math.max(0, ease.in(k) - 0.3)), between(from, s.target, ease.in(k))], '#ffffff', 1, 4)
    })
    shine(s, 0.24, 0.3, s.target, { rays: 8, reach: 60, color: '#fff0b8', alpha: 0.6, layer: 'front' })
  },
  catchThread: (s) => s.paint(0, 0.5, (b, k) => range(6).forEach((i) => {
    const angle = (i / 6) * Math.PI * 2
    const from = { x: s.target.x + Math.cos(angle) * 60, y: s.target.y + Math.sin(angle) * 48 }
    b.stroke([from, between(from, s.target, ease.out(span(k, i * 0.05, 0.6)))], i % 2 ? '#ffffff' : '#ffd35c', 1, 2, 1 - span(k, 0.8, 1))
    b.hoop(s.target.x, s.target.y, 12 + i * 6, '#fff0b8', 1, k > 0.4 ? 0.8 * (1 - span(k, 0.8, 1)) : 0)
  })),
  brightShell: (s) => {
    shell(s, s.me, '#ffd35c', '#ffffff')
    shine(s, 0.06, 0.4, s.me, { rays: 12, reach: 80, color: '#fff0b8', alpha: 0.5 })
  },
  focus: (s) => {
    range(3).forEach((i) => s.paint(i * 0.09, 0.3, (b, k) => b.hoop(s.me.x + s.ahead * 24, s.me.y, mix(30, 6, ease.in(k)), ['#ff6a5c', '#ffd35c', '#6ac8ff'][i]!, 3)))
    s.burst(0.3, { ...s.me, x: s.me.x + s.ahead * 24 }, twinkle('star', { count: 6, size: 2, radius: 14 }))
  },

  // Spark
  stormWarning: (s) => {
    s.paint(0, 0.5, (b, k) => {
      const on = Math.floor(k * 8) % 2
      const { x, y } = over(s.target, 18)
      b.poly([{ x, y: y - 14 }, { x: x + 15, y: y + 10 }, { x: x - 15, y: y + 10 }], on ? '#ffd84a' : '#c98a1a')
      b.rect(x - 1, y - 5, 3, 8, '#2a1c10')
      b.rect(x - 1, y + 5, 3, 3, '#2a1c10')
    })
    lightning(s, 0.02, 0.2, { x: s.target.x, y: 0 }, s.target, { colors: GOLD, thick: 3 })
  },
  arcLash: (s) => {
    lightning(s, 0, 0.24, s.me, s.target, { colors: GOLD, thick: 4, bend: 20 })
    lightning(s, 0.08, 0.24, s.target, { x: s.target.x + 40, y: s.target.feet }, { colors: GOLD, thick: 2 })
  },
  boltDash: (s) => {
    lightning(s, 0, 0.26, { x: s.target.x - s.ahead * 110, y: s.target.feet - 20 }, { x: s.target.x + s.ahead * 50, y: s.target.y }, { colors: GOLD, thick: 5, bend: 24 })
    s.echo(0, 0.22, (k) => ({ x: s.target.x - s.ahead * mix(80, 10, k), y: s.target.feet, alpha: 0.6 }), { tint: '#ffe98c', layer: 'back' })
  },
  royalJelly: (s) => {
    s.paint(0, 0.48, (b, k) => range(6).forEach((i) => {
      const angle = (i / 6 + k * 0.3) * Math.PI * 2
      const far = mix(60, 18, ease.both(span(k, 0, 0.7)))
      b.disc(s.target.x + Math.cos(angle) * far, s.target.y + Math.sin(angle) * far * 0.7, 5, i % 2 ? '#ffd35c' : '#ffb52e', 1 - span(k, 0.85, 1))
    }))
    s.burst(0.26, s.target, orbit('dot', { count: 10, size: 2 }), GOLD)
  },
  magnetFist: (s) => {
    steal(s)
    s.paint(0, 0.26, (b, k) => range(3).forEach((i) => b.hoop(s.target.x, s.target.y, mix(56, 10, (k + i / 3) % 1), i % 2 ? '#ff7a5c' : '#8fc8ff', 2)))
  },
  litFuse: (s) => {
    carry(s, s.me, s.target, ({ x, y }, _k, b) => b.disc(x, y, 6, '#2b2c3c'), { lasts: 0.2 })
    s.paint(0.18, 0.36, (b, k, t) => {
      const end = over(s.target, 16 - k * 10)
      b.disc(s.target.x, s.target.top + 4, 8, '#2b2c3c')
      b.stroke([{ x: s.target.x, y: s.target.top - 3 }, end], '#d9b878', 2)
      b.disc(end.x, end.y, 3 + Math.floor(t * 30) % 3, '#ffd84a')
    })
  },
  slowMatch: (s) => {
    carry(s, s.me, s.target, ({ x, y }, k, b) => {
      b.disc(x, y, 4, '#ff7a2a')
      b.disc(x - s.ahead * 6, y + 1, 2 + (1 - k) * 2, '#ffd84a')
    }, { lasts: 0.2 })
    s.paint(0.2, 0.32, (b, k) => {
      b.rect(s.me.x - 1, s.me.top - 22, 3, 14, '#d9b878')
      b.disc(s.me.x, s.me.top - 24 + k * 4, 4, k * 8 % 2 < 1 ? '#ffd84a' : '#ff7a2a')
    })
  },
  pointNorth: (s) => {
    s.paint(0, 0.44, (b, k) => {
      const turn = (1 - ease.out(k)) * Math.PI * 4 - Math.PI / 2
      const tip = (far: number, add = 0) => ({ x: s.target.x + Math.cos(turn + add) * far, y: s.target.y + Math.sin(turn + add) * far })
      b.poly([tip(40), tip(8, 1.57), tip(8, -1.57)], '#ff7a5c', 1 - span(k, 0.85, 1))
      b.poly([tip(-40), tip(8, 1.57), tip(8, -1.57)], '#ffffff', 1 - span(k, 0.85, 1))
    })
  },
}
