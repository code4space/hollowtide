import { rgbOf } from '../canvas'
import { burst, chance, coil, dot, stamp, stream, type Air } from '../strokes'
import { glowOf, type ElementLook } from './look'

const FEATHER = ['....ab', '..aabb', '.aabbc', 'aabbc.', 'abc...', 'c.....']
const DOWN = { a: '#ffffff', b: '#c8f0ea', c: '#6fb4b8' }
const PUFF = ['.....aaa.......', '...aaaaaa.aa...', '..aaaaaaaaaaa..', '.aaaaaaaaaaaab.', 'aaaaaaaaaaabbbb', 'aaaabbaaaabbbbb', '.bbbbbbbbbbbbb.']
const CLOUD = { a: '#ffffff', b: '#bfe4e4' }

// Three gusts chase each other round and round
function gusts(air: Air, front: boolean) {
  const { ctx, half, tall, moment: { t, light, gather, hold, after } } = air
  if (after >= 0) return
  for (let gust = 0; gust < 5; gust++) {
    const head = (t * 0.42 + gust / 5) % 1.3
    coil(air, {
      turns: 2, high: tall + 44, spin: gust * 1.3 + t * 3.4, from: Math.max(0, head - 0.34), to: Math.min(gather, head),
      radius: (share) => (half + 10 + share * 26) * (1 + (1 - light) * 0.5) * (1 - hold * 0.45),
    }, front, (px, py, share) => {
      const near = Math.max(0, 1 - (head - share) / 0.34)
      if (near < 0.3 && Math.round(px) % 3) return
      // A broad head, a long thin tail
      const thick = Math.max(1, Math.round(Math.sin(near ** 1.6 * Math.PI) * 7))
      const top = Math.round(py - thick / 2)
      ctx.fillStyle = front ? (near > 0.35 ? '#ffffff' : '#c8f0ea') : '#7fc4c8'
      ctx.fillRect(Math.round(px), top, 1, thick)
      if (thick < 3) return
      ctx.fillStyle = front ? '#9cdcda' : '#5aa0ac'
      ctx.fillRect(Math.round(px), top + thick - 2, 1, 2)
    })
  }
}

export const gale: ElementLook = {
  glow: glowOf('#ffffff', '#bdf0e6', '#ffffff'), halo: rgbOf('#86d8d4'), dusk: rgbOf('#0c2a40'), call: 'castGale', land: 'wind',
  waves: { inks: ['#ffffff', '#c8f0ea', '#86d8d4'], reach: 170 },
  behind(air) {
    const { ctx, x, y, moment: { t, gather, hold, after } } = air
    if (after < 0) for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + t * 1.6
      const reach = (84 - gather * 34) * (1 - hold * 0.3)
      if (gather > chance(i, 2) * 0.8) stamp(ctx, PUFF, CLOUD, x + Math.cos(angle) * reach, y + 2 + Math.sin(angle) * reach * 0.27, i % 2 > 0)
    }
    gusts(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, hold, after } } = air
    gusts(air, true)
    if (after < 0) stream(air, { count: 22, salt: 41, pace: 0.5, strength: gather * (1 - hold * 0.6) }, ({ age, index }) => {
      const angle = age * 8 + index * 1.7
      const reach = (half + 40) * (1 - age * 0.35)
      stamp(ctx, FEATHER, DOWN, x + Math.cos(angle) * reach, y - age * (tall + 46) + Math.sin(angle) * 9, Math.cos(angle) > 0)
    })
    burst(air, { count: 30, salt: 43, speed: 260, fall: 10, lasts: 0.9, up: 0.5 }, ({ x: px, y: py, age, turn }) => {
      const long = Math.round(12 * (1 - age))
      for (let i = 0; i < long; i++) dot(ctx, px - Math.cos(turn) * i, py + Math.sin(turn) * i * 0.2, 1, i < 4 ? '#ffffff' : '#c8f0ea')
    })
    burst(air, { count: 34, salt: 45, speed: 170, fall: 60, lasts: 3.4, up: 1.7 }, ({ index, x: px, y: py, age, rests }) => {
      stamp(ctx, FEATHER, DOWN, px + (rests ? 0 : Math.sin(age * 15 + index) * 8), py, Math.sin(age * 15 + index) > 0)
    })
  },
}
