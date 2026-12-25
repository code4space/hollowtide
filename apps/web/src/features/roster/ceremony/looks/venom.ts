import { rgb } from '../../../diorama/canvas'
import { burst, coil, dot, stamp, stream, type Air } from '../strokes'
import { glowOf, type RiteLook } from './look'

const BUBBLES = [
  ['.aa.', 'a..b', 'b..b', '.bb.'],
  ['..aaa..', '.a...b.', 'a.w...b', 'a.....b', 'b.....b', '.b...b.', '..bbb..'],
  ['...aaaa...', '.aa....bb.', '.a.w....b.', 'a.w......b', 'a........b', 'a........b', 'b........b', '.b......b.', '.bb....bb.', '...bbbb...'],
]
const GOO = [['.aa.', 'abbc', 'bbbc', '.cc.'], ['..aaa.', '.aabbb', 'aabbbc', 'abbbbc', 'bbbbcc', '.bccc.'], ['.a.', 'abc', '.c.']]
const SLIME = [{ a: '#e8ffa0', b: '#a8e85c', c: '#4f9a44' }, { a: '#c8f070', b: '#7ccc4c', c: '#3b7a3c' }]
const SOAP = { a: '#f6ffc0', b: '#8fd84a', w: '#ffffff' }

function pool({ ctx, x, y, half, moment: { t, gather, after } }: Air, front: boolean) {
  const reach = (half + 36) * gather * (after < 0 ? 1 : Math.max(0, 1 - after / 2.6))
  if (reach < 4) return
  for (let row = front ? 0 : -9; row <= (front ? 11 : -1); row++) {
    const wide = Math.sqrt(Math.max(0, 1 - (row / 12) ** 2)) * reach + Math.sin(row * 0.9 + t * 2) * 4 + Math.sin(row * 2.3 - t * 3) * 2
    ctx.fillStyle = row === (front ? 11 : -9) ? '#3b7a3c' : (row * 3 + Math.floor(t * 4)) % 9 === 0 ? '#c8f070' : front ? '#6fbf4a' : '#4f9a44'
    ctx.fillRect(Math.round(x - wide), y + row, Math.round(wide * 2), 1)
  }
}

// Thick threads climb, sag, and close
function threads(air: Air, front: boolean) {
  const { ctx, half, tall, moment: { t, light, hold, after } } = air
  if (after >= 0) return
  for (const thread of [0, 1, 2]) coil(air, {
    turns: 1.1, high: tall + 14, spin: thread * 2.1 + t * 0.9, to: light,
    radius: (share) => (half + 13) * (1.15 - share * 0.4) * (1 - hold * 0.2) + Math.sin(share * 14 + t * 4) * 2,
  }, front, (px, py, share) => {
    const size = 3 + Math.round(Math.sin(share * 21 + t * 5 + thread) * 1.4 + 1.4)
    dot(ctx, px, py + 1, size, front ? '#4f9a44' : '#2f6a40')
    dot(ctx, px, py, Math.max(1, size - 2), front ? '#a8e85c' : '#4f9a44')
  })
}

// A skin that breathes, seen through
function cocoon({ ctx, x, y, half, tall, moment: { t, hold, swap, after } }: Air) {
  const grown = Math.max(0, swap * 0.7 + hold * 0.3 - 0.25) / 0.75
  if (grown <= 0 || after >= 0) return
  const middle = y - tall * 0.5
  for (let row = -Math.round((tall * 0.5 + 12) * grown); row <= tall * 0.5 + 6; row++) {
    const share = row / (tall * 0.5 + 12)
    const wide = Math.round(Math.sqrt(Math.max(0, 1 - share ** 2)) * (half + 9) * grown + Math.sin(row * 0.3 + t * 5) * 2)
    if (wide < 2) continue
    ctx.globalAlpha = 0.34 + hold * 0.2
    ctx.fillStyle = '#7ccc4c'
    ctx.fillRect(x - wide, middle + row, wide * 2, 1)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#e8ffa0'
    ctx.fillRect(x - wide, middle + row, 2, 1)
    if (share < -0.2 && share > -0.7) ctx.fillRect(x - wide + 7, middle + row, 3, 1)
    ctx.fillStyle = '#4f9a44'
    ctx.fillRect(x + wide - 2, middle + row, 2, 1)
  }
}

export const venom: RiteLook = {
  glow: glowOf('#eaffa0', '#a8e85c', '#fdffe0'), halo: rgb('#b05cc8'), dusk: rgb('#1c0c38'), call: 'castVenom', land: 'charmThrow',
  waves: { inks: ['#fdffe0', '#a8e85c', '#b05cc8'], reach: 125 },
  behind(air) {
    pool(air, false)
    threads(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, after } } = air
    pool(air, true)
    cocoon(air)
    threads(air, true)
    const strength = after < 0 ? gather : Math.max(0, 0.8 - after / 6)
    stream(air, { count: 30, salt: 81, pace: 0.5, strength }, ({ age, luck, index }) => {
      const size = age > 0.93 ? 0 : luck(1) > 0.75 ? 2 : luck(1) > 0.35 ? 1 : 0
      stamp(ctx, BUBBLES[size]!, SOAP, x + (luck(0) - 0.5) * (half + 40) * 2 + Math.sin(age * 8 + index) * 4, y + 6 - age * (tall + 44))
    })
    burst(air, { count: 84, salt: 83, speed: 210, fall: 380, lasts: 2.1, up: 1.5 }, ({ index, x: px, y: py, luck, rests }) => {
      if (!rests) return stamp(ctx, GOO[index % 3]!, SLIME[index % 2]!, px, py)
      const size = 1 + Math.round(luck * 4)
      ctx.fillStyle = '#6fbf4a'
      ctx.fillRect(Math.round(px) - size, Math.round(py), size * 2, 1)
    })
  },
}
