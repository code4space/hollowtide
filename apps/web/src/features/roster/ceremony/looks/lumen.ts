import { rgb } from '../../../diorama/canvas'
import { burst, dot, hoop, stamp, stream, type Air } from '../strokes'
import { ease } from '../timeline'
import { glowOf, type RiteLook } from './look'

const TWINKLE = ['...a...', '...b...', '..bcb..', 'abcccba', '..bcb..', '...b...', '...a...']
const SMALL = ['.b.', 'bcb', '.b.']
const DAY = { a: '#ffd98a', b: '#fff2b8', c: '#ffffff' }

// Long beams turn slowly behind it
function beams({ ctx, x, y, width, height, tall, moment: { t, gather, light, after } }: Air) {
  const strength = after < 0 ? gather * 0.4 + light * 0.6 : Math.max(0.24, 1 - after / 2.4)
  const [px, py] = [x, y - tall * 0.55]
  const far = Math.hypot(width, height)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(px, Math.round(py))
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + t * 0.16
    const wide = (i % 2 ? 0.07 : 0.13) * strength
    ctx.fillStyle = i % 2 ? 'rgba(255,170,70,0.13)' : 'rgba(255,205,110,0.12)'
    // Weaker the farther it reaches
    for (const share of [1, 0.55, 0.3]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(angle - wide) * far * share, Math.sin(angle - wide) * far * share)
      ctx.lineTo(Math.cos(angle + wide) * far * share, Math.sin(angle + wide) * far * share)
      ctx.fill()
    }
  }
  ctx.restore()
}

// Rings of light come down around it, one after the other
function rings(air: Air, side: 'front' | 'back') {
  const { x, y, half, tall, moment: { t, light, hold, after } } = air
  if (after >= 0) return
  for (let k = 0; k < 4; k++) {
    const down = ease(Math.min(1, Math.max(0, light * 1.9 - k * 0.3)))
    if (down <= 0) continue
    const rest = y - (k / 3) * tall
    const reach = (half + 18 - k * 3) * (1 - hold * 0.22) + Math.sin(t * 2 + k) * 2
    const level = rest - (1 - down) * 90
    hoop(air, x, level, reach, side === 'front' ? '#ffffff' : '#ffd98a', { side, size: 2, flat: 0.26, alpha: down })
    hoop(air, x, level + 2, reach, '#ffc860', { side, flat: 0.26, alpha: down * 0.8 })
  }
}

export const lumen: RiteLook = {
  glow: glowOf('#fffef4', '#ffe79a', '#ffffff'), halo: rgb('#ffd070'), dusk: rgb('#2c1c48'), call: 'castLumen', land: 'caught',
  waves: { inks: ['#ffffff', '#fff2b8', '#ffd98a'], reach: 160 },
  behind(air) {
    beams(air)
    rings(air, 'back')
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, hold, after } } = air
    rings(air, 'front')
    const strength = after < 0 ? gather * (1 - hold * 0.7) : 0.6
    stream(air, { count: 44, salt: 101, pace: 0.38, strength }, ({ age, luck, index }) => {
      const [px, py] = [x + (luck(0) - 0.5) * (half + 70) * 2 + Math.sin(age * 6 + index) * 5, y + 8 - age * (tall + 60)]
      const shine = Math.sin(age * Math.PI)
      if (luck(1) > 0.8 && shine > 0.5) stamp(ctx, TWINKLE, DAY, px, py)
      else if (luck(1) > 0.45) stamp(ctx, SMALL, DAY, px, py)
      else dot(ctx, px, py, 1, '#fff2b8')
    })
    burst(air, { count: 60, salt: 103, speed: 200, fall: 60, lasts: 2, up: 1.1 }, ({ index, x: px, y: py, age }) => {
      if (index % 3 === 0 && age < 0.8) stamp(ctx, TWINKLE, DAY, px, py)
      else dot(ctx, px, py, age < 0.5 ? 2 : 1, index % 2 ? '#ffffff' : '#ffd98a')
    })
  },
}
