import { drift, geyser, twinkle } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, reachOut, shine, shock, smoke, splash } from '../pieces'
import { carry, fade, over, pop, GOLD, TURN, type Sketch } from './shared'

const hop = (k: number) => Math.abs(Math.sin(k * TURN))

function note(b: Brush, x: number, y: number, color: string, alpha = 1) {
  b.disc(x, y, 4, color, alpha, 0.8)
  b.rect(x + 2, y - 14, 2, 14, color, alpha)
  b.rect(x + 4, y - 14, 5, 3, color, alpha)
}
// Rings that go out from a voice
function call(s: Kit, at: { x: number; y: number }, color: string, { start = 0, rings = 3, reach = 90 } = {}) {
  range(rings).forEach((i) => s.paint(start + i * 0.1, 0.42, (b, k) => b.hoop(at.x, at.y, 40 + ease.out(k) * reach, color, 2, 1 - k), 'back'))
}

// Water, ice and wind
export const SHORE_SIGNATURES: Record<string, Sketch> = {
  moonHum: (s) => {
    const high = Math.max(46, s.teamMid.top - 8)
    s.thing('moon', 0, 0.95, (k) => ({ x: s.teamMid.x, y: mix(s.teamMid.feet, high, ease.out(span(k, 0, 0.4))), alpha: fade(k) }), 'back')
    call(s, { x: s.teamMid.x, y: high }, '#fff6cf', { start: 0.24 })
    s.team.forEach((mate, i) => s.paint(0.2 + i * 0.06, 0.55, (b, k) => note(b, mate.x + Math.sin(k * 8 + i) * 8, mix(mate.y, mate.top - 18, ease.out(k)), i % 2 ? s.colors[1] : '#fff6cf', fade(k))))
  },
  // The whole weight comes round once more
  swingBack: (s) => {
    const pivot = { x: s.target.x - s.ahead * 52, y: s.target.feet }
    const spot = (angle: number, far: number) => ({ x: pivot.x + Math.sin(angle) * far * s.ahead, y: pivot.y - Math.cos(angle) * far })
    s.paint(0, 0.5, (b, k) => {
      const lead = mix(-1.35, 1.05, ease.in(span(k, 0, 0.6)))
      const path = (far: number) => range(12).map((i) => spot(mix(lead, Math.max(-1.35, lead - 1.3), i / 11), far))
      b.stroke(path(88), s.colors[2], 15, 1, fade(k, 0.66))
      b.stroke(path(88), s.colors[0], 10, 1, fade(k, 0.66))
      b.stroke(path(92), '#ffffff', 4, 1, fade(k, 0.66))
    })
    splash(s, 0.29, s.target, { wide: 58, tall: 84 })
    shock(s, 0.3, s.target, { reach: 74, rings: 2 })
  },
  // Half a teammate fits, then everybody does
  roomForAll: (s) => {
    const wide = Math.min(s.teamMid.w * 0.56, s.teamMid.x - 8, s.width - s.teamMid.x - 8)
    const tall = Math.min(s.teamMid.feet - 24, wide * 0.95, 150)
    const stones = 17
    range(stones).forEach((i) => s.paint(i * 0.016, 0.8 - i * 0.016, (b, k) => {
      const angle = Math.PI * (1 - i / (stones - 1))
      const [x, y] = [s.teamMid.x + Math.cos(angle) * wide, s.teamMid.feet - Math.sin(angle) * tall - (1 - ease.out(span(k, 0, 0.2))) * 26]
      b.disc(x, y, 12, '#5aa6d8', fade(k), 0.85)
      b.disc(x - 1, y - 2, 10, i % 3 ? '#d9f4ff' : '#ffffff', fade(k), 0.85)
    }, 'back'))
    s.team.forEach((mate) => s.thing('floe', 0.1, 0.7, (k) => ({ x: mate.x, y: mate.feet + 6 - pop(k, 0.3) * 4, wide: pop(k, 0.3), alpha: fade(k) }), 'back'))
    s.burst(0.2, s.team, drift('flake', { count: 8 }))
  },
  softLanding: (s) => {
    const { x, feet } = s.target
    s.thing('cloud', 0, 0.85, (k) => {
      const sag = Math.sin(span(k, 0.2, 0.6) * Math.PI)
      return { x, y: feet + mix(46, 2, ease.back(span(k, 0, 0.28))) + sag * 5, frame: k < 0.3 ? 2 : 1, wide: 1 + sag * 0.12, tall: 1 - sag * 0.18, alpha: span(k, 0, 0.12) * fade(k) }
    })
    smoke(s, 0.16, { x, y: feet }, { count: 8, reach: 54, size: 8, colors: ['#ffffff', '#e6f6f3', '#a9d6d0'], rise: 6, lasts: 0.5 })
    s.burst(0.1, s.target, drift('feather', { count: 10, size: 2 }))
  },
  cloudburst: (s) => {
    const at = { x: s.target.x, y: Math.max(26, s.target.top - 34) }
    s.paint(0.2, 0.42, (b, k) => {
      const low = mix(at.y, s.target.feet, ease.in(span(k, 0, 0.34)))
      b.ray(at, { x: at.x, y: low }, 26, 20, s.colors[2], 0.8 * fade(k, 0.7))
      b.ray(at, { x: at.x, y: low }, 17, 12, s.colors[1], 0.8 * fade(k, 0.7))
      range(6).forEach((i) => b.rect(at.x - 22 + i * 8, mix(at.y, low, (k * 3 + luck(i)) % 1), 2, 16, '#ffffff', fade(k, 0.7)))
    })
    s.thing('cloud', 0, 0.75, (k) => ({ x: at.x, y: at.y + mix(-34, 0, ease.out(span(k, 0, 0.25))), frame: 0, wide: 1 + Math.sin(k * 30) * 0.03, alpha: span(k, 0, 0.15) * fade(k) }))
    splash(s, 0.36, s.target, { wide: 60, tall: 46 })
    s.foes.filter(({ id }) => id !== s.target.id).forEach((foe) => s.burst(0.34, foe, geyser('drop', { count: 10 })))
  },
  // Everything it swallowed comes out at once
  nyut: (s) => {
    const loot = ['#ff8a7a', '#ffd35c', '#7ed67a', '#8fc8ff', '#c3a8ff']
    s.paint(0, 0.2, (b, k) => b.hoop(s.me.x, s.me.y, mix(54, 14, k), '#fff6dd', 4))
    s.foes.forEach((foe, i) => range(4).forEach((j) => {
      const color = loot[(i * 2 + j) % loot.length]!
      const start = 0.1 + j * 0.05 + i * 0.03
      carry(s, s.me, foe, ({ x, y }, k, b) => {
        b.disc(x, y, 8, '#2a1d3f')
        b.disc(x, y, 6 + Math.sin(k * 20), color)
        b.rect(x - 3, y - 3, 2, 2, '#ffffff')
      }, { start, lasts: 0.24, arc: 24 + j * 16 })
      s.paint(start + 0.24, 0.16, (b, k) => b.hoop(foe.x + (j - 1.5) * 9, foe.y + (j % 2 ? 8 : -8), 6 + k * 15, color, 3, 1 - k))
    }))
  },
}

// Fire and leaves
export const LAND_SIGNATURES: Record<string, Sketch> = {
  warmDraught: (s) => {
    const { x, top, feet } = s.target
    const cup = { x: x + s.ahead * 4, y: feet - 6 }
    const pot = { x: x - s.ahead * 50, y: Math.max(40, top - 30) }
    s.paint(0.14, 0.34, (b, k) => b.stroke([{ x: pot.x + s.ahead * 42, y: pot.y - 10 }, { x: cup.x, y: pot.y + 6 }, { x: cup.x, y: mix(pot.y, cup.y - 12, ease.in(span(k, 0, 0.4))) }], '#c9702c', 4, 4, fade(k)))
    s.thing('kettle', 0, 0.6, (k) => ({ x: pot.x, y: pot.y, flip: s.ahead < 0, turn: s.ahead * 0.07 * ease.both(span(k, 0.1, 0.3)), alpha: span(k, 0, 0.12) * fade(k) }))
    s.thing('cup', 0, 0.9, (k) => ({ x: cup.x, y: cup.y, frame: k * 5, tall: pop(k, 0.2), foot: true, alpha: fade(k) }))
    range(3).forEach((i) => s.paint(0.34 + i * 0.06, 0.55, (b, k) => b.stroke(range(8).map((j) => ({ x: cup.x + (i - 1) * 9 + Math.sin(j * 0.9 + k * 7) * 3, y: cup.y - 26 - k * 26 - j * 4 })), '#fff6e6', 3, 1, fade(k, 0.5))))
  },
  // Fuses first, the noise comes next turn
  grandFinale: (s) => {
    const paints = ['#ffd35c', '#ff8a7a', '#8fc8ff']
    ;[-2, -1, 1, 2].forEach((spot, i) => {
      const at = { x: s.me.x + spot * 27, y: s.me.feet + 10 - Math.abs(spot) * 7 }
      s.thing('rocket', i * 0.05, 0.95 - i * 0.05, (k) => ({ x: at.x, y: at.y, tall: pop(k, 0.24), foot: true, turn: spot * 0.02 + Math.sin(k * 60 + i) * 0.004 * span(k, 0.5, 1), alpha: fade(k, 0.88) }))
      s.paint(0.2 + i * 0.05, 0.62, (b, k) => range(5).forEach((j) => {
        const [angle, far] = [luck(j + Math.floor(k * 14)) * TURN, 4 + luck(j + Math.floor(k * 14) * 3) * 11]
        b.rect(at.x + Math.cos(angle) * far, at.y - 12 + Math.sin(angle) * far * 0.6, 3, 3, j % 2 ? '#ffffff' : paints[i % 3]!, fade(k))
      }))
    })
  },
  burnTheCandle: (s) => {
    const mid = { x: s.target.x, y: Math.max(26, s.target.top - 16) }
    s.thing('candle', 0, 0.62, (k) => ({ ...mid, wide: Math.max(0.1, mix(0.8, 0.12, ease.in(span(k, 0.1, 0.62)))), alpha: span(k, 0, 0.1) * fade(k) }))
    s.paint(0, 0.62, (b, k) => [-1, 1].forEach((way) => {
      const x = mid.x + way * 80 * Math.max(0.1, mix(0.8, 0.12, ease.in(span(k, 0.1, 0.62))))
      const high = 20 + Math.sin(k * 50 + way) * 5
      b.poly([{ x: x - 8, y: mid.y }, { x, y: mid.y - high }, { x: x + 8, y: mid.y }, { x, y: mid.y + 8 }], '#ff7a2e', fade(k))
      b.poly([{ x: x - 4, y: mid.y }, { x, y: mid.y - high * 0.6 }, { x: x + 4, y: mid.y }, { x, y: mid.y + 5 }], '#fff0a8', fade(k))
    }))
    s.paint(0.34, 0.3, (b, k) => {
      const low = mix(mid.y, s.target.feet, ease.in(span(k, 0, 0.3)))
      b.ray(mid, { x: s.target.x, y: low }, 5, 24, '#8a4fd8', 0.75 * fade(k, 0.5))
      b.ray(mid, { x: s.target.x, y: low }, 2, 12, '#ffd35c', 0.9 * fade(k, 0.5))
    })
    s.burst(0.36, s.target, geyser('flame', { count: 20, size: 2 }))
  },
  bogGrip: (s) => {
    const { x, y, feet } = s.target
    const mud = ['#5f7a35', '#a9c46a', '#2f3a1f'] as const
    s.paint(0, 0.85, (b, k) => {
      b.disc(x, feet, 56 * ease.out(span(k, 0, 0.3)), mud[2], fade(k), 0.24)
      b.disc(x, feet - 1, 48 * ease.out(span(k, 0, 0.3)), mud[0], fade(k), 0.22)
    }, 'back')
    ;[-1, 1, -0.45, 0.5].forEach((way, i) => reachOut(s, 0.04 + i * 0.04, 0.75, { x: x + way * 52, y: feet + 4 }, { x: x - way * 16, y: y - 14 + i * 9 }, { thick: 9, colors: mud, sway: 6, seed: i }))
    s.burst(0.28, s.target, geyser('bubble', { count: 10, size: 1 }), mud)
  },
  // One after the other, in step
  parade: (s) => {
    const line = [...s.team].sort((a, b) => a.x - b.x)
    line.forEach((mate, i) => {
      s.paint(0.08 + i * 0.12, 0.3, (b, k) => b.hoop(mate.x, mate.feet, 10 + ease.out(k) * 34, GOLD[0], 4, 1 - k, 0.26), 'back')
      s.paint(0.08 + i * 0.12, 0.6, (b, k) => note(b, mate.x - 6 + k * 12, mate.top - 6 - hop(k * 0.5) * 20, i % 2 ? GOLD[1] : '#ff8a7a', fade(k)))
    })
    const [first, last] = [line[0]!, line.at(-1)!]
    s.thing('drum', 0, 0.85, (k) => ({ x: (first.x + (line[1] ?? first).x) / 2, y: s.teamMid.feet + 16, frame: Math.floor(k * 9) % 2, tall: pop(k, 0.2) * (1 - hop(k * 2) * 0.06), foot: true, alpha: fade(k) }))
    s.thing('baton', 0, 0.8, (k) => ({ ...between({ x: first.x, y: first.top }, { x: last.x, y: last.top }, k, 46), turn: k * 3, alpha: fade(k) }))
    range(24).forEach((i) => s.paint(luck(i) * 0.3, 0.6, (b, k) => b.rect(s.teamMid.x + (luck(i + 9) - 0.5) * s.teamMid.w * 1.1, mix(s.teamMid.top - 40, s.teamMid.feet, k), 4, 2 + (i % 2) * 2, ['#ff8a7a', '#ffd35c', '#8fc8ff', '#7ed67a'][i % 4]!, fade(k))))
  },
}

// The bolt goes on where the last one stood
export const SPARK_SIGNATURES: Record<string, Sketch> = {
  chainSpark: (s) => {
    const others = s.foes.filter(({ id }) => id !== s.target.id).sort((a, b) => Math.hypot(a.x - s.target.x, a.y - s.target.y) - Math.hypot(b.x - s.target.x, b.y - s.target.y))
    ;[s.me, s.target, ...others].forEach((from, i, line) => {
      const to = line[i + 1]
      if (!to) return
      const start = i ? 0.24 + i * 0.12 : 0.1
      lightning(s, start, 0.34, i ? from : over(from, -10), to, { colors: GOLD, thick: i ? 4 : 7, bend: i ? 12 : 20 })
      s.paint(start, 0.26, (b, k) => b.hoop(to.x, to.y, 8 + ease.out(k) * 26, GOLD[0], 3, 1 - k))
      s.burst(start + 0.05, to, twinkle('star', { count: 6 }), GOLD)
    })
  },
  // Whoever touches the coil feels it
  groundingCoil: (s) => {
    const { x, feet, top, w } = s.me
    const turns = 6
    for (const layer of ['back', 'front'] as const) range(turns).forEach((i) => s.paint(i * 0.03, 0.8 - i * 0.03, (b, k) => {
      const y = mix(feet, top + 6, i / (turns - 1))
      const wide = (w / 2 + 12) * pop(k, 0.25)
      const half = range(13).map((j) => {
        const angle = (j / 12) * Math.PI + (layer === 'back' ? Math.PI : 0)
        return { x: x + Math.cos(angle) * wide, y: y + Math.sin(angle) * wide * 0.24 }
      })
      b.stroke(half, '#8a4a1c', 6, 6, fade(k))
      b.stroke(half, Math.floor(k * 16) % turns === i ? '#ffffff' : '#e8a04a', 3, 3, fade(k))
    }, layer))
    lightning(s, 0.14, 0.3, { x, y: Math.max(0, top - 90) }, over(s.me), { colors: GOLD, thick: 6 })
    ;[-1, 1].forEach((way) => lightning(s, 0.26, 0.4, { x, y: feet }, { x: x + way * 110, y: feet + 6 }, { colors: GOLD, thick: 4, bend: 6 }))
  },
  // The box plays, and everybody hops along
  musicBox: (s) => {
    const { x, w, top, feet } = s.teamMid
    const [left, right] = [Math.max(4, x - w * 0.6), Math.min(s.width - 4, x + w * 0.6)]
    const mid = mix(top, feet, 0.36)
    const height = (share: number, t: number) => mid + Math.sin(share * 7 - t * 7) * 9
    s.paint(0, 0.95, (b, k, t) => {
      const drawn = ease.out(span(k, 0, 0.35))
      if (drawn < 0.05) return
      range(4).forEach((line) => b.stroke(range(25).map((i) => ({ x: mix(left, right, (i / 24) * drawn), y: height((i / 24) * drawn, t) + line * 9 })), line % 2 ? '#fff6cf' : GOLD[0], 2, 2, fade(k)))
      range(7).forEach((i) => {
        const share = (i + 0.6) / 7
        if (share < drawn) note(b, mix(left, right, share), height(share, t) + ((i * 2) % 4) * 9 - hop(t * 1.4 + i * 0.2) * 9, ['#ff7fa0', '#ffffff', '#c98a1a'][i % 3]!, fade(k))
      })
    })
    s.team.forEach((mate, i) => s.paint(0.24 + i * 0.07, 0.4, (b, k) => b.hoop(mate.x, mate.feet, 12 + ease.out(k) * 30, '#ff9ec4', 3, 1 - k, 0.26), 'back'))
  },
  daybreak: (s) => {
    const high = Math.max(62, s.teamMid.top + 4)
    shine(s, 0.1, 0.85, { x: s.teamMid.x, y: high }, { rays: 14, reach: 190, color: '#ffe69a', alpha: 0.45 })
    s.thing('sun', 0, 0.95, (k) => ({ x: s.teamMid.x, y: mix(s.teamMid.feet + 30, high, ease.back(span(k, 0, 0.42))), frame: (k * 9) % 3, alpha: span(k, 0, 0.1) * fade(k) }), 'back')
    s.burst(0.3, s.team, geyser('star', { count: 8 }))
  },
}
