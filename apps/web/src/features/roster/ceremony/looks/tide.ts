import { rgb } from '../../../diorama/canvas'
import { burst, coil, dot, hoop, stamp, stream, type Air } from '../strokes'
import { glowOf, type RiteLook } from './look'

const DROP = ['.a.', '.a.', 'aba', 'bbc', '.c.']
const DROPS = { a: '#f0fffb', b: '#7cd4ee', c: '#2f86c8' }

// Two arms of water wind upwards and close in
function arms(air: Air, front: boolean) {
  const { half, tall, ctx, moment: { t, light, hold, after } } = air
  if (after >= 0) return
  for (const arm of [0, 1]) coil(air, {
    turns: 1.5, high: tall + 26, spin: -t * 2.6 + arm * Math.PI, to: light,
    radius: (share) => (half + 20) * (1 - hold * 0.3) * (0.72 + Math.sin(share * Math.PI) * 0.4),
  }, front, (px, py, share, angle) => {
    // Thin at both ends and where it turns
    const thick = Math.max(2, Math.round(13 * Math.sin(Math.min(1, share * 0.9 + 0.1) * Math.PI) * (0.85 + Math.sin(angle * 3 + t * 6) * 0.15) * (0.3 + Math.abs(Math.sin(angle)) ** 0.5 * 0.7)))
    const top = Math.round(py - thick / 2)
    const paint = (from: number, rows: number, ink: string) => {
      ctx.fillStyle = ink
      ctx.fillRect(Math.round(px), top + from, 1, rows)
    }
    paint(0, thick, front ? '#3796d6' : '#1d5c9c')
    if (thick > 4) paint(thick - 2, 2, front ? '#2470b6' : '#164a84')
    paint(0, Math.ceil(thick / 4), front ? '#9ce6f2' : '#3580bc')
    if (thick > 6 && Math.sin(angle * 9 - t * 8) > 0.2) paint(Math.ceil(thick / 2), 1, front ? '#7cd0ec' : '#2a70ac')
    if (front && Math.sin(angle * 7 + t * 7) > 0.45) paint(-1, 2, '#ffffff')
  })
}

function pool(air: Air, front: boolean) {
  const { ctx, x, y, half, moment: { t, gather, after } } = air
  const reach = (half + 34) * gather * (after < 0 ? 1 : Math.max(0, 1 - after / 2.4))
  if (reach < 4) return
  for (let row = front ? 0 : -9; row <= (front ? 11 : -1); row++) {
    const wide = Math.sqrt(Math.max(0, 1 - (row / 12) ** 2)) * reach + Math.sin(row * 1.7 + t * 5) * 2
    ctx.fillStyle = (row + 20) % 5 === 0 ? '#8fe2ee' : front ? '#3390cd' : '#2874b4'
    ctx.globalAlpha = 0.82
    ctx.fillRect(Math.round(x - wide), y + row, Math.round(wide * 2), 1)
  }
  ctx.globalAlpha = 1
}

export const tide: RiteLook = {
  glow: glowOf('#dcfbff', '#93e2f2', '#ffffff'), halo: rgb('#4fb8e8'), dusk: rgb('#0a1c44'), call: 'castTide', land: 'wave',
  waves: { inks: ['#ffffff', '#8fe2ee', '#3c9fdc'], reach: 130 },
  behind(air) {
    const { x, y, moment: { t, gather, after } } = air
    pool(air, false)
    if (after < 0) for (let k = 0; k < 3; k++) {
      const share = (t * 0.8 + k / 3) % 1
      hoop(air, x, y + 2, (1 - share) * 120, '#bff2f6', { alpha: share * gather * 0.8 })
    }
    arms(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { after, hold } } = air
    pool(air, true)
    arms(air, true)
    if (after < 0) stream(air, { count: 34, salt: 5, pace: 0.8, strength: air.moment.gather * (1 - hold) }, ({ age, luck }) => {
      stamp(ctx, DROP, DROPS, x + (luck(0) - 0.5) * (half + 40) * 2 * (1 - age * 0.5), y + 6 - age * (tall + 40))
    })
    burst(air, { count: 90, salt: 9, speed: 190, fall: 330, lasts: 1.7, up: 1.7 }, ({ x: px, y: py, age, luck, rests }) => {
      if (rests) return dot(ctx, px, py, 1, '#a9ecf4')
      if (luck > 0.55) stamp(ctx, DROP, DROPS, px, py)
      else dot(ctx, px, py, age < 0.4 ? 3 : 2, luck > 0.3 ? '#dffcff' : '#58b8e6')
    })
  },
}
