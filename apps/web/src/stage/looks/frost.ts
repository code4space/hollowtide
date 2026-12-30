import { rgbOf } from '../canvas'
import { burst, chance, dot, stamp, stream, type Air } from '../strokes'
import { glowOf, type ElementLook } from './look'

const FLAKE = ['..a..', 'a.a.a', '.aba.', 'a.a.a', '..a..']
const ICE = { a: '#e8fbff', b: '#a4d8f4' }
const SHARDS = [
  ['...a', '..ab', '.abb', 'abbc', '.bc.'],
  ['..a..', '.aab.', '.abb.', 'aabbc', '.abc.', '..c..', '..c..'],
  ['ab...', 'abbb.', '.bbcc', '...cc'],
]
const GLASS = { a: '#ffffff', b: '#b4e4fa', c: '#5f9fd8' }

// A crystal with a bright and a dark side
function crystal({ ctx }: Air, x: number, y: number, high: number, wide: number, lean: number, front: boolean) {
  for (let i = 0; i < high; i++) {
    const share = i / high
    const half = share < 0.68 ? wide * (0.75 + share * 0.36) : wide * (1 - (share - 0.68) / 0.32)
    const middle = Math.round(x + lean * i)
    const [left, right] = [Math.round(half), Math.max(0, Math.round(half * 0.8))]
    ctx.fillStyle = front ? '#d2f3ff' : '#7db4e0'
    ctx.fillRect(middle - left, Math.round(y - i), left, 1)
    ctx.fillStyle = front ? '#6aa8de' : '#4577b4'
    ctx.fillRect(middle, Math.round(y - i), right, 1)
    ctx.fillStyle = front ? '#ffffff' : '#a4d8f4'
    ctx.fillRect(middle - left, Math.round(y - i), 1, 1)
  }
}

// The cold grows inwards until it holds everything
function garden(air: Air, front: boolean) {
  const { x, y, half, tall, moment: { gather, light, hold, after } } = air
  const melt = after < 0 ? 1 : after < 0.05 ? 1 : 0.34 * Math.max(0, 1 - Math.max(0, after - 1.6) / 1.4)
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2 + 0.2
    if (Math.sin(angle) >= 0 !== front) continue
    const own = chance(i, 4)
    const grown = Math.min(1, Math.max(0, gather * 0.5 + light * 0.9 - own * 0.4)) * melt
    const reach = (half + 24 + own * 16) * (1 - hold * 0.26 * (after < 0 ? 1 : 0))
    const high = Math.round((18 + own * 30 + hold * (tall * 0.55)) * grown)
    if (high > 2) crystal(air, x + Math.cos(angle) * reach, y + 5 + Math.sin(angle) * reach * 0.27, high, 4 + own * 4 + hold * 4, -Math.cos(angle) * 0.24 * (hold + 0.3), front)
  }
}

export function iceBlock({ ctx, x, y, half, tall }: Pick<Air, 'ctx' | 'x' | 'y' | 'half' | 'tall'>, hold: number) {
  if (hold <= 0.1) return
  const high = Math.round((tall + 16) * hold)
  for (let i = 0; i < high; i++) {
    const share = i / (tall + 16)
    const wide = Math.round((half + 7) * (share < 0.12 ? 0.86 + share : share > 0.78 ? 1 - (share - 0.78) * 1.9 : 1))
    ctx.globalAlpha = 0.42
    ctx.fillStyle = '#9fdcf8'
    ctx.fillRect(x - wide, y + 5 - i, wide * 2, 1)
    ctx.globalAlpha = 0.85
    ctx.fillStyle = '#f4fdff'
    ctx.fillRect(x - wide, y + 5 - i, 2, 1)
    ctx.fillRect(x - wide + 8 + Math.round((i % 34) / 2), y + 5 - i, i % 34 < 24 ? 3 : 0, 1)
    ctx.fillStyle = '#5f9fd8'
    ctx.fillRect(x + wide - 2, y + 5 - i, 2, 1)
  }
  ctx.globalAlpha = 1
}

export const frost: ElementLook = {
  glow: glowOf('#e8fbff', '#a4d8f4', '#ffffff'), halo: rgbOf('#7cc4f4'), dusk: rgbOf('#0e2350'), call: 'castFrost', land: 'shatter',
  waves: { inks: ['#ffffff', '#b4e4fa', '#5f9fd8'], reach: 140 },
  behind(air) {
    garden(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, hold, after } } = air
    if (after < 0) iceBlock(air, hold)
    garden(air, true)
    if (after < 0) stream(air, { count: 44, salt: 71, pace: 0.45, strength: gather * (1 - hold) }, ({ age, luck, index }) => {
      const angle = age * 4 + index * 2.4
      const reach = (half + 70) * (1 - age * 0.62)
      const [px, py] = [x + Math.cos(angle) * reach, y + 4 - luck(0) * (tall + 40) + Math.sin(angle) * 10]
      if (luck(1) > 0.55) stamp(ctx, FLAKE, ICE, px, py)
      else dot(ctx, px, py, luck(1) > 0.3 ? 2 : 1, '#e8fbff')
    })
    burst(air, { count: 74, salt: 73, speed: 240, fall: 330, lasts: 1.9, up: 1.4 }, ({ index, x: px, y: py, luck }) => {
      if (index % 3 === 0) dot(ctx, px, py, 2, luck > 0.5 ? '#ffffff' : '#b4e4fa')
      else stamp(ctx, SHARDS[index % 3 === 1 ? 0 : (index >> 2) % 3]!, GLASS, px, py - 2, luck > 0.5)
    })
    if (after > 0) stream(air, { count: 30, salt: 75, pace: 0.24, strength: 0.8 }, ({ age, luck, index }) => dot(ctx, x + (luck(0) - 0.5) * 300 + Math.sin(age * 9 + index) * 5, y - tall - 50 + age * (tall + 70), index % 3 ? 1 : 2, '#ffffff'))
  },
}
