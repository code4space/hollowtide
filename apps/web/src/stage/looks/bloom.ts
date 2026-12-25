import { rgbOf } from '../canvas'
import { burst, chance, coil, dot, stamp, stream, type Air } from '../strokes'
import { glowOf, type ElementLook } from './look'

const LEAF = ['..aab', '.aabb', 'aabbc', 'abbc.', 'bc...']
const LEAVES = { a: '#a6dc6a', b: '#5aaa4c', c: '#2b7148' }
const PETAL = ['.ab.', 'aabb', 'abbc', '.bc.']
const PINK = { a: '#fff0f2', b: '#ffb2c6', c: '#e8749a' }
const FLOWER = ['.a.a.', 'abaBa', '.ayb.', 'aBaba', '.b.a.']
const GOLD = { a: '#ffd6e0', b: '#ff9ab8', B: '#ffb2c6', y: '#ffe070' }

function vines(air: Air, front: boolean) {
  const { ctx, half, tall, moment: { t, light, hold, after } } = air
  if (after >= 0) return
  for (const vine of [0, 1, 2]) {
    let count = 0
    coil(air, {
      turns: 1.25, high: tall + 18, spin: vine * 2.1 + 0.4 + light * 0.8, to: light,
      radius: (share) => (half + 15) * (1.12 - share * 0.35) * (1 - hold * 0.22),
    }, front, (px, py, share, angle) => {
      dot(ctx, px, py + 1, 3, front ? '#2b7148' : '#1c4f3c')
      dot(ctx, px, py, 2, front ? '#6cbc50' : '#357c48')
      if (++count % 42 === 0 && share < light - 0.05) stamp(ctx, LEAF, front ? LEAVES : { a: '#4c9450', b: '#357c48', c: '#1c4f3c' }, px + Math.cos(angle) * 3, py - 3 + Math.sin(t * 2 + share * 9), Math.cos(angle) < 0)
      if (front && hold > share && count % 60 === 0) stamp(ctx, FLOWER, GOLD, px, py - 2)
    })
  }
}

// One long petal, drawn as rows that swell and close
const BLUSH = ['#d8608c', '#e8749a', '#f48eae', '#ffb2c6', '#ffcad6', '#ffe2e6', '#fff4f2']
const SHADOW = ['#8a3a68', '#a24474', '#ba5080', '#cc628c']
function petal({ ctx }: Air, x: number, y: number, lean: number, long: number, wide: number, front: boolean) {
  const tones = front ? BLUSH : SHADOW
  for (let i = 0; i <= long; i++) {
    const share = i / long
    const half = Math.sin((share * 0.93 + 0.07) ** 0.72 * Math.PI) * wide
    const [left, right, row] = [Math.round(x + lean * share ** 1.4 * long - half), Math.round(x + lean * share ** 1.4 * long + half), Math.round(y - i)]
    // Every second row reaches for the next tone
    const tone = share * tones.length * 0.94 + (i % 2) * 0.42
    ctx.fillStyle = tones[Math.min(tones.length - 1, Math.floor(tone))]!
    ctx.fillRect(left, row, Math.max(1, right - left), 1)
    if (half < 2) continue
    ctx.fillStyle = tones[Math.max(0, Math.floor(tone) - 2)]!
    ctx.fillRect(right - 2, row, 2, 1)
    if (i % 4 && share < 0.7) ctx.fillRect(Math.round((left + right) / 2), row, 1, 1)
    ctx.fillStyle = tones[Math.min(tones.length - 1, Math.floor(tone) + 2)]!
    ctx.fillRect(left, row, 1, 1)
  }
}
// The bud closes over it, and opens when it lands
function bud(air: Air, front: boolean) {
  const { x, y, half, tall, moment: { swap, after } } = air
  const open = after < 0 ? 0 : Math.min(1, after / 0.5)
  const grown = after < 0 ? swap : 1 - Math.max(0, (after - 1.4) / 1.2)
  if (grown <= 0) return
  const long = (tall + 20) * grown * (1 - open * 0.62)
  for (const side of front ? [-1, 1, -0.4, 0.4] : [-0.75, 0.75, 0]) {
    petal(air, x + side * half * (0.75 + open * 0.8), y + (front ? 7 : -2), side * (open * 0.75 - 0.18), long * (1 - Math.abs(side) * 0.16), half * (0.5 - open * 0.14), front)
  }
}

export const bloom: ElementLook = {
  glow: glowOf('#f0ffbe', '#b0e878', '#ffffff'), halo: rgbOf('#8fd85c'), dusk: rgbOf('#0a2a30'), call: 'castBloom', land: 'grow',
  waves: { inks: ['#fbffd0', '#a6dc6a', '#ffb2c6'], reach: 120 },
  behind(air) {
    const { ctx, x, y, moment: { gather, after } } = air
    // Grass wakes in a ring
    for (let i = 0; i < 44; i++) {
      const angle = (i / 44) * Math.PI * 2
      const reach = 34 + chance(i, 2) * 52
      const high = Math.round((4 + chance(i, 3) * 7) * Math.min(1, Math.max(0, gather * 2 - reach / 86)))
      if (!high) continue
      ctx.fillStyle = i % 3 ? '#5aaa4c' : '#a6dc6a'
      ctx.fillRect(Math.round(x + Math.cos(angle) * reach), Math.round(y + 3 + Math.sin(angle) * reach * 0.28) - high, 1, high)
      if (after > chance(i, 5) * 0.8 && i % 4 === 0) stamp(ctx, FLOWER, GOLD, x + Math.cos(angle) * reach, y + 2 + Math.sin(angle) * reach * 0.28 - high)
    }
    vines(air, false)
    bud(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, hold, after } } = air
    vines(air, true)
    if (!air.bare) bud(air, true)
    stream(air, { count: 26, salt: 31, pace: 0.4, strength: after < 0 ? gather * (1 - hold) : 0.7 }, ({ age, luck, index }) => {
      const angle = age * 5 + index
      const [px, py] = after < 0
        ? [x + Math.cos(angle) * (half + 46) * (1 - age * 0.5), y - age * (tall + 34)]
        : [x + (luck(0) - 0.5) * 260 + Math.sin(angle) * 9, y - tall - 40 + age * (tall + 56)]
      stamp(ctx, PETAL, PINK, px, py, Math.sin(angle) > 0)
    })
    burst(air, { count: 64, salt: 33, speed: 170, fall: 130, lasts: 2, up: 1.4 }, ({ index, x: px, y: py, age }) => {
      const sway = Math.sin(age * 12 + index) * 5
      if (index % 3 === 0) stamp(ctx, LEAF, LEAVES, px + sway, py, sway > 0)
      else stamp(ctx, PETAL, PINK, px + sway, py, sway > 0)
    })
  },
}
