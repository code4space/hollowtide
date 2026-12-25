import { F } from '../../../../../life/frames'
import { dome, drift, geyser, rainfall, rose, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shine, shock, sky } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { arch, blob, clearOf, darkness, inside } from './night-pieces'

const TURN = Math.PI * 2
const LAMPS = ['#ff8ab0', '#ffe27a', '#7fd8ff', '#c3a8ff', '#ffab6a'] as const
const RAINBOW = ['#ff5a5f', '#ff9a3a', '#ffe14a', '#5ccf6a', '#4ab8ff', '#5a6cf0', '#b05ae0'] as const
const DUSK = '#10163a'
const GOLDEN = ['#fff6cf', '#ffd84a', '#ff9f45'] as const

// Heads and hands along the lower edge
function audience(s: Kit, from: number, lasts: number, clap = 1) {
  s.paint(from, lasts, (b, _, t) => {
    const up = ease.out(span(t, 0, 0.3)) * (1 - ease.in(span(t, lasts - 0.22, lasts)))
    range(Math.ceil(s.width / 21) + 1).forEach((i) => {
      const [x, beat] = [i * 21 - 4 + luck(i) * 7, Math.abs(Math.sin(t * 9 * clap + i * 1.3))]
      const y = s.height + 13 - up * (17 + luck(i + 3) * 5) - beat * 2
      b.disc(x, y, 8, '#1a1030')
      b.rect(x - 9, y + 6, 18, 16, '#1a1030')
      if (i % 2) for (const way of [-1, 1]) b.stroke([{ x: x + way * 9, y: y + 10 }, { x: x + way * (10 - beat * 5), y: y - 11 - beat * 3 }], '#1a1030', 4, 5)
    })
  })
}

const lampAt = (s: Kit, i: number) => ({ x: s.width * (0.1 + i * 0.2), y: 24 })
const sweep = (s: Kit, i: number, t: number) => ({ x: lampAt(s, i).x + Math.sin(t * 4.6 + i * 1.5) * Math.min(92, s.width * 0.24), y: s.teamMid.feet })
function stageLights(s: Kit, from: number, lasts: number, t0: number, aim: (i: number, t: number) => { x: number; y: number }, stays = false) {
  range(5).forEach((i) => {
    const { x, y } = lampAt(s, i)
    const lit = (t: number) => t + t0 > 0.34 + i * 0.07
    const drop = (t: number) => mix(-50, 0, ease.back(span(t + t0, 0, 0.32)))
    s.paint(from, lasts, (b, _, t) => {
      if (!lit(t)) return
      const goal = aim(i, t)
      for (const [near, far, color, alpha] of [[5, 27, LAMPS[i]!, 0.26], [3, 14, '#ffffff', 0.12]] as const) b.poly([{ x: x - near, y: y + 12 }, { x: x + near, y: y + 12 }, { x: goal.x + far, y: goal.y }, { x: goal.x - far, y: goal.y }], color, alpha)
      b.disc(goal.x, goal.y, 27, LAMPS[i]!, 0.4, 0.26)
    }, 'floor', stays)
    s.paint(from, lasts, (b, _, t) => {
      const goal = aim(i, t)
      const swing = Math.sin((t + t0) * 9 + i) * 0.1 * (1 - span(t + t0, 0.2, 0.9))
      if (i === 0) b.rect(0, 4 + drop(t), s.width, 4, '#2b2c3c')
      b.thing('stageLight', { x, y: y + drop(t), frame: lit(t) ? 1 : 0, turn: swing - Math.atan2(goal.x - x, goal.y - y) / TURN })
    }, 'back', stays)
  })
}

interface Glass { of: Body; x: number; feet: number; heart: { x: number; y: number } }
// Beside every teammate, further back than the teammate
const mirrorsOf = (s: Kit): Glass[] => [...s.team].sort((a, b) => (a.x - b.x) * s.ahead).map((of) => {
  const wished = of.x + s.ahead * (s.cast.wide ? 37 : 26)
  const x = inside(s, wished, 26)
  // Pushed back from the edge, it looks over the head instead
  const feet = of.feet - (s.cast.wide ? 6 : 14) - Math.min(18, Math.abs(wished - x))
  return { of, x, feet, heart: { x, y: feet - 51 } }
})

const DIAL = 8
function needle(b: Brush, from: { x: number; y: number }, turn: number, long: number, color: string, alpha = 1) {
  const [dx, dy] = [Math.sin(turn * TURN), -Math.cos(turn * TURN)]
  const spot = (far: number) => ({ x: from.x + dx * far, y: from.y + dy * far })
  b.stroke([spot(-long * 0.3), spot(long)], color, 4, 1, alpha)
  b.disc(spot(-long * 0.3).x, spot(-long * 0.3).y, 3, color, alpha)
  if (alpha === 1) b.disc(spot(-long * 0.3).x, spot(-long * 0.3).y, 1, '#f6e7c6')
}
// Between the sides, where nobody hides its face
function hung(s: Kit) {
  const { teamMid, foeMid, ahead } = s
  if (!s.cast.wide) return { x: s.width / 2, y: mix(foeMid.feet, teamMid.top, 0.5) }
  return { x: clearOf(s, mix(teamMid.x + (ahead * teamMid.w) / 2, foeMid.x - (ahead * foeMid.w) / 2, 0.5), 20), y: Math.max(66, teamMid.top + 14) }
}
// Turns of the long hand, with a changed mind in between
const forward = (t: number) => Math.floor(span(t, 0.3, 0.72) * 5) / 12
const back = (t: number) => -ease.both(span(t, 0, 0.72)) * 5
function dial(s: Kit, b: Brush, y: number, long: number, blur: number) {
  const centre = { x: hung(s).x, y: y + DIAL }
  if (blur) range(4).forEach((i) => needle(b, centre, long + (i + 1) * 0.045, 33, '#c4324a', 0.34 - i * 0.07))
  needle(b, centre, long / 12 + 0.84, 21, '#3a2a5e')
  needle(b, centre, long, 33, '#c4324a')
  b.disc(centre.x, centre.y, 4, '#e0a63c')
}

export const LIGHT: Record<string, UltimateScene> = {
  // Lights, roses, and a house on its feet
  encoreEncore: scene({
    rise: 960, strike: 760, move: 'sing', crew: 'sway', dark: 0.6, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'team', zoom: 1.06 } },
    onRise: (s) => {
      sky(s, 0, 0.3, '#2a1238', 0.5)
      stageLights(s, 0, 1.0, 0, (i, t) => sweep(s, i, t))
      audience(s, 0.08, 1.4)
      s.burst(0.46, s.me, drift('note', { count: 9, size: 2 }), LAMPS)
    },
    onStrike: (s) => {
      const star = (i: number) => s.team[i % s.team.length]!
      stageLights(s, 0, 0.3, 1, (i, t) => between(sweep(s, i, 0.96), { x: star(i).x, y: star(i).feet }, ease.both(span(t, 0, 0.26))), true)
      s.team.forEach((one, who) => range(5).forEach((i) => {
        const seed = who * 5 + i
        const start = { x: s.width * luck(seed), y: s.height + 6 }
        const land = { x: one.x + (i - 2) * 13 + luck(seed + 9) * 6, y: one.feet - 1 + (i % 2) * 6 }
        const go = 0.04 + luck(seed + 4) * 0.26
        s.thing('rose', go, 0.42, (k) => ({ ...between(start, land, k, 74 + luck(seed + 2) * 40), turn: mix(-s.ahead * 1.4, s.ahead * 0.21, k) }))
        s.thing('rose', go + 0.42, 0.1, () => ({ ...land, turn: s.ahead * 0.21 }), 'back', true)
      }))
      s.thing('bouquet', 0.12, 0.4, (k) => ({ ...between({ x: s.width * 0.5, y: s.height + 10 }, { x: s.me.x, y: s.me.y }, k, 80), turn: s.ahead * (1 - k) * -0.8 }))
      s.burst(0.52, s.me, [rose('petal', 5, { count: 40, radius: 62, size: 2 }), twinkle('star', { count: 8 })], ['#ff6f91', '#e0335a', '#fff3e0'])
      s.burst(0.44, s.team, [drift('note', { count: 5, size: 2 }), rainfall('petal', { count: 12, size: 1 })], ['#ff8ab0', '#ffe27a', '#ffffff'])
      s.flash(0.5, '#ffd9e8', 0.28)
    },
  }),

  // Whoever strikes here sees itself first
  hallOfMirrors: scene({
    rise: 1000, strike: 760, move: 'stand', dark: 0.6, shots: { rise: { on: 'team', zoom: 1.1 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      sky(s, 0, 0.4, '#2a2358', 0.5)
      mirrorsOf(s).forEach(({ of, x, feet, heart }, i) => {
        const go = 0.1 + i * 0.13
        s.paint(go, 0.3, (b, k) => b.disc(x, feet, 26 * ease.out(k), '#c3a8ff', 0.4, 0.24), 'floor', true)
        s.thing('mirror', go, 0.46, (k) => ({ x, y: feet + 2, foot: true, frame: Math.floor(ease.out(k) * 4.99), tall: ease.back(span(k, 0, 0.7)) }), 'back', true)
        const size = Math.min(0.76, 42 / of.w, 56 / of.h)
        s.echo(go + 0.42, 0.2, (k) => ({ x, y: feet - 24, size, alpha: 0.9 * k }), { of, frame: F.idle[0], view: of.side === 0 ? 'front' : 'back', layer: 'back', stays: true })
        s.paint(go + 0.44, 0.24, (b, k) => glint(b, heart, 10 + k * 16, 1 - k))
      })
    },
    onStrike: (s) => {
      const glasses = mirrorsOf(s)
      const floor = s.teamMid.feet + 8
      const first = glasses[0]!.heart
      const path = [{ x: first.x - s.ahead * 90, y: -10 }, ...glasses.flatMap(({ heart }, i) => (i ? [{ x: (heart.x + glasses[i - 1]!.heart.x) / 2, y: floor }, heart] : [heart]))]
      const travel = 0.34
      const legs = path.length - 1
      const light = (b: Brush, points: readonly { x: number; y: number }[], alpha: number) => {
        for (const [off, color, thick] of [[-2, '#ff8ab0', 4], [2, '#7fd8ff', 4], [0, '#ffffff', 4]] as const) b.stroke(points.map(({ x, y }) => ({ x, y: y + off })), color, thick, thick, alpha)
      }
      s.paint(0.04, 0.7, (b, _, t) => {
        const gone = span(t, 0, travel) * legs
        const whole = Math.floor(gone)
        const points = [...path.slice(0, whole + 1), ...(whole < legs ? [between(path[whole]!, path[whole + 1]!, gone - whole)] : [])]
        light(b, points, 1 - span(t, 0.46, 0.7))
      })
      const last = path.at(-1)!
      s.foes.forEach((foe) => s.paint(0.04 + travel, 0.34, (b, k) => light(b, [between(last, foe, span(k, 0.5, 1)), between(last, foe, ease.out(span(k, 0, 0.3)))], 1 - span(k, 0.6, 1))))
      path.slice(1).forEach((spot, i) => s.paint(0.04 + ((i + 1) / legs) * travel, 0.26, (b, k) => { glint(b, spot, 14 + k * 18, 1 - k); b.hoop(spot.x, spot.y, 6 + k * 26, '#ffffff', 2, 1 - k) }))
      s.shake(0.46)
      s.flash(0.46, '#ffffff', 0.34)
      s.burst(0.46, s.foes, twinkle('star', { count: 12, size: 1 }), ['#ffffff', '#ff8ab0', '#7fd8ff'])
      s.burst(0.5, s.team, dome('crystal', { count: 14 }), ['#ffffff', '#c3a8ff', '#a9cdf2'])
    },
  }),

  // One punch, one colour. The seventh finishes the picture
  sevenColours: scene({
    rise: 780, strike: 220, move: 'charge', dark: 0.7, shot: 60, shots: { rise: { on: 'caster', zoom: 1.06 }, strike: { on: 'target', zoom: 1.12 } },
    onRise: (s) => {
      const hub = { x: s.me.x, y: s.me.y + 14 }
      RAINBOW.forEach((color, i) => s.paint(0.05 + i * 0.06, 0.8 - i * 0.06, (b, _, t) => {
        const angle = Math.PI * (1.08 + (i / 6) * 0.84)
        const reach = 74 * ease.back(span(t, 0, 0.18)) * (1 - ease.in(span(t, 0.66 - i * 0.06, 0.78 - i * 0.06)))
        if (reach < 3) return
        const tip = { x: hub.x + Math.cos(angle) * reach, y: hub.y + Math.sin(angle) * reach }
        b.ray(hub, tip, 2, reach * 0.19, color, 0.95)
        b.disc(tip.x, tip.y, reach * 0.17, color)
        b.disc(tip.x, tip.y, reach * 0.08, '#ffffff', 0.8)
      }, 'back'))
      s.paint(0.62, 0.2, (b, k) => b.hoop(s.me.x, s.me.y, 60 * (1 - ease.in(k)), '#ffffff', 3, k))
      s.shake(0.74)
    },
    onShot: (s, at, count) => {
      const color = RAINBOW[(count - 1) % 7]!
      const [y, back] = [at.y + (luck(count) - 0.5) * 34, at.x - s.ahead * 62]
      s.paint(0, 0.12, (b, k) => {
        const x = mix(back, at.x - s.ahead * 8, ease.in(span(k, 0, 0.5)))
        b.ray({ x: back, y }, { x, y }, 1, 9, color, 1 - k * 0.6)
        b.disc(x, y, 11, '#ffffff')
        b.disc(x, y, 9, color)
      })
    },
    onHit: (s, at, count) => {
      const band = (count - 1) % 7
      const color = RAINBOW[band]!
      const foot = { x: inside(s, at.x, 100), y: at.feet + 4 }
      const last = count >= 7
      const [from, to] = s.ahead > 0 ? [0, 1] : [1, 0]
      s.paint(0, 0.2, (b, k) => arch(b, foot, 100 - band * 8, 8, color, { from: Math.min(from, mix(from, to, ease.out(k))), to: Math.max(from, mix(from, to, ease.out(k))) }), 'back', true)
      s.burst(0, at, rose('star', 3 + count, { count: 10 + count * 2, radius: 46 + count * 5 }), [color, '#ffffff'])
      s.shake(0, last ? 'big' : 'small')
      if (!last) return
      s.paint(0.2, 0.5, (b, k) => RAINBOW.forEach((one, i) => arch(b, foot, 100 - i * 8, 8, Math.floor(k * 9) % 2 ? one : '#ffffff', { alpha: 0.9 * (1 - k) })), 'back')
      shine(s, 0.1, 0.6, foot, { rays: 14, reach: 520, color: '#fff6cf', alpha: 0.34, layer: 'floor' })
      shock(s, 0.04, at, { reach: 150, rings: 3, color: '#ffffff' })
      s.flash(0.06, '#ffffff', 0.4)
      s.burst(0.1, at, RAINBOW.map((_, i) => twinkle('star', { count: 4, size: 2, color: i, radius: 80 })), RAINBOW)
    },
  }),

  // Night, and then not any more
  secondSunrise: scene({
    rise: 1100, strike: 760, move: 'float', dark: 0.36, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      const { x, low, high } = dawn(s)
      const at = (t: number) => ({ x, y: mix(low + 66, high, ease.out(span(t, 0.16, 1.1))) })
      const above = (b: Brush, draw: () => void) => { b.ctx.save(); b.ctx.beginPath(); b.ctx.rect(0, 0, s.width, low); b.ctx.clip(); draw(); b.ctx.restore() }
      s.paint(0.1, 1, (b, k, t) => above(b, () => {
        for (const [reach, color, alpha] of [[190, '#c2477a', 0.3], [142, '#ff7a5a', 0.34], [100, '#ffb35a', 0.4]] as const) b.disc(x, at(t).y, reach * ease.out(k), color, alpha * span(k, 0, 0.4))
      }), 'floor', true)
      s.paint(0.1, 1, (b, _, t) => above(b, () => b.thing('sun', { ...at(t), frame: Math.floor(t * 5) % 3 })), 'floor', true)
      s.paint(0.14, 0.9, (b, k) => { for (const reach of [210, 150, 96]) b.disc(x, low, reach * ease.out(k), '#ffb35a', 0.16, 0.17) }, 'floor', true)
      s.paint(0, 1.16, (b, _, t) => darkness(b, 0.62 * span(t, 0, 0.18), t > 0.2 ? [{ ...at(t), radius: 108 * span(t, 0.2, 1.1) }] : [], DUSK))
    },
    onStrike: (s) => {
      const { x, high } = dawn(s)
      const start = s.ahead > 0 ? 0 : s.width
      const edge = (k: number) => start + s.ahead * mix(-70, s.width + 90, ease.both(k))
      const [slant, end] = [s.ahead * 34, s.ahead > 0 ? s.width : 0]
      // The day pushes the night off the stage
      s.paint(0, 0.56, (b, k) => {
        const front = edge(k)
        if ((end - front) * s.ahead > -60) b.poly([{ x: front + slant, y: 0 }, { x: end + slant * 4, y: 0 }, { x: end + slant * 4, y: s.height }, { x: front - slant, y: s.height }], DUSK, 0.6)
        for (const [wide, alpha] of [[44, 0.2], [24, 0.3], [8, 0.8]] as const) b.poly([{ x: front + slant - s.ahead * wide, y: 0 }, { x: front + slant, y: 0 }, { x: front - slant, y: s.height }, { x: front - slant - s.ahead * wide, y: s.height }], '#fff0b0', alpha)
        range(6).forEach((i) => blob(b, { x: front + s.ahead * (22 + luck(i) * 34), y: 14 + i * 23 }, (13 + luck(i + 5) * 9) * (1 - k * 0.5), i % 2 ? '#5d6796' : '#434c7c', { seed: i, lumps: 7, squash: 0.62 }))
      })
      range(7).forEach((i) => s.paint(0.02 + i * 0.03, 0.62, (b, k) => {
        const angle = -Math.PI / 2 + s.ahead * mix(-1.5, 1.75, ease.both(k)) - s.ahead * i * 0.17
        b.ray({ x, y: high }, { x: x + Math.cos(angle) * 460, y: high + Math.sin(angle) * 460 }, 10, 34, i % 2 ? '#ffd84a' : '#fff6cf', 0.36 * Math.sin(k * Math.PI))
      }, 'back'))
      s.flash(0.3, '#fff0b0', 0.3)
      s.burst(0.2, s.team, geyser('feather', { count: 20, size: 1 }), GOLDEN)
      s.burst(0.42, s.team, twinkle('star', { count: 10 }), GOLDEN)
    },
  }),

  // It pulls one thread, and the whole day comes undone
  unpickTheDay: scene({
    rise: 1000, strike: 860, move: 'stand', dark: 0.6, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.05 } },
    onRise: (s) => {
      const { x, y } = hung(s)
      const drop = (t: number) => mix(-70, y, ease.back(span(t, 0.02, 0.36)))
      sky(s, 0, 0.4, '#3a2a5e', 0.6)
      s.paint(0, 1, (b, _, t) => {
        const now = drop(t)
        b.rect(x - 1, 0, 2, Math.max(0, now - 52), '#ffd84a')
        b.thing('clock', { x, y: now })
        const shiver = t > 0.72 ? Math.sin(t * 90) * 0.012 : 0
        dial(s, b, now, forward(t) + shiver, 0)
      }, 'back', false)
      range(5).forEach((i) => s.paint(0.34 + i * 0.084, 0.1, (b, k) => b.hoop(x, y + DIAL, 42 + k * 10, '#fff6cf', 2, 1 - k), 'back'))
      s.shake(0.36)
    },
    onStrike: (s) => {
      const { x, y } = hung(s)
      const hub = { x, y: y + DIAL }
      s.paint(0, 0.86, (b, _, t) => {
        b.rect(x - 1, 0, 2, Math.max(0, y - 52), '#ffd84a')
        b.thing('clock', { x, y })
        dial(s, b, y, 5 / 12 + back(t), span(t, 0.08, 0.2) * (1 - span(t, 0.56, 0.7)))
      }, 'back', true)
      s.paint(0, 0.7, (b, k, t) => range(4).forEach((i) => {
        const turn = -t * 1.6 + i / 4
        b.stroke(range(7).map((step) => ({ x: hub.x + Math.cos((turn - step * 0.03) * TURN) * (58 + i * 5), y: hub.y + Math.sin((turn - step * 0.03) * TURN) * (58 + i * 5) })), '#c3a8ff', 3, 1, Math.sin(k * Math.PI))
      }), 'back')
      s.team.forEach((one, who) => {
        // Every wound has a thread, and all of them lead to the clock
        range(4).forEach((i) => s.paint(0.04 + who * 0.05 + i * 0.04, 0.6, (b, k, t) => {
          const wound = { x: one.x + (luck(who * 4 + i) - 0.5) * one.w * 0.7, y: one.top + one.h * (0.25 + luck(who + i * 3) * 0.55) }
          const [head, tail] = [ease.out(span(k, 0, 0.34)), ease.in(span(k, 0.5, 1))]
          if (head - tail < 0.02) return
          const points = range(12).map((step) => {
            const share = mix(tail, head, step / 11)
            const spot = between(wound, hub, share, 18 + i * 7)
            return { x: spot.x, y: spot.y + Math.sin(share * 12 - t * 20) * 4 * (1 - share) }
          })
          b.stroke(points, '#4a1c3e', 4, 3)
          b.stroke(points, i % 2 ? '#ff5a78' : '#ffd84a', 2, 2)
          if (tail === 0) b.disc(wound.x, wound.y, 3, '#ff5a78')
        }))
        // It walks back into where it stood
        range(3).forEach((i) => s.echo(0.1 + i * 0.12, 0.3, (k) => ({ x: one.x - s.ahead * mix(26 - i * 6, 0, Math.floor(k * 5) / 4), y: one.feet, alpha: 0.5 * (1 - k * 0.6) }), { of: one, frame: i ? F.windup : F.hurt, tint: '#c3a8ff', layer: 'back' }))
      })
      s.paint(0.7, 0.36, (b, k) => { b.hoop(hub.x, hub.y, 44 + ease.out(k) * 120, '#fff6cf', 1 + 5 * (1 - k), 1 - k); b.hoop(hub.x, hub.y, 40 + ease.out(k) * 70, '#ffd84a', 1 + 3 * (1 - k), 1 - k) }, 'back')
      s.burst(0.7, s.team, [dome('dot', { count: 26, size: 2 }), twinkle('star', { count: 10 })], ['#ffd84a', '#fff6cf', '#c3a8ff'])
      s.flash(0.7, '#fff6cf', 0.34)
      s.shake(0.7)
    },
  }),
}

// Low is where the sun comes out of the ground
const dawn = (s: Kit) => ({ x: s.teamMid.x, low: s.teamMid.feet - 12, high: Math.max(60, s.teamMid.top + 2) })

function glint(b: Brush, { x, y }: { x: number; y: number }, reach: number, alpha: number) {
  b.rect(x - reach, y - 1, reach * 2, 2, '#ffffff', alpha)
  b.rect(x - 1, y - reach, 2, reach * 2, '#ffffff', alpha)
  b.rect(x - 4, y - 4, 8, 8, '#ffffff', alpha)
}
