import type { Point } from '../../elements'
import { dome, drift, rose, twinkle } from '../../parts'
import { between, ease, luck, mix, range, span, type Kit, type Stays } from '../kit'
import { cracks, shock, sky } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { amid, blast, debris, inside, puffs, type Three } from './land-kit'

const COLD: Three = ['#4f9fdc', '#c4ecff', '#ffffff']
const DUST: Three = ['#d8c6a8', '#b09a7c', '#7d6a56']
const RUNE = '#c8ffb0'
const BRONZE = { light: '#ffe9b0', body: '#d9b45c', dark: '#7d6638' }
const TURN = Math.PI * 2

export const STONE: Record<string, UltimateScene> = {
  // A door where there was none, and somebody behind it
  theDoorOpens: scene({
    rise: 1040, strike: 420, move: 'stand', dark: 0.7, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.06 } },
    onRise: (s) => {
      const door = gate(s)
      s.paint(0, 0.24, (b, k) => b.disc(door.x, door.y, 20 + k * 46, '#0f0c22', 0.5 * k, 0.2), 'floor')
      s.thing('stoneDoor', 0.06, 0.2, (k) => ({ x: door.x, y: mix(-10, door.y, ease.in(k)), foot: true, flip: s.ahead < 0, tall: door.fit, wide: door.fit }), 'back')
      s.thing('stoneDoor', 0.26, 0.78, (k, t) => ({
        x: door.x + (k > 0.36 && k < 0.62 ? Math.round(Math.sin(t * 60)) : 0), y: door.y, foot: true, flip: s.ahead < 0, frame: span(k, 0.6, 0.7) * 1.1 + span(k, 0.9, 1) * 0.9,
        tall: door.fit * (1 - Math.sin(Math.min(1, t / 0.12) * Math.PI) * 0.1), wide: door.fit * (1 + Math.sin(Math.min(1, t / 0.12) * Math.PI) * 0.06),
      }), 'back', 'phase')
      s.shake(0.26, 'big')
      shock(s, 0.26, { ...door, feet: door.y }, { reach: 120, color: '#e0cba4' })
      puffs(s, 0.25, door, { count: 16, wide: 104, size: 12, layer: 'back' })
      cracks(s, 0.26, { ...door, feet: door.y + 2 }, { reach: 66, arms: 9, color: '#2b2440' })
      // Cold comes through the crack
      s.shake(0.74)
      const slit = { x: door.x + s.ahead * 22, y: door.y - 46 }
      s.paint(0.74, 0.3, (b, k) => {
        const far = ease.out(k)
        // Falls across the ground and is lost there
        const pieces = 12
        range(pieces).forEach((i) => {
          const [near, away] = [i / pieces, (i + 1) / pieces]
          const at = (share: number, side: number) => ({ x: slit.x + s.ahead * 190 * far * share, y: door.y - 5 + (side ? 34 : 10) * share })
          b.poly([at(near, 0), at(away, 0), at(away, 1), at(near, 1)], i < 5 ? COLD[1] : COLD[0], 0.55 * (1 - near) ** 1.4)
        })
      }, 'back', 'phase')
      range(16).forEach((i) => s.paint(0.76 + luck(i) * 0.16, 0.5, (b, k) => b.disc(slit.x + s.ahead * k * (30 + luck(i) * 90), mix(slit.y + (luck(i + 5) - 0.5) * 60, door.y, k), 2 + luck(i) * 3, i % 2 ? COLD[1] : '#a8cfe8', 0.8 * (1 - k)), 'back'))
    },
    onStrike: (s) => {
      const door = gate(s)
      const from = { x: door.x + s.ahead * 8, y: door.y - 46 }
      const aim = between(s.target, from, 30 / Math.max(30, Math.hypot(s.target.x - from.x, s.target.y - from.y)))
      const left = aim.x < from.x
      // Points away from the door, never upside down
      const turn = (left ? Math.atan2(from.y - aim.y, from.x - aim.x) : Math.atan2(aim.y - from.y, aim.x - from.x)) / TURN
      s.thing('stoneDoor', 0, 0.12, (k) => ({ ...door, tall: door.fit, wide: door.fit, foot: true, flip: s.ahead < 0, frame: 2 + k * 2.9 }), 'back', false)
      s.thing('stoneDoor', 0.12, 0.6, () => ({ ...door, tall: door.fit, wide: door.fit, foot: true, flip: s.ahead < 0, frame: 4 }), 'back')
      // Shut again, and it stays where it is
      s.thing('stoneDoor', 0.72, 0.16, (k) => ({ ...door, tall: door.fit, wide: door.fit, foot: true, flip: s.ahead < 0, frame: 4.9 * (1 - ease.in(k)) }), 'back', true)
      s.shake(0.88)
      s.paint(0.02, 0.5, (b, k) => range(7).forEach((i) => {
        const angle = (i / 7) * TURN + 0.3
        b.ray(from, { x: from.x + Math.cos(angle) * 300, y: from.y + Math.sin(angle) * 300 }, 3, 40, COLD[1], 0.24 * (1 - k))
      }), 'floor')
      s.flash(0.04, '#dff6ff', 0.42)
      const punch = (t: number) => ease.in(span(t, 0.08, 0.38))
      s.paint(0.08, 0.5, (b, k, t) => {
        const now = between(from, aim, punch(t + 0.08))
        b.ray(from, now, 8, 20, COLD[0], 0.6 * (1 - span(k, 0.7, 1)))
        b.ray(from, now, 4, 11, COLD[1], 0.9 * (1 - span(k, 0.7, 1)))
      })
      s.thing('lightFist', 0.06, 0.66, (k, t) => ({
        ...between(from, aim, punch(t + 0.06)), flip: left, turn, wide: mix(0.3, 1.25, span(t, 0, 0.3)), tall: mix(0.3, 1.25, span(t, 0, 0.3)), alpha: 1 - span(k, 0.7, 1),
      }))
      s.burst(0.3, s.team, dome('rock', { count: 16 }), ['#b99a72', '#c4ecff', '#7f8294'])
    },
    onHit: (s, at) => {
      blast(s, 0, at, { reach: 62, colors: COLD, points: 10 })
      shock(s, 0, at, { reach: 120, rings: 3, color: COLD[1] })
      debris(s, 0, at, at.feet, 'boulder', { count: 4, reach: 130, up: 170, size: 0.5, lasts: 0.55 })
      s.shake(0, 'big')
    },
  }),

  // It was holding for a very long time
  caveIn: scene({
    rise: 920, strike: 760, move: 'stomp', dark: 0.7, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.04 } },
    onRise: (s) => {
      roof(s, 0, 0.92, (t) => ease.out(span(t, 0, 0.42)), 'phase')
      teeth(s).forEach(({ x, y, i }) => s.thing('stalactite', 0.04 + luck(i) * 0.1, 0.88 - luck(i) * 0.1, (k, t) => ({ x: x + (k > 0.55 ? Math.round(Math.sin(t * 55 + i)) : 0), y: mix(-60, y, ease.out(span(t, 0, 0.4))), flip: i % 2 > 0 }), 'back', 'phase'))
      // Sand runs before anything falls
      range(8).forEach((i) => sand(s, 0.24 + luck(i) * 0.3, s.width * ((i + luck(i)) / 8), mix(s.foeMid.feet, s.teamMid.feet, luck(i + 6)) + 8, i))
      s.shake(0.34)
      s.shake(0.62)
      // The lamps swing
      s.paint(0.3, 0.62, (b, _, t) => b.wash('#0c0814', 0.16 + 0.16 * Math.sin(t * 15)), 'floor', 'phase')
    },
    onStrike: (s) => {
      roof(s, 0, 0.62, (t) => 1 + span(t, 0.26, 0.62) * 0.35)
      s.shake(0.27, 'big')
      shock(s, 0.27, s.me, { reach: 90, color: DUST[0] })
      puffs(s, 0.27, { x: s.me.x, y: s.me.feet + 3 }, { wide: 56 })
      const near = (x: number) => Math.abs(x - s.foeMid.x) < s.foeMid.w * 0.5 - 8
      teeth(s).forEach(({ x, y, i }) => {
        if (!near(x)) return s.thing('stalactite', 0, 0.7, (k, t) => ({ x: x + Math.round(Math.sin(t * 55 + i) * (1 - k)), y: y - ease.in(k) * 70, flip: i % 2 > 0 }), 'back')
        const starts = 0.29 + luck(i) * 0.16
        const ground = s.foeMid.feet + (i % 2 ? 10 : -12)
        const layer = i % 2 ? 'front' : 'back'
        s.thing('stalactite', 0, starts, (_, t) => ({ x: x + Math.round(Math.sin(t * 60 + i)), y, flip: i % 2 > 0 }), 'back')
        // Stands in the ground for a moment, then breaks
        s.thing('stalactite', starts, 0.2, (k) => ({ x, y: mix(y, ground - 30, ease.in(k)), flip: i % 2 > 0 }), layer)
        s.thing('stalactite', starts + 0.2, 0.3, (k) => ({ x, y: ground - 30, flip: i % 2 > 0, tall: 1 - Math.sin(Math.min(1, k * 3) * Math.PI) * 0.1, alpha: 1 - span(k, 0.7, 1) }), layer)
        puffs(s, starts + 0.18, { x, y: ground }, { count: 7, wide: 30, size: 9, layer })
        debris(s, starts + 0.2, { x, y: ground - 10 }, ground, 'boulder', { count: 3, reach: 50, up: 130, size: 0.4, spread: 14 })
      })
      s.foes.forEach((foe, i) => range(2).forEach((n) => {
        const starts = 0.36 + i * 0.05 + n * 0.16
        const x = foe.x + (n ? 22 : -18)
        s.thing('boulder', starts, 0.8, (k, t) => ({ x: x + (n ? 1 : -1) * span(t, 0.22, 0.7) * 16, y: t < 0.22 ? mix(-30, foe.feet - 14, (t / 0.22) ** 2) : foe.feet - 14 - Math.abs(Math.sin(span(t, 0.22, 0.6) * Math.PI)) * 16, frame: Math.floor(Math.min(t, 0.6) * 10 + n) % 4, alpha: 1 - span(k, 0.86, 1), size: 1 }), n ? 'front' : 'back')
      }))
      s.shake(0.5, 'big')
      s.shake(0.66)
      puffs(s, 0.52, { x: s.foeMid.x, y: s.foeMid.feet + 10 }, { count: 18, wide: s.foeMid.w * 0.66, size: 15, lasts: 0.7 })
      cracks(s, 0.5, { ...s.foeMid, feet: s.foeMid.feet + 2 }, { reach: s.foeMid.w * 0.5, arms: 11, color: '#2b2230' })
    },
    onHit: (s, at) => {
      blast(s, 0, at, { reach: 34, colors: ['#6a4c2c', '#b99a72', '#f0e0c0'], points: 8 })
      debris(s, 0, { x: at.x, y: at.top + 10 }, at.feet, 'boulder', { count: 3, reach: 110, up: 140, size: 0.5, spread: 20, lasts: 0.55 })
      s.shake(0)
    },
  }),

  // One light after the other, and the circle is whole
  oldStones: scene({
    rise: 1100, strike: 620, move: 'sing', dark: 0.62, shots: { rise: { on: 'team', zoom: 1.04 }, strike: { on: 'team', zoom: 1.06 } },
    onRise: (s) => {
      sky(s, 0, 0.6, '#142a2c', 0.45)
      henge(s).forEach(({ x, y, layer, near, kind }, i) => {
        const [up, lit] = [0.04 + i * 0.05, 0.54 + i * 0.075]
        s.thing('menhir', up, lit - up, (_, t) => ({ x: x + (t < 0.2 ? Math.round(Math.sin(t * 60)) : 0), y, foot: true, flip: i % 3 === 0, frame: kind * 2, tall: (near ? 0.52 : 1) * ease.back(span(t, 0, 0.26)) + 0.01 }), layer)
        s.thing('menhir', lit, 1.1 - lit, () => ({ x, y, foot: true, flip: i % 3 === 0, frame: kind * 2 + 1, tall: near ? 0.52 : 1 }), layer, 'phase')
        s.paint(lit, 0.26, (b, k) => b.hoop(x, y - (near ? 24 : 46), 8 + k * 22, RUNE, 3, 1 - k), layer)
        puffs(s, up, { x, y: y + 2 }, { count: 6, wide: 28, size: 7, layer })
      })
      s.shake(0.1)
      s.shake(0.3)
    },
    onStrike: (s) => {
      const stones = henge(s)
      stones.forEach(({ x, y, layer, near, kind }, i) => s.thing('menhir', 0, near ? 0.9 : 0.3, (k) => ({ x, y, foot: true, flip: i % 3 === 0, frame: kind * 2 + 1, tall: near ? Math.max(0.01, 0.52 * (1 - ease.in(span(k, 0.66, 1)))) : 1, alpha: near ? 1 - span(k, 0.9, 1) : 1 }), layer, !near))
      const { x, y, wide, deep } = ringOf(s)
      const point = (share: number) => ({ x: x + Math.cos(share * TURN - Math.PI / 2) * wide, y: y + Math.sin(share * TURN - Math.PI / 2) * deep })
      s.paint(0, 0.36, (b, k) => {
        const path = range(49).map((i) => point((i / 48) * ease.both(k)))
        b.stroke(path, '#5fae4a', 6)
        b.stroke(path, RUNE, 3)
        const head = path.at(-1)!
        if (k < 1) b.disc(head.x, head.y, 6, '#ffffff')
      }, 'floor', true)
      // Whole. Light stands on the line like a curtain
      s.paint(0.36, 0.8, (b, k, t) => {
        const up = Math.sin(Math.min(1, k * 1.15 + 0.08) * Math.PI) ** 0.6
        // From the left end over the far side to the right end
        const far = range(33).map((i) => point(-0.25 + i / 64))
        for (const [high, color, alpha] of [[78, '#5fae4a', 0.34], [54, '#8fe07a', 0.4], [26, RUNE, 0.6]] as const) {
          b.poly([...far.map((at, i) => ({ x: at.x, y: at.y - high * up * (0.72 + 0.28 * Math.sin(i * 0.9 + t * 8)) })), ...far.map((at) => ({ x: at.x, y: at.y + 1 })).reverse()], color, alpha)
        }
      }, 'back')
      s.paint(0.36, 0.3, (b, k) => b.disc(x, y, wide * ease.out(k), RUNE, 0.24, deep / wide), 'floor', true)
      s.flash(0.36, '#d8ffc8', 0.34)
      s.shake(0.36)
      // Whatever one of them carries, all of them carry
      s.paint(0.42, 0.24, (b, k) => s.team.slice(1).forEach((mate, i) => {
        const [a, z] = [s.team[i]!, mate]
        const path = range(9).map((n) => { const at = between(a, z, (n / 8) * k, 16); return { x: at.x, y: at.y + 14 } })
        b.stroke(path, '#5fae4a', 5)
        b.stroke(path, '#f0ffe4', 2)
      }), 'back', true)
      s.burst(0.4, s.team, [drift('leaf', { count: 8 }), twinkle('plus', { count: 10, radius: 34 })], [RUNE, '#ffffff', '#5fae4a'])
    },
  }),

  // It goes first. The hill follows
  rockslide: scene({
    rise: 760, strike: 660, move: 'roll', dark: 0.46, shots: { rise: { on: 'caster', zoom: 1.2 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      puffs(s, 0.06, { x: s.me.x - s.ahead * 16, y: s.me.feet + 2 }, { count: 9, wide: 40 })
      puffs(s, 0.34, { x: s.me.x - s.ahead * 20, y: s.me.feet + 2 }, { count: 12, wide: 58, size: 11 })
      range(3).forEach((i) => s.shake(0.2 + i * 0.2))
      // Gravel jumps on the ground
      range(26).forEach((i) => s.paint(0.14 + luck(i) * 0.4, 0.24, (b, k) => b.rect(luck(i + 4) * s.width, mix(s.foeMid.feet, s.teamMid.feet, luck(i + 8)) + 6 - Math.sin(k * Math.PI) * (6 + luck(i) * 12), 3, 2, i % 2 ? DUST[1] : DUST[2])))
      // Here comes the hill
      heap(s).forEach(({ x, y, i }) => {
        const falls = 0.1 + i * 0.09
        s.thing('boulder', falls, 0.76 - falls, (_, t) => ({ x, y: t < 0.2 ? mix(-40, y, (t / 0.2) ** 2) : y - Math.abs(Math.sin(span(t, 0.2, 0.42) * Math.PI)) * 14, frame: Math.floor(Math.min(t, 0.4) * 10 + i) % 4 }), 'back', 'phase')
        puffs(s, falls + 0.18, { x, y: y + 20 }, { count: 6, wide: 30, size: 9, layer: 'back' })
        s.shake(falls + 0.2)
      })
    },
    onStrike: (s) => {
      heap(s).forEach(({ x, y, i }) => {
        const end = slope(s, 1.3)
        s.thing('boulder', 0, 0.62 + i * 0.05, (k, t) => ({ ...between({ x, y }, { x: end.x, y: end.y - 14 }, ease.in(k)), frame: Math.floor(t * (8 + k * 14) + i) % 4 }), 'back')
      })
      const count = 13
      range(count).forEach((i) => {
        const last = i === count - 1
        const starts = last ? 0.44 : 0.02 + (i / count) * 0.46
        const lasts = last ? 0.5 : 0.36 + luck(i) * 0.16
        const size = last ? 2 : i % 4 === 3 ? 1.5 : 1
        const lane = last ? 6 : (luck(i + 3) - 0.5) * 26
        const layer = lane > -2 ? 'front' : 'back'
        s.thing('boulder', starts, lasts, (k, t) => {
          const at = slope(s, mix(-0.12, 1.24, k ** 1.15))
          const hop = Math.abs(Math.sin(k * Math.PI * (last ? 3 : 4) + i)) * (last ? 10 : 8 + luck(i) * 18)
          return { x: at.x, y: at.y + lane - hop - size * 14, frame: Math.floor(t * (last ? 12 : 18) + i) % 4, size }
        }, layer)
        range(4).forEach((n) => {
          const at = slope(s, 0.1 + n * 0.27)
          puffs(s, starts + lasts * (0.12 + n * 0.22), { x: at.x, y: at.y + lane + 2 }, { count: 3, wide: 14, size: last ? 13 : 8, lasts: 0.36, layer })
        })
      })
      s.shake(0.12)
      s.shake(0.36, 'big')
      s.shake(0.72, 'big')
    },
    onHit: (s, at, count) => {
      blast(s, 0, at, { reach: 36 + count * 5, colors: ['#6a4c2c', '#b99a72', '#f0e0c0'], points: 7 + count })
      debris(s, 0, at, at.feet, 'boulder', { count: 4, reach: 130, up: 170, size: 0.5, lasts: 0.55, way: s.cast.wide ? s.ahead * 0.6 : 0 })
    },
  }),

  // Heard by everybody. Nothing after it is
  lastBell: scene({
    rise: 1040, strike: 760, move: 'stand', dark: 0.75, shots: { rise: { on: 'all', zoom: 1.01 }, strike: { on: 'all', zoom: 1.01 } },
    onRise: (s) => {
      sky(s, 0, 0.6, '#232038', 0.55)
      // Drawn up on the side of whoever rings it
      s.paint(0.05, 0.99, (b, k) => chain(b, s, PULL * ease.both(span(k, 0.3, 0.9)), ease.out(span(k, 0, 0.42))), 'back', 'phase')
      s.thing('greatBell', 0.05, 0.99, (k) => bellAt(s, PULL * ease.both(span(k, 0.3, 0.9)), ease.out(span(k, 0, 0.42)), 1), 'back', 'phase')
      s.shake(0.36)
      range(5).forEach((i) => s.paint(0.5 + i * 0.06, 0.4, (b, k) => b.rect(s.width / 2 + (luck(i) - 0.5) * 60, 14 + k * 60, 2, 2, DUST[1], 1 - k)))
    },
    onStrike: (s) => {
      const rings = 0.27
      const angle = (t: number) => (t < 0.54 ? PULL * Math.cos((t / 0.54) * Math.PI) : -PULL * Math.cos(((t - 0.54) / 0.7) * Math.PI) * Math.exp(-(t - 0.54) * 1.4))
      const away = (t: number) => 1 - ease.in(span(t, 0.95, 1.35))
      s.paint(0, 1.35, (b, _, t) => chain(b, s, angle(t), away(t)), 'back')
      s.thing('greatBell', 0, 0.62, (_, t) => bellAt(s, angle(t), 1, t < rings ? 2 : 0), 'front')
      s.thing('greatBell', 0.62, 0.73, (_, t) => bellAt(s, angle(t + 0.62), away(t + 0.62), t < 0.35 ? 0 : 1), 'back')
      const { x, y, long, size } = hung(s)
      const mouth = { x, y: y + long + 48 * size }
      s.shake(rings, 'big')
      s.flash(rings, BRONZE.light, 0.42)
      blast(s, rings, mouth, { reach: 60, lasts: 0.26, colors: ['#7d6638', '#d9b45c', '#ffe9b0'], points: 14 })
      // Sound that can be seen
      range(6).forEach((i) => s.paint(rings + i * 0.085, 0.75, (b, k) => {
        const far = 16 + ease.out(k) * s.width * 0.72
        b.hoop(mouth.x, mouth.y, far, BRONZE.dark, 9 - i, 0.5 * (1 - k), 0.62)
        b.hoop(mouth.x, mouth.y, far - 2, i % 2 ? BRONZE.body : BRONZE.light, 5 - i * 0.5, 1 - k, 0.62)
      }))
      // And then cotton wool
      s.paint(0.42, 0.34, (b, k) => b.wash('#7f8094', 0.4 * k), 'floor', true)
      s.paint(0.42, 0.34, (b, k) => b.wash('#9a9bb0', 0.2 * k), 'front', true)
      s.shake(rings + 0.2)
      range(18).forEach((i) => s.paint(rings + 0.05 + luck(i) * 0.3, 1, (b, k, t) => b.rect(luck(i + 7) * s.width + Math.sin(t * 5 + i) * 3, mix(10, s.height, k), 2, 2, i % 2 ? DUST[0] : DUST[2], 0.9 * (1 - k)), 'back'))
    },
    onHit: (s, at) => {
      s.paint(0, 0.5, (b, k) => range(3).forEach((i) => b.hoop(at.x, at.y, 14 + i * 13 + Math.sin(k * 30 + i) * 3, i % 2 ? BRONZE.body : BRONZE.light, 3, 1 - k)))
      s.burst(0, at, rose('hoop', 4, { count: 8, radius: 36 }), [BRONZE.light, '#b8b9cc', BRONZE.body])
    },
  }),
}

const gate = (s: Kit) => {
  const { x, feet } = amid(s, s.cast.wide ? 0.26 : 0.5)
  // The far side has less room above it
  const far = s.cast.wide && s.ahead < 0
  return { x: inside(s, x, 63), y: feet + (far ? 2 : s.cast.wide ? -14 : -4), fit: far ? 0.88 : 1 }
}

// Rock overhead. How far it has come down, 1 is as low as it hangs
function roof(s: Kit, from: number, lasts: number, low: (seconds: number) => number, stays: Stays = false) {
  const edge = range(Math.ceil(s.width / 13) + 2).map((i) => ({ x: i * 13 - 6, y: 24 + luck(i) * 16 + (i % 3 ? 0 : 8) }))
  s.paint(from, lasts, (b, _, t) => {
    const drop = -60 * (1 - low(t))
    const shape = (lift: number) => [...edge.map(({ x, y }) => ({ x, y: y + drop - lift })), { x: s.width + 20, y: -40 }, { x: -20, y: -40 }]
    b.poly(shape(0), '#1a1322')
    b.poly(shape(3), '#5a4a48')
    b.poly(shape(9), '#40343c')
    b.poly(shape(19), '#2a2130')
  }, 'back', stays)
}
// Trickles, frays on its way down, and leaves a little heap
function sand(s: Kit, from: number, x: number, ground: number, seed: number) {
  s.paint(from, 0.64, (b, k, t) => {
    const [top, low] = [mix(30, ground, ease.in(span(k, 0.66, 1))), mix(30, ground, ease.in(Math.min(1, t / 0.22)))]
    if (low - top > 2) b.stroke([{ x, y: top }, { x: x + 1, y: mix(top, low, 0.5) }, { x, y: low }], DUST[1], 1, 4, 0.5)
    range(12).forEach((n) => {
      const share = (t * 2.2 + luck(n + seed)) % 1
      b.rect(x + (luck(n * 3 + seed) - 0.5) * 9 * share, mix(top, low, share), 1 + (n % 2), 2 + (n % 3), n % 3 ? DUST[0] : DUST[2], 0.9)
    })
    if (t > 0.22) b.disc(x, ground, 4 + 5 * span(t, 0.22, 0.6), DUST[0], 0.8 * (1 - span(k, 0.85, 1)), 0.36)
  }, seed % 2 ? 'front' : 'back')
}
const teeth = (s: Kit) => {
  const count = Math.max(6, Math.round(s.width / 40))
  return range(count).map((i) => ({ i, x: ((i + 0.3 + luck(i + 2) * 0.5) / count) * s.width, y: 46 + luck(i + 5) * 14 }))
}

const ringOf = (s: Kit) => ({ x: s.teamMid.x, y: s.teamMid.feet - 6, wide: Math.min(s.width / 2 - 14, s.teamMid.w / 2 + 6), deep: 24 })
const henge = (s: Kit) => {
  const { x, y, wide, deep } = ringOf(s)
  return range(7).map((i) => {
    const angle = (i / 7) * TURN - Math.PI / 2
    const near = Math.sin(angle) > 0.4
    return { x: x + Math.cos(angle) * wide, y: y + Math.sin(angle) * deep + 4, near, layer: near ? 'front' as const : 'back' as const, kind: i % 2 }
  })
}

// Along the way of the slide, 0 at the caster, 1 past the last foe
function slope(s: Kit, share: number): Point {
  if (s.cast.wide) return { x: mix(s.ahead > 0 ? 0 : s.width, s.ahead > 0 ? s.width : 0, share), y: mix(s.me.feet, s.foeMid.feet, Math.max(0, Math.min(1, share))) + 4 }
  const end = s.ahead > 0 ? -40 : s.height + 40
  return { x: mix(s.me.x, s.foeMid.x, Math.min(1, Math.max(0, share))) + Math.sin(share * 9) * 34, y: mix(s.me.feet + s.ahead * 30, end, share) }
}

// Lands behind the team first
const heap = (s: Kit) => range(5).map((i) => ({ i, x: s.teamMid.x + (i - 2) * s.teamMid.w * 0.21 - s.ahead * 10, y: s.teamMid.feet - 32 - (i % 2) * 10 }))

const PULL = 1
// Too large for the picture wherever there is room for that
const hung = (s: Kit) => (s.width > 300 ? { size: 2, long: 170, x: s.width / 2, y: -156 } : { size: 1, long: 84, x: s.width / 2, y: 30 })
// Hangs from above and is as far down as it has been let
function bellAt(s: Kit, angle: number, down: number, frame: number) {
  const lean = angle * s.ahead * -1
  const { x, y, long, size } = hung(s)
  return { x: x + Math.sin(lean) * long, y: y + Math.cos(lean) * long - (1 - down) * 200, turn: -lean / TURN, frame: s.ahead > 0 ? 2 - frame : frame, size }
}
function chain(b: Parameters<Parameters<Kit['paint']>[2]>[0], s: Kit, angle: number, down: number) {
  const { x, y } = hung(s)
  const { x: bx, y: by } = bellAt(s, angle, down, 1)
  range(6).forEach((i) => b.hoop(mix(x, bx, i / 9), mix(y, by, i / 9), 4, i % 2 ? '#4a485c' : '#6b6a80', 2))
}
