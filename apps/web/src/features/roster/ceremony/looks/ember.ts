import { rgb } from '../../../diorama/canvas'
import { bar, burst, chance, dot, hoop, stream, type Air } from '../strokes'
import { glowOf, sinceSwap, type RiteLook } from './look'

const HEAT = ['#fff6cf', '#ffd45c', '#ff8a34', '#c8402c']

// The ground glows where it splits
function cracks({ ctx, x, y, moment: { t, gather, after } }: Air) {
  const strength = after < 0 ? gather : Math.max(0, 1 - after / 2)
  if (strength <= 0) return
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.3
    let from: [number, number] = [x, y + 2]
    for (let step = 1; step <= 6 * strength; step++) {
      const reach = step * (13 + chance(i, 3) * 8)
      const bend = angle + (chance(i * 7 + step, 4) - 0.5) * 0.34
      const to: [number, number] = [x + Math.cos(bend) * reach, y + 2 + Math.sin(bend) * reach * 0.3]
      const heat = Math.sin(t * 4 + i + step) * 0.5 + 0.5
      bar(ctx, from, to, '#7a2018', 3)
      bar(ctx, from, to, heat > 0.5 ? '#ffb648' : '#ff7a30')
      from = to
    }
  }
}

function hearth(air: Air, front: boolean) {
  const { ctx, x, y, half, moment: { t, light, hold, after } } = air
  if (after >= 0 || light <= 0) return
  const reach = (half + 20) * (1.15 - hold * 0.2)
  const beat = Math.floor(t * 14) / 14
  const steps = Math.ceil(reach * Math.PI * 2)
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2
    if (Math.sin(angle) >= 0 !== front) continue
    // Tongues that lean on each other
    const tongue = Math.sin(i * 0.19 + beat * 4) ** 2 * (0.45 + Math.sin(i * 0.083 - beat * 3.1) ** 2 * 0.55) + 0.14
    const high = Math.round((front ? 19 : 28) * tongue * light * (1 + hold * 0.7))
    if (high < 1) continue
    const [px, py] = [Math.round(x + Math.cos(angle) * reach), Math.round(y + 3 + Math.sin(angle) * reach * 0.27)]
    let from = 0
    for (const [ink, share] of [['#fff6c8', 0.24], ['#ffcf5c', 0.26], ['#ff8a34', 0.28], ['#d8402a', 0.22]] as const) {
      const rows = Math.max(1, Math.round(high * share))
      ctx.fillStyle = ink
      ctx.fillRect(px, py - from - rows, 1, rows)
      from += rows
    }
  }
}

// A hammer nobody sees: sparks with every change of shape
function blows({ ctx, x, y, tall, moment: { t, after } }: Air) {
  const since = sinceSwap(t)
  if (since < 0 || since > 0.36 || after >= 0) return
  for (let i = 0; i < 26; i++) {
    const angle = Math.PI * (1 + (i + chance(i, Math.floor(t * 2.6))) / 26)
    const reach = (40 + chance(i, 7) * 70) * (1 - (1 - since / 0.4) ** 2)
    const [px, py] = [x + Math.cos(angle) * reach, y - tall * 0.5 + Math.sin(angle) * reach * 0.8 + since * since * 190]
    dot(ctx, px, py, since < 0.16 ? 2 : 1, HEAT[Math.min(3, Math.floor(since * 9))]!)
  }
}

export const ember: RiteLook = {
  glow: glowOf('#ffe08a', '#ff9a3c', '#fffbe0'), halo: rgb('#ff7a2c'), dusk: rgb('#260a1c'), call: 'castEmber', land: 'hit',
  waves: { inks: ['#fff6cf', '#ffb040', '#e0482a'], reach: 140 },
  behind(air) {
    cracks(air)
    hearth(air, false)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { gather, hold, after } } = air
    hearth(air, true)
    blows(air)
    const calm = after < 0 ? gather * (1 - hold * 0.8) : Math.max(0, 0.5 - after / 8)
    stream(air, { count: 130, salt: 21, pace: 0.62, strength: calm }, ({ age, luck, index }) => {
      const px = x + (luck(0) - 0.5) * (half + 48) * 2 * (1 - age * 0.4) + Math.sin(age * 9 + index) * 4
      dot(ctx, px, y + 6 - age * (tall + 60), luck(1) > 0.85 && age < 0.4 ? 3 : luck(1) > 0.5 && age < 0.6 ? 2 : 1, HEAT[Math.floor(age * 3.99)]!)
    })
    burst(air, { count: 100, salt: 23, speed: 240, fall: 300, lasts: 1.5, up: 1.3 }, ({ x: px, y: py, age, turn, rests }) => {
      const ink = HEAT[Math.min(3, Math.floor(age * 4))]!
      if (!rests && age < 0.5) bar(ctx, [px, py], [px - Math.cos(turn) * 4, py + 3], ink)
      else dot(ctx, px, py, 1, ink)
    })
    if (after > 0 && after < 1.4) hoop(air, x, y + 2, 30 + after * 26, '#7a2018', { alpha: 0.5 - after * 0.35, size: 2 })
  },
}
