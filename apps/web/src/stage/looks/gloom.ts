import { rgbOf } from '../canvas'
import { bar, burst, chance, dot, stamp, stream, type Air } from '../strokes'
import { glowOf, type ElementLook } from './look'

const STAR = ['..a..', '..b..', 'abwba', '..b..', '..a..']
const NIGHT = { a: '#5c62c0', b: '#c4c8ff', w: '#ffffff' }
const MOTH = [['a..a', 'baab', '.bb.'], ['.aa.', '.bb.', '.bb.']]
const WINGS = { a: '#d8dcff', b: '#7c80d8' }

// The moon goes dark behind it, only its edge is left
function eclipse({ ctx, x, y, tall, moment: { t, gather, light, hold, after } }: Air) {
  const [px, py] = [x, Math.round(y - tall * 0.62)]
  const grown = after < 0 ? gather : 1
  const wide = Math.round((tall * 0.62 + 14) * grown * (after < 0 ? 1 - hold * 0.12 : 1 + Math.min(1, after / 0.6) * 0.3))
  const gone = after < 0 ? 1 : Math.max(0, 1 - Math.max(0, after - 1.6) / 1.6)
  if (wide < 4 || gone <= 0) return
  ctx.globalAlpha = gone
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2 + t * 0.12
    const long = (6 + chance(i, 3) * 22 + Math.sin(t * 2 + i) * 3) * light
    bar(ctx, [px + Math.cos(angle) * (wide + 2), py + Math.sin(angle) * (wide + 2)], [px + Math.cos(angle) * (wide + long), py + Math.sin(angle) * (wide + long)], i % 3 ? '#6a70cc' : '#c4c8ff')
  }
  for (let row = -wide; row <= wide; row++) {
    const half = Math.round(Math.sqrt(wide ** 2 - row ** 2))
    ctx.fillStyle = '#eef0ff'
    ctx.fillRect(px - half - 2, py + row, half * 2 + 4, 1)
  }
  // The dark disc slides across and stops
  const off = Math.round((1 - Math.min(1, light * 1.4)) * wide * 1.3)
  for (let row = -wide; row <= wide; row++) {
    const half = Math.round(Math.sqrt(wide ** 2 - row ** 2))
    const left = Math.max(px - half - 2, px - half + 1 + off)
    const right = px + half - 1
    if (right <= left) continue
    ctx.fillStyle = (row + 200) % 7 === 0 ? '#16173e' : '#0e0f30'
    ctx.fillRect(left, py + row, right - left, 1)
  }
  ctx.globalAlpha = 1
}

// Shadows run together under its feet
function tendrils({ ctx, x, y, half, moment: { t, gather, after } }: Air) {
  if (after >= 0) return
  // First every edge, then every dark inside
  for (const [ink, more] of [['#4648a8', 2], ['#0c0d2c', 0]] as const) for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2 + 0.2
    const come = Math.min(1, gather * 1.3 - chance(i, 4) * 0.3)
    for (let share = 0; share < come; share += 0.011) {
      const reach = 122 - share * (122 - half * 0.4)
      const bend = angle + Math.sin(share * 6 + t * 2.4 + i) * 0.26 * (1 - share * 0.6)
      dot(ctx, x + Math.cos(bend) * reach, y + 4 + Math.sin(bend) * reach * 0.27, 1 + Math.round(share * 6 + Math.min(1, share * 9) * more), ink)
    }
  }
}

export const gloom: ElementLook = {
  glow: glowOf('#d4d8ff', '#8c90e4', '#ffffff'), halo: rgbOf('#6468d8'), dusk: rgbOf('#06071e'), call: 'castGloom', land: 'bell',
  waves: { inks: ['#ffffff', '#c4c8ff', '#5c62c0'], reach: 150 },
  backdrop: eclipse,
  behind(air) {
    if (!air.inside) eclipse(air)
    tendrils(air)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { t, gather, hold, after } } = air
    if (after < 0) stream(air, { count: 34, salt: 91, pace: 0.42, strength: gather * (1 - hold) }, ({ age, luck }) => {
      const angle = luck(0) * Math.PI * 2 + age * 1.6
      const reach = (half + 90) * (1 - age) + 8
      const [px, py] = [x + Math.cos(angle) * reach, y - tall * 0.55 + Math.sin(angle) * reach * 0.7]
      if (luck(1) > 0.7) stamp(ctx, STAR, NIGHT, px, py)
      else dot(ctx, px, py, 1, luck(1) > 0.4 ? '#c4c8ff' : '#6a70cc')
    })
    burst(air, { count: 60, salt: 93, speed: 190, fall: 26, lasts: 2.8, up: 0.8 }, ({ index, x: px, y: py, age }) => {
      if (index % 4 === 0) stamp(ctx, MOTH[Math.floor(t * 9 + index) % 2]!, WINGS, px + Math.sin(age * 16 + index) * 5, py - age * 18)
      else if (index % 4 === 1 && age < 0.75) stamp(ctx, STAR, NIGHT, px, py)
      else dot(ctx, px, py, 1, '#c4c8ff')
    })
  },
}
