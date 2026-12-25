import { rgbOf } from '../canvas'
import { bar, burst, chance, dot, hoop, stamp, stream, type Air } from '../strokes'
import { glowOf, type ElementLook } from './look'

const PLUS = ['..a..', '..b..', 'abcba', '..b..', '..a..']
const ORB = ['...vvvv...', '.vvyyyyvv.', '.vyywwyyv.', 'vyywwwwyyv', 'vywwwwwwyv', 'vywwwwwwyv', 'vyywwwwyyv', '.vyywwyyv.', '.vvyyyyvv.', '...vvvv...']
const LOADED = { v: '#6a58d8', y: '#ffd84a', w: '#fffef0' }
const CHARGE = { a: '#8a7cf0', b: '#ffd84a', c: '#fffdf0' }
// The arcs move, their brightness never jumps
const MOVES = 2.4

type Spot = readonly [number, number]
export function jag(ctx: CanvasRenderingContext2D, from: Spot, to: Spot, salt: number, sway: number, size = 2) {
  const points: Spot[] = Array.from({ length: 8 }, (_, i) => {
    const share = i / 7
    const off = i % 7 === 0 ? 0 : (chance(i, salt) - 0.5) * sway
    return [from[0] + (to[0] - from[0]) * share + off, from[1] + (to[1] - from[1]) * share + (chance(i, salt + 1) - 0.5) * sway * 0.6]
  })
  for (const [ink, wide] of [['#7f6cf0', size + 2], ['#ffd84a', size], ['#fffef0', 1]] as const) points.slice(1).forEach((point, i) => bar(ctx, points[i]!, point, ink, wide))
}

function coils(air: Air, front: boolean) {
  const { ctx, x, y, half, tall, moment: { t, gather, light, hold, after } } = air
  if (after >= 0) return
  const orbs = 5
  for (let i = 0; i < orbs; i++) {
    const angle = (i / orbs) * Math.PI * 2 + t * 1.9
    if (Math.sin(angle) >= 0 !== front || gather < i / orbs) continue
    const reach = (half + 44) * (1 - hold * 0.45)
    const spot: Spot = [x + Math.cos(angle) * reach, y - tall * 0.5 + Math.sin(angle) * reach * 0.3 + Math.sin(t * 3 + i) * 5]
    if (light > i / orbs) jag(ctx, spot, [x + Math.cos(angle) * half * 0.5, y - tall * (0.3 + chance(i, 3) * 0.5)], Math.floor(t * MOVES + i * 0.4) * 7 + i, 17)
    stamp(ctx, ORB, LOADED, ...spot)
  }
}

export const spark: ElementLook = {
  glow: glowOf('#fff6a0', '#ffd23c', '#ffffff'), halo: rgbOf('#8a78f0'), dusk: rgbOf('#12103a'), call: 'castSpark', land: 'crit',
  waves: { inks: ['#fffef0', '#ffd84a', '#8a7cf0'], reach: 150 },
  behind(air) {
    const { x, y, moment: { t, gather, after } } = air
    if (after < 0) for (let k = 0; k < 2; k++) {
      const share = (t * 0.7 + k / 2) % 1
      hoop(air, x, y + 2, 100 - share * 66, k ? '#ffd84a' : '#8a7cf0', { alpha: gather * share })
    }
    coils(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { t, gather, hold, after } } = air
    coils(air, true)
    if (after < 0) stream(air, { count: 34, salt: 61, pace: 0.85, strength: gather * (1 - hold * 0.5) }, ({ age, luck }) => {
      const reach = (half + 60) * (1 - age)
      const angle = luck(0) * Math.PI * 2
      const [px, py] = [x + Math.cos(angle) * reach, y - tall * 0.5 + Math.sin(angle) * reach * 0.8]
      if (luck(1) > 0.6) stamp(ctx, PLUS, CHARGE, px, py)
      else dot(ctx, px, py, 1, '#ffe98a')
    })
    // One bolt, and it is the only one
    if (after >= 0 && after < 0.42) {
      jag(ctx, [x + 26, -6], [x, y], 5, 30 * (1 - after), after < 0.16 ? 5 : after < 0.28 ? 3 : 1)
      if (after < 0.28) jag(ctx, [x - 9, y - tall * 1.1], [x - 54, y - tall * 0.4], 11, 18, 1)
    }
    if (after > 0 && after < 1.5) for (let i = 0; i < 7; i++) {
      if (after > 0.7 + chance(i, 6) * 0.8) continue
      const angle = (i / 7) * Math.PI * 2 + 0.4
      const reach = Math.min(1, after / 0.25) * (54 + chance(i, 8) * 40)
      jag(ctx, [x + Math.cos(angle) * 16, y + 3 + Math.sin(angle) * 5], [x + Math.cos(angle) * reach, y + 3 + Math.sin(angle) * reach * 0.28], Math.floor(t * MOVES) * 3 + i, 9, 1)
    }
    burst(air, { count: 70, salt: 63, speed: 230, fall: 240, lasts: 1.4, up: 1.2 }, ({ index, x: px, y: py, age }) => {
      if (index % 4 === 0 && age < 0.7) stamp(ctx, PLUS, CHARGE, px, py)
      else dot(ctx, px, py, age < 0.4 ? 2 : 1, index % 2 ? '#ffd84a' : '#fffef0')
    })
  },
}
