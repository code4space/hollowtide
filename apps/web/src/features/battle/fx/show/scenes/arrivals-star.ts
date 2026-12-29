import type { Point } from '../../elements'
import { twinkle } from '../../parts'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, sky, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { wobble } from './arrival-pieces'

// Throw It Again: the oldest game there is, played by a constellation
const STAR = ['#ffd24a', '#fffbe0', '#c98a2a'] as const
const CHART = ['#8fb4ff', '#e6f0ff', '#1a2150'] as const
const [WOOF, THROWN] = [0.3, 0.43]
const FALLS = 0.11
// From the first step to each time it is let go
const DROPS = [0.26, 0.56, 0.86].map((at) => at - FALLS)
const [CROWNS, SITS] = [1.02, 1.12]
const LANES = [-0.62, 0.62, 0]

type Pose = Readonly<Record<string, readonly [number, number]>>
// Forward and up, one is as long as its back
const BOUND: Pose = {
  nose: [1.28, 0.62], brow: [1, 0.86], ear: [0.78, 0.7], neck: [0.72, 0.52], chest: [0.62, 0.12], back: [0.05, 0.42], hip: [-0.62, 0.36], belly: [-0.2, 0.06],
  tail: [-0.96, 0.62], tip: [-1.24, 0.98], elbow: [0.98, -0.02], paw: [1.42, 0.1], elbow2: [0.86, -0.18], paw2: [1.24, -0.26], knee: [-0.86, -0.02], heel: [-1.3, -0.16], knee2: [-0.7, -0.14], heel2: [-1.04, -0.42],
}
const TUCK: Pose = {
  nose: [1.12, 0.52], brow: [0.86, 0.8], ear: [0.64, 0.6], neck: [0.6, 0.5], chest: [0.5, 0.06], back: [0.02, 0.6], hip: [-0.5, 0.34], belly: [-0.08, 0.1],
  tail: [-0.84, 0.44], tip: [-1.16, 0.5], elbow: [0.44, -0.3], paw: [0.12, -0.56], elbow2: [0.6, -0.34], paw2: [0.34, -0.66], knee: [-0.24, -0.16], heel: [0.1, -0.44], knee2: [-0.38, -0.24], heel2: [-0.08, -0.58],
}
const SIT: Pose = {
  nose: [0.94, 0.98], brow: [0.62, 1.22], ear: [0.36, 1.04], neck: [0.36, 0.78], chest: [0.44, 0.3], back: [-0.06, 0.4], hip: [-0.5, -0.12], belly: [0.04, -0.08],
  tail: [-0.86, -0.4], tip: [-1.16, -0.1], elbow: [0.44, -0.2], paw: [0.54, -0.62], elbow2: [0.3, -0.22], paw2: [0.34, -0.62], knee: [-0.02, -0.34], heel: [0.1, -0.62], knee2: [-0.2, -0.4], heel2: [-0.3, -0.62],
}
const LINES = [
  ['nose', 'brow', 'ear', 'neck', 'nose'], ['neck', 'back', 'hip', 'belly', 'chest', 'neck'], ['hip', 'tail', 'tip'],
  ['chest', 'elbow', 'paw'], ['chest', 'elbow2', 'paw2'], ['hip', 'knee', 'heel'], ['hip', 'knee2', 'heel2'],
] as const
const SKIN = ['nose', 'brow', 'ear', 'back', 'hip', 'knee', 'belly', 'chest', 'elbow', 'neck'] as const
const blendPose = (a: Pose, z: Pose, k: number): Pose => Object.fromEntries(Object.entries(a).map(([name, [x, y]]) => [name, [mix(x, z[name]![0], k), mix(y, z[name]![1], k)]]))

function dog(b: Brush, at: Point, long: number, way: number, pose: Pose, t: number, { wag = 0, alpha = 1, held = true, tilt = 0 }: { wag?: number; alpha?: number; held?: boolean; tilt?: number } = {}) {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
  const spot = (name: string): Point => {
    const [x, y] = pose[name]!
    const [u, v] = [x, y + (name === 'tip' ? wag * 0.3 : name === 'tail' ? wag * 0.1 : 0)]
    return { x: at.x + way * (u * cos - v * sin) * long, y: at.y - (u * sin + v * cos) * long }
  }
  b.poly(SKIN.map(spot), '#2a3a86', 0.62 * alpha)
  for (const names of LINES) {
    b.stroke(names.map(spot), '#2f4aa8', 4, 4, 0.7 * alpha)
    b.stroke(names.map(spot), CHART[0], 1, 1, alpha)
  }
  Object.keys(pose).forEach((name, i) => {
    const { x, y } = spot(name)
    const big = (name === 'nose' || name === 'hip' || name === 'tip' || name === 'neck' ? 4 : 2) + (Math.sin(t * 9 + i * 2) > 0.5 ? 1 : 0)
    b.rect(x - big, y, big * 2 + 1, 1, CHART[1], alpha)
    b.rect(x, y - big, 1, big * 2 + 1, CHART[1], alpha)
    b.rect(x - 1, y - 1, 3, 3, '#ffffff', alpha)
  })
  const [brow, ear] = [spot('brow'), spot('ear')]
  b.poly([brow, ear, { x: ear.x - way * long * 0.12, y: ear.y + long * 0.34 }, { x: ear.x + way * long * 0.1, y: ear.y + long * 0.2 }], '#4a62c8', 0.9 * alpha)
  const nose = spot('nose')
  if (held) b.thing('chewedStar', { x: nose.x + way * 5, y: nose.y + 6, size: long / 56, frame: Math.floor(t * 9) % 4, alpha })
  return nose
}
// The rings of a chart, as large as the sky
function chart(b: Brush, s: Kit, k: number, t: number) {
  const [x, y] = [s.width / 2, s.height * 0.4]
  const far = Math.max(s.width, s.height) * 0.52
  for (const [share, squash, turn] of [[1, 0.5, 0.02], [0.78, 0.36, -0.05], [0.5, 0.62, 0.1]] as const) {
    const point = (angle: number, more = 0) => {
      const [u, v] = [Math.cos(angle) * (far * share + more), Math.sin(angle) * (far * share + more) * squash]
      return { x: x + u * Math.cos(turn * 6) - v * Math.sin(turn * 6), y: y + u * Math.sin(turn * 6) + v * Math.cos(turn * 6) }
    }
    const count = Math.max(2, Math.ceil(48 * ease.out(k)))
    const ring = range(count + 1).map((i) => point((i / 48) * Math.PI * 2 + turn * 20))
    b.stroke(ring, '#5a3f1e', 3, 3, 0.9)
    b.stroke(ring, '#d8a84a', 1)
    range(24).forEach((i) => { const angle = (i / 24) * Math.PI * 2 + t * turn * 4; if (i / 24 < k) b.stroke([point(angle, -3), point(angle, i % 6 ? 3 : 8)], i % 6 ? '#a87c34' : '#ffe6a0', i % 6 ? 1 : 2) })
  }
}
const longOf = (s: Kit) => (s.wide ? 50 : 40)
const seat = (s: Kit): Point => (s.wide ? { x: s.width / 2 - s.ahead * 14, y: s.height * 0.42 } : { x: s.width / 2, y: mix(s.foeMid.feet, s.teamMid.top, 0.46) })
// Where it is while it jumps for the third, the second, the first time
function leapAt(s: Kit, n: number, t: number) {
  const at = DROPS[n]!
  const k = span(t, at - 0.17, at + 0.15)
  const way = (n % 2 ? -1 : 1) * s.ahead
  const x = s.foeMid.x + LANES[n]! * s.ahead * s.foeMid.w * 0.42
  const high = Math.max(28, s.foeMid.top - (s.wide ? 6 : 2))
  return { k, way, spot: { x: x + way * (k - 0.53) * s.foeMid.w * 0.95, y: high + 34 - Math.sin(k * Math.PI) * 34 }, tilt: (0.5 - k) * 0.7 }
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
      const pose = eager > 0 ? blendPose(SIT, TUCK, ease.out(eager)) : SIT
      dog(b, { x: x + s.ahead * eager * 14, y: y - jumps - Math.sin(t * 28) * 1.5 }, longOf(s), s.ahead, pose, t, { alpha: k, wag: Math.sin(t * 34), held: t < THROWN })
    }, 'back', 'phase')
    // There it goes
    s.paint(THROWN, 0.3, (b, k, t) => {
      const from = { x: seat(s).x + s.ahead * longOf(s), y: seat(s).y - longOf(s) }
      const to = { x: s.foeMid.x + s.ahead * s.foeMid.w * 0.4, y: 26 }
      range(6).forEach((i) => { const at = between(from, to, Math.max(0, ease.out(k) - i * 0.05), 26); b.rect(at.x - 2, at.y - 2, 4 - (i >> 1), 4 - (i >> 1), STAR[1], 0.9 - i * 0.14) })
      b.thing('chewedStar', { ...between(from, to, ease.out(k), 26), frame: Math.floor(t * 20) % 4 })
    })
  },
  onStrike: (s) => {
    s.paint(0, 1.02, (b, _, t) => {
      const n = DROPS.findIndex((at) => t < at + 0.15)
      if (n < 0) return
      const { k, way, spot, tilt } = leapAt(s, n, t)
      const stretch = Math.sin(k * Math.PI)
      range(3).forEach((i) => { const past = leapAt(s, n, t - 0.035 * (i + 1)); if (past.k > 0) b.stroke([past.spot, { x: past.spot.x - way * 22, y: past.spot.y + 3 }], CHART[0], 2, 1, 0.5 - i * 0.14) })
      dog(b, spot, longOf(s), way, blendPose(TUCK, BOUND, stretch), t, { wag: Math.sin(t * 40) * 0.5, held: t < DROPS[n]!, tilt: tilt * -1 })
    }, 'front')
    s.paint(SITS - 0.1, 0.1, (b, k, t) => dog(b, { x: seat(s).x, y: seat(s).y + (1 - ease.out(k)) * -20 }, longOf(s), s.ahead, SIT, t, { wag: Math.sin(t * 34), held: false, alpha: k }), 'back', true)
    // One for each of them, and that one hits
    s.team.forEach((mate, i) => {
      const at = CROWNS + i * 0.08
      s.paint(at, 0.14, (b, k, t) => {
        const spot = { x: mate.x, y: Math.max(16, mate.top - 8) - (1 - ease.out(k)) * 60 }
        b.glow(spot.x, spot.y, 18, STAR[0], 0.24)
        b.thing('chewedStar', { ...spot, size: 0.62, frame: Math.floor(t * 7) % 4 })
      }, 'front', true)
      s.burst(at + 0.12, { x: mate.x, y: mate.top }, twinkle('star', { count: 5, radius: 18, size: 1 }), STAR)
    })
  },
  onShot: (s, foe, count) => {
    const { spot, way } = leapAt(s, Math.min(2, count - 1), DROPS[Math.min(2, count - 1)]!)
    const from = { x: spot.x + way * longOf(s) * 1.3, y: spot.y - longOf(s) * 0.5 }
    s.paint(0, FALLS, (b, k, t) => {
      const to = { x: foe.x, y: foe.feet - 14 }
      range(5).forEach((i) => { const at = between(from, to, Math.max(0, ease.in(k) - i * 0.06)); b.rect(at.x - 5 + i, at.y - 5 + i, 10 - i * 2, 10 - i * 2, STAR[i % 2], 0.7 - i * 0.12) })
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
    range(8).forEach((i) => s.paint(0, 0.4, (b, k) => { const angle = (i / 8) * Math.PI * 2 + 0.2; const far = 14 + ease.out(k) * 44; b.stroke([{ x: spot.x + Math.cos(angle) * far, y: spot.y - 14 + Math.sin(angle) * far * 0.8 }, { x: spot.x + Math.cos(angle) * (far + 12 * (1 - k)), y: spot.y - 14 + Math.sin(angle) * (far + 12 * (1 - k)) * 0.8 }], STAR[i % 2], 3, 1, 1 - k * 0.6) }))
    shock(s, 0, foe, { reach: 66, color: STAR[0], rings: 2 })
    s.shake(0)
  },
})

export const THROW_IT_AGAIN: Record<string, UltimateScene> = { throwItAgain }
