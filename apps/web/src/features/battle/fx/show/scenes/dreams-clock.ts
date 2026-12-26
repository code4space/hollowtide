import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { dome, twinkle } from '../../parts'
import type { Brush } from '../brush'
import { ease, luck, mix, range, span, type Kit } from '../kit'
import { sky } from '../pieces'
import { scene, type UltimateScene } from '../scene'

const TURN = Math.PI * 2
const AUTUMN = ['#c2503f', '#ff9a4a', '#ecb545'] as const
const SPRING = ['#9be15d', '#eaffd0', '#5d8f3a'] as const

// Time itself: runs, stands still, runs back, and takes a breath
const STILL = 0.8
const TURNS = 1.2
const AGAIN = 1.72
const now = (t: number) => (t < STILL ? t - 0.2 * span(t, 0.5, STILL) ** 2 : t < TURNS ? 0.6 : t < AGAIN ? mix(0.6, -0.9, ease.both(span(t, TURNS, AGAIN))) : -0.9 + (t - AGAIN) * 0.6)
const RISE = 1.08

// Between both sides, where nobody hides it
function clockOf(s: Kit) {
  if (s.wide) return { x: s.width / 2, foot: Math.max(148, s.teamMid.feet - 8) }
  const [last = s.foeMid, before = s.foeMid] = [...s.foes].sort((a, b) => b.x - a.x)
  return { x: (last.x + before.x) / 2, foot: mix(s.foeMid.feet, s.teamMid.top, 0.5) + 56 }
}
// Where the dial and the door are, from the foot
const DIAL = 55
const DOOR = 92

function hand(b: Brush, at: Point, turn: number, long: number, thick: number) {
  const tip = (far: number, side = 0) => ({ x: at.x + Math.sin(turn * TURN + side) * far, y: at.y - Math.cos(turn * TURN + side) * far })
  b.stroke([tip(-4), tip(long)], '#3c2a35', thick, thick)
  b.poly([tip(long + 4), tip(long - 3, 0.3), tip(long - 3, -0.3)], '#3c2a35')
}

// A leaf that can also fall up
function blown(b: Brush, x: number, y: number, size: number, turn: number, color: string, alpha = 1) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const spot = (u: number, v: number) => ({ x: x + (u * cos - v * sin) * size, y: y + (u * sin + v * cos) * size })
  b.poly([spot(-1, 0), spot(-0.2, -0.6), spot(1, 0), spot(-0.2, 0.6)], color, alpha)
  b.stroke([spot(-1.5, 0), spot(0.5, 0)], '#7a4a34', 1, 1, alpha * 0.7)
}

export const ONCE_MORE: Record<string, UltimateScene> = {
  // Mind the leaf, it is not a cuckoo
  onceMoreFromTheTop: scene({
    rise: RISE * 1000, strike: 960, move: 'sing', dark: 0.42, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'team', zoom: 1.12 } },
    onRise: (s) => {
      const { x, foot } = clockOf(s)
      sky(s, 0, 0.4, '#33291a', 0.62)
      s.paint(0, 0.3, (b, k, t) => {
        const open = t < 1.62 ? 0 : t < 1.68 ? 1 : 2
        const nudge = Math.sin(span(t, 1.62, 1.8) * Math.PI) * 0.05
        b.glow(x, foot - DIAL, 70, '#ffd98a', 0.22 * k)
        b.thing('cuckooClock', { x, y: foot, foot: true, frame: open, tall: ease.back(k) + nudge, wide: 1.3 - 0.3 * k })
        if (k < 0.8) return
        const dial = { x: x + 1, y: foot - DIAL }
        hand(b, dial, 0.25 + now(t) * 2, 15, 2)
        hand(b, dial, 0.04 + now(t) / 6, 9, 3)
        b.disc(dial.x, dial.y, 2, '#e0a63c')
        if (!open) return
        // Out, a bow to the left, a bow to the right
        const out = ease.back(span(t, 1.68, 1.82))
        const bow = Math.abs(Math.sin(span(t, 1.9, 2.6) * Math.PI * 2))
        b.thing('springLeaf', { x: x + (t < 2.25 ? 1 : -1) * bow * 10, y: foot - DOOR + 8, foot: true, tall: out, frame: bow > 0.75 ? 2 : bow > 0.3 ? 1 : 0, flip: t >= 2.25 })
      }, 'back', true)

      // In front of everything, and in no hurry
      s.paint(0, 0.3, (b, k, t) => {
        const angle = Math.cos(now(t) * 5.2) * 0.62 * k
        const [pivot, long] = [{ x: s.width / 2, y: -70 }, s.height * 0.5 + 84]
        const bob = { x: pivot.x + Math.sin(angle) * long, y: pivot.y + Math.cos(angle) * long }
        b.stroke([pivot, bob], '#7a4a2c', 4, 4)
        b.stroke([pivot, bob], '#e0a63c', 2, 2)
        b.thing('pendulum', { ...bob, turn: -angle / TURN })
      }, 'floor', true)

      s.paint(0, 0.3, (b, k, t) => {
        const time = now(t)
        const back = span(t, TURNS, AGAIN)
        range(s.wide ? 34 : 20).forEach((i) => {
          const high = s.height + 40
          const y = ((((luck(i) + time * (0.55 + luck(i + 5) * 0.4)) % 1) + 1) % 1) * high - 20
          const wild = Math.sin(time * 6 + i * 1.7)
          const color = back > luck(i + 30) ? SPRING[i % 3]! : AUTUMN[i % 3]!
          blown(b, luck(i + 11) * s.width + wild * 12, y, 3 + luck(i + 3) * 3, wild + i, color, k)
        })
      }, 'back', true)
      // It stops. Listen
      s.paint(STILL, 0.26, (b, k) => b.hoop(s.width / 2, s.height * 0.5 + 14, 18 + k * 22, '#fff6cf', 2, 0.7 * (1 - k)), 'floor')
    },
    onStrike: (s) => {
      const { x, foot } = clockOf(s)
      const turning = TURNS - RISE
      const [done, chimes] = [AGAIN - RISE, 1.7 - RISE]
      s.paint(turning, done - turning, (b, k) => range(3).forEach((i) => {
        const radius = 34 + i * 9
        const start = 0.25 - k * 1.6 - i * 0.2
        b.stroke(range(12).map((step) => { const a = (start + step * 0.025) * TURN; return { x: x + Math.sin(a) * radius, y: foot - DIAL - Math.cos(a) * radius } }), i % 2 ? SPRING[1] : SPRING[0], 5, 1, Math.sin(k * Math.PI))
      }), 'back')
      s.team.forEach((mate, who) => {
        // Back into where it stood
        range(4).forEach((i) => s.echo(turning + who * 0.03 + i * 0.09, 0.26, (k) => ({ x: mate.x - s.ahead * mix(34 - i * 8, 0, Math.floor(k * 5) / 4), y: mate.feet, alpha: 0.6 * (1 - k * 0.6) }), { of: mate, frame: i > 1 ? F.windup : F.hurt, tint: i % 2 ? '#eaffd0' : '#9be15d', layer: 'back' }))
        // One fresh leaf each
        s.paint(done + 0.06 + who * 0.07, 0.62, (b, k, t) => {
          const land = { x: mate.x, y: mate.top + 5 }
          const sway = Math.sin(k * 9) * 14 * (1 - k)
          blown(b, land.x + sway, mix(land.y - 60, land.y, ease.both(k)), 7, sway * 0.06 - 0.3 + Math.sin(t * 3) * 0.05, SPRING[0])
        }, 'front', true)
      })
      s.cast.fallen?.forEach((mate) => {
        const up = (t: number) => ease.back(span(t, 0, done - turning))
        s.echo(turning, 1.7, (_, t) => ({ x: mate.x, y: mate.feet, foot: true, turn: -0.25 * s.ahead * (1 - up(t)), alpha: 0.75 * span(t, 0, 0.2) * (1 - span(t, 1.3, 1.7)) }), { of: mate, frame: F.idle[0] })
        s.burst(done, mate, dome('leaf', { count: 16 }), SPRING)
      })
      range(2).forEach((i) => s.paint(chimes + i * 0.18, 0.3, (b, k) => b.hoop(x, foot - DOOR, 12 + ease.out(k) * 54, '#fff0b8', 3, 1 - k), 'back'))
      s.paint(done, 0.4, (b, k) => {
        b.hoop(s.teamMid.x, s.teamMid.feet, 20 + ease.out(k) * s.teamMid.w * 0.8, SPRING[0], 1 + 5 * (1 - k), 1 - k, 0.24)
        b.hoop(s.teamMid.x, s.teamMid.feet, 10 + ease.out(k) * s.teamMid.w * 0.5, SPRING[1], 1 + 3 * (1 - k), 1 - k, 0.24)
      }, 'back')
      s.burst(done, s.team, [dome('leaf', { count: 20 }), twinkle('plus', { count: 8 })], SPRING)
      s.flash(done, SPRING[1], 0.34)
      s.shake(done)
    },
  }),
}
