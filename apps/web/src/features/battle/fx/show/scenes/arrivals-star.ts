import type { Point } from '../../elements'
import { twinkle } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, sky, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { besides, wobble } from './arrival-pieces'

// Throw It Again: the oldest game there is, played by a constellation
const STAR = ['#ffd24a', '#fffbe0', '#c98a2a'] as const
const CHART = ['#8fb4ff', '#e6f0ff', '#1a2150'] as const
const [WOOF, THROWN] = [0.3, 0.43]
const FALLS = 0.11
// From the first step to each time it is let go
const DROPS = [0.26, 0.56, 0.86].map((at) => at - FALLS)
const [CROWNS, SITS] = [1.02, 1.12]
const LANES = [-0.62, 0.62, 0]
const TURN = Math.PI * 2

const [SIT, TUCK, GOES, BOUND] = [0, 1, 2, 3]
// Where its mouth is in each of them
const MOUTH = [[41, -17], [48, -3], [50, -6], [54, -8]] as const
const sizeOf = (s: Kit) => (s.wide ? 1 : 0.84)
const mouthAt = ({ x, y }: Point, size: number, way: number, frame: number) => ({ x: x + way * MOUTH[frame]![0] * size, y: y + MOUTH[frame]![1] * size })
function dog(b: Brush, at: Point, size: number, way: number, frame: number, t: number, { alpha = 1, held = true, turn = 0, tall = 1 }: { alpha?: number; held?: boolean; turn?: number; tall?: number } = {}) {
  b.glow(at.x, at.y, 44 * size, '#5f86ff', 0.16 * alpha)
  b.thing('starDog', { ...at, size, frame, flip: way < 0, alpha, turn, tall })
  if (held) b.thing('chewedStar', { ...mouthAt(at, size, way, frame), size: 0.8 * size, frame: Math.floor(t * 9) % 4, alpha })
}
// An astrolabe, as large as the sky
function chart(b: Brush, s: Kit, k: number, t: number) {
  const [x, y] = [s.width / 2, s.height * (s.wide ? 0.47 : 0.4)]
  const [wide, tall] = [s.width * 0.47, s.wide ? s.height * 0.43 : s.width * 0.5]
  const point = (angle: number, share: number, more = 0, off = 0) => ({ x: x + off + Math.cos(angle) * (wide * share + more), y: y + Math.sin(angle) * (tall * share + more) })
  const ring = (share: number, thick: number, colors: readonly [string, string], off = 0) => {
    const path = range(Math.max(2, Math.ceil(60 * ease.out(k))) + 1).map((i) => point((i / 60) * TURN - TURN / 4, share, 0, off))
    b.stroke(path, colors[0], thick + 2)
    b.stroke(path, colors[1], thick)
  }
  ring(1, 5, ['#3a2a18', '#a87c34'])
  ring(0.9, 1, ['#3a2a18', '#d8a84a'])
  // The marks go round, slowly
  range(48).forEach((i) => {
    if (i / 48 > k) return
    const angle = (i / 48) * TURN + t * 0.16
    b.stroke([point(angle, 0.9), point(angle, 0.9, i % 4 ? 4 : 8)], i % 4 ? '#a87c34' : '#ffe6a0', i % 4 ? 1 : 2)
  })
  ring(0.46, 2, ['#3a2a18', '#a87c34'], Math.sin(t * 0.8) * wide * 0.16)
  const arm = t * 0.9 + (1 - ease.out(k)) * 3
  b.stroke([point(arm, 0.86 * k), point(arm + TURN / 2, 0.86 * k)], '#3a2a18', 5)
  b.stroke([point(arm, 0.86 * k), point(arm + TURN / 2, 0.86 * k)], '#c9983e', 3)
}
// Never behind the one who called it
const seat = (s: Kit): Point => (s.wide ? { x: s.width / 2 + s.ahead * (besides(s) ? 34 : -16), y: s.height * 0.4 } : { x: s.width / 2, y: mix(s.foeMid.feet, s.teamMid.top, 0.5) })
// Over the head, or on the shoulder below a plate
const crownOf = (s: Kit, mate: Kit['team'][number]): Point => (s.ahead > 0 ? { x: mate.x, y: Math.max(16, mate.top - 8) } : { x: mate.x + mate.w * 0.36, y: mate.top + 20 })
// Where it is while it jumps for the third, the second, the first time
function leapAt(s: Kit, n: number, t: number) {
  const at = DROPS[n]!
  const k = span(t, at - 0.17, at + 0.15)
  const way = (n % 2 ? -1 : 1) * s.ahead
  const x = s.foeMid.x + LANES[n]! * s.ahead * s.foeMid.w * 0.42
  // Over their heads, and still on the stage
  const high = Math.max(38, s.foeMid.top + (s.wide ? 2 : 4))
  const spot = { x: x + way * (k - 0.53) * s.foeMid.w * 0.95, y: high + 26 - Math.sin(k * Math.PI) * 26 }
  return { k, way, spot, frame: k < 0.2 || k > 0.86 ? TUCK : k < 0.34 || k > 0.72 ? GOES : BOUND, turn: way * (k - 0.5) * 0.09 }
}

const throwItAgain = scene({
  rise: 750, strike: 150, shot: FALLS * 1000, move: 'stand', dark: 0.66, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    sky(s, 0, 0.3, CHART[2], 0.72)
    starfield(s, 0, { count: 56, color: CHART[1] })
    s.paint(0, 0.7, (b, k, t) => chart(b, s, k, t), 'floor', true)
    s.paint(0.06, 0.24, (b, k, t0) => {
      const t = t0 + 0.06
      const jumps = Math.abs(Math.sin(span(t, WOOF, WOOF + 0.14) * Math.PI)) * 16
      const eager = span(t, THROWN + 0.02, 0.75)
      const { x, y } = seat(s)
      dog(b, { x: x + s.ahead * eager * 14, y: y - jumps }, sizeOf(s), s.ahead, eager > 0 ? TUCK : SIT, t, { alpha: k, held: t < THROWN, tall: 1 + Math.sin(t * 30) * 0.02 })
    }, 'back', 'phase')
    // There it goes
    s.paint(THROWN, 0.3, (b, k, t) => {
      const from = mouthAt(seat(s), sizeOf(s), s.ahead, SIT)
      const to = { x: s.foeMid.x + s.ahead * s.foeMid.w * 0.4, y: 26 }
      range(6).forEach((i) => { const at = between(from, to, Math.max(0, ease.out(k) - i * 0.05), 26); b.rect(at.x - 2, at.y - 2, 4 - (i >> 1), 4 - (i >> 1), STAR[1], 0.9 - i * 0.14) })
      b.thing('chewedStar', { ...between(from, to, ease.out(k), 26), frame: Math.floor(t * 20) % 4 })
    })
  },
  onStrike: (s) => {
    s.paint(0, 1.02, (b, _, t) => {
      const n = DROPS.findIndex((at) => t < at + 0.15)
      if (n < 0) return
      const { way, spot, frame, turn } = leapAt(s, n, t)
      range(3).forEach((i) => { const past = leapAt(s, n, t - 0.035 * (i + 1)); if (past.k > 0) b.stroke([past.spot, { x: past.spot.x - way * 60, y: past.spot.y + 6 }], CHART[0], 3, 1, 0.5 - i * 0.14) })
      dog(b, spot, sizeOf(s), way, frame, t, { held: t < DROPS[n]!, turn })
    })
    s.paint(SITS - 0.1, 0.1, (b, k, t) => dog(b, { x: seat(s).x, y: seat(s).y + (1 - ease.out(k)) * -20 }, sizeOf(s), s.ahead, SIT, t, { held: false, alpha: k, tall: 1 + Math.sin(t * 30) * 0.02 }), 'back', true)
    // One for each of them, and that one hits
    s.team.forEach((mate, i) => {
      const at = CROWNS + i * 0.08
      const crown = crownOf(s, mate)
      s.paint(at, 0.14, (b, k, t) => {
        const spot = { ...crown, y: crown.y - (1 - ease.out(k)) * 60 }
        b.glow(spot.x, spot.y, 18, STAR[0], 0.24)
        b.thing('chewedStar', { ...spot, size: 0.62, frame: Math.floor(t * 7) % 4 })
      }, 'front', true)
      s.burst(at + 0.12, crown, twinkle('star', { count: 5, radius: 18, size: 1 }), STAR)
    })
  },
  onShot: (s, foe, count) => {
    const { spot, way, frame } = leapAt(s, Math.min(2, count - 1), DROPS[Math.min(2, count - 1)]!)
    const from = mouthAt(spot, sizeOf(s), way, frame)
    s.paint(0, FALLS, (b, k, t) => {
      const to = { x: foe.x, y: foe.feet - 14 }
      range(5).forEach((i) => { const at = between(from, to, Math.max(0, ease.in(k) - i * 0.06)); b.rect(at.x - 5 + i, at.y - 5 + i, 10 - i * 2, 10 - i * 2, STAR[i % 2]!, 0.7 - i * 0.12) })
      b.thing('chewedStar', { ...between(from, to, ease.in(k)), frame: Math.floor(t * 30) % 4 })
    })
  },
  onHit: (s, foe, count) => {
    const lean = luck(count) - 0.5
    const spot = { x: foe.x + lean * foe.w * 0.7, y: foe.feet + 3 }
    // Stays where it fell, one point deep
    s.paint(0, 1, (b, _, t) => {
      b.disc(spot.x, spot.y, 15, '#1b1433', 0.6, 0.3)
      b.glow(spot.x, spot.y - 12, 24, STAR[0], 0.2)
      b.thing('chewedStar', { x: spot.x + wobble(t, [0], 40, 9) * 2, y: spot.y - 13, frame: count % 4, turn: lean * 0.12 })
      b.stroke([{ x: spot.x - 11, y: spot.y + 1 }, { x: spot.x, y: spot.y + 3 }, { x: spot.x + 11, y: spot.y + 1 }], '#5c4a6c', 3)
    }, 'front', true)
    range(8).forEach((i) => s.paint(0, 0.4, (b, k) => { const angle = (i / 8) * Math.PI * 2 + 0.2; const far = 14 + ease.out(k) * 44; b.stroke([{ x: spot.x + Math.cos(angle) * far, y: spot.y - 14 + Math.sin(angle) * far * 0.8 }, { x: spot.x + Math.cos(angle) * (far + 12 * (1 - k)), y: spot.y - 14 + Math.sin(angle) * (far + 12 * (1 - k)) * 0.8 }], STAR[i % 2]!, 3, 1, 1 - k * 0.6) }))
    shock(s, 0, foe, { reach: 66, color: STAR[0], rings: 2 })
    s.shake(0)
  },
})

export const THROW_IT_AGAIN: Record<string, UltimateScene> = { throwItAgain }
