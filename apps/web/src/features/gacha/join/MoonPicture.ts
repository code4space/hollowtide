import { bayer, chance, clamp, during, glide, makeSheet, pack, paintPixels, rgbOf, type RGB, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { bar, dot, shockwave, TURN } from '../../../stage/strokes'
import { drawMirror } from '../scene/Night'
import { css, lifted } from '../scene/tierLight'
import { CRACKS, MOON } from './joinScript'
import { airOf, fill, mix, paintFlash, paintGuest, type Instant, type Picture } from './picture'

const [HIGH, LOW]: [RGB, RGB] = [rgbOf('#0a0820'), rgbOf('#4a2f66')]
const [PALE, GREY, WARM]: [RGB, RGB, RGB] = [rgbOf('#fff6dc'), rgbOf('#c9b8c8'), rgbOf('#ffd9a0')]
const CRATERS = [[-0.35, -0.3, 0.2], [0.28, -0.42, 0.13], [0.42, 0.18, 0.24], [-0.12, 0.3, 0.16], [-0.55, 0.22, 0.11], [0.06, -0.06, 0.09], [0.1, 0.62, 0.12]] as const
// Dots of one shard
const PIECE = 11
const GLITTER = 60

function moonOf(radius: number): Sheet {
  const sheet = makeSheet(radius * 2, radius * 2)
  paintPixels(sheet, (px, py) => {
    const [mx, my] = [(px - radius + 0.5) / radius, (py - radius + 0.5) / radius]
    const far = Math.hypot(mx, my)
    if (far > 1) return 0
    const pits = CRATERS.reduce((sum, [cx, cy, size]) => sum + clamp(1 - Math.hypot(mx - cx, my - cy) / size) * 1.4, 0)
    const shade = clamp(pits * 0.7 + clamp(far - 0.72) * 1.4 + clamp(mx + my) * 0.2)
    const step = Math.floor(shade * 4 + bayer(px, py) * 0.9) / 4
    return pack(mix(mix(PALE, WARM, clamp(my * 0.5 + 0.2)), GREY, Math.min(1, step)).map(Math.round) as unknown as RGB)
  })
  return sheet
}

const branches = (radius: number) => Array.from({ length: 9 }, (_, i): Spot[] => {
  const angle = (i / 9) * TURN + chance(i, 3) * 0.5
  let [bx, by] = [0, 0]
  return [[0, 0], ...Array.from({ length: 6 }, (_step, k): Spot => {
    const turn = angle + (chance(i * 7 + k, 4) - 0.5) * 1.1
    ;[bx, by] = [bx + Math.cos(turn) * (radius / 5.4), by + Math.sin(turn) * (radius / 5.4)]
    return [bx, by]
  })]
})

// Tier 7: a shadow play before the largest moon there is. Then the moon breaks, and there is colour
export function moonPicture({ guest, view, booth }: Pick<Instant, 'guest' | 'view' | 'booth'>): Picture {
  const { width, height } = view
  const { x, y } = booth
  const horizon = y + 6
  const radius = Math.round(Math.min(booth.width * 0.46, booth.height * 0.36, 66))
  const [cx, cy] = [x, y - Math.max(34, radius * 0.72)]
  const moon = moonOf(radius)
  const cracks = branches(radius)
  const sky = makeSheet(width, height)
  paintPixels(sky, (px, py) => pack(mix(HIGH, LOW, Math.min(1, Math.floor(clamp(py / horizon) ** 2 * 7 + bayer(px, py) * 0.9) / 7)).map(Math.round) as unknown as RGB))
  const { halo, waves: { inks, reach } } = LOOKS[guest.elements[0]!]

  const pieces = [...Array((Math.ceil((radius * 2) / PIECE)) ** 2).keys()].flatMap((i) => {
    const across = Math.ceil((radius * 2) / PIECE)
    const [px, py] = [(i % across) * PIECE, Math.floor(i / across) * PIECE]
    const [dx, dy] = [px + PIECE / 2 - radius, py + PIECE / 2 - radius]
    return Math.hypot(dx, dy) < radius ? [{ px, py, dx, dy, i }] : []
  })

  const drawMoon = ({ ctx, told, time }: Instant) => {
    const rise = glide(during(told, 0, MOON.risen))
    const top = cy + (1 - rise) * (radius * 2 + 10)
    drawGlow(ctx, cx, top, radius + 46, [92, 70, 78], 0.35 + rise * 0.65)
    ctx.drawImage(moon.canvas, cx - radius, Math.round(top) - radius)
    CRACKS.forEach((from, wave) => {
      if (told < from) return
      const open = during(told, from, from + 0.05)
      cracks.filter((_, i) => i % CRACKS.length <= wave).forEach((path) => path.slice(1).forEach((spot, k) => {
        if ((k + 1) / path.length > open * (0.4 + wave * 0.3)) return
        const start = path[k]!
        bar(ctx, [cx + start[0], top + start[1]], [cx + spot[0], top + spot[1]], '#ffffff', wave === 2 ? 2 : 1)
      }))
      drawGlow(ctx, cx, top, 40 + wave * 22, [120, 110, 90], (0.4 + Math.sin(time * 30) * 0.1) * open)
    })
  }

  // The pieces find a new way around whoever broke it
  const drawPieces = ({ ctx, after, time }: Instant, front: boolean) => {
    for (const { px, py, dx, dy, i } of pieces) {
      const out = 1 - Math.exp(-after * 3.2)
      const settle = glide(during(after, 0.35, 1.9))
      const angle = (i / pieces.length) * TURN * 3 + time * 0.22
      if (settle > 0.5 && Math.sin(angle) >= 0 !== front) continue
      if (settle <= 0.5 && front) continue
      const orbit: Spot = [Math.cos(angle) * (radius + 16 + (i % 4) * 7), Math.sin(angle) * (13 + (i % 4) * 3) + 6]
      const flung: Spot = [dx * (1 + out * 1.7), dy * (1 + out * 1.7) + after * after * 14]
      const [sx, sy] = [cx + flung[0] + (orbit[0] - flung[0]) * settle, cy + flung[1] + (orbit[1] - flung[1]) * settle]
      const size = Math.max(2, Math.round(PIECE * (1 - settle * (0.45 + chance(i, 8) * 0.4))))
      ctx.drawImage(moon.canvas, px, py, PIECE, PIECE, Math.round(sx - size / 2), Math.round(sy - size / 2), size, size)
    }
  }

  // From the left, one hop after the other, and then it stands there
  const shadow = ({ ctx, told, body, time }: Instant) => {
    const walk = during(told, MOON.enters, MOON.stands)
    if (walk <= 0) return
    const left = x - booth.width / 2 - 40
    const hops = Math.abs(Math.sin(walk * Math.PI * 4))
    const poses = told > MOON.stands + 0.05 && told < CRACKS[1]
    body.draw(ctx, left + (x - left) * walk, y - (walk < 1 ? hops * 9 : 0), { lit: { ink: '#07050f', share: 1 }, flip: walk < 1, frame: poses ? (told < CRACKS[0] ? 7 : 10) : 0, tall: 1 + (walk < 1 ? hops * 0.04 : Math.sin(time * 3) * 0.01) })
  }

  // Dark hills and reeds, so the light has something to stand behind
  const shore = ({ ctx, time }: Instant) => {
    ctx.fillStyle = '#07050f'
    for (let px = 0; px < width; px += 2) {
      const edge = Math.abs(px - x) / (width / 2)
      const high = Math.round(edge * edge * 20 + Math.sin(px * 0.08) * 2)
      ctx.fillRect(px, horizon - high, 2, high + 2)
      if (px % 6 === 0 && edge > 0.3) {
        const reed = 7 + chance(px, 2) * 17
        ctx.fillRect(px + Math.round(Math.sin(time * 0.9 + px) * 1.2), horizon - high - reed, 1, reed)
        if (px % 18 === 0) ctx.fillRect(px - 1 + Math.round(Math.sin(time * 0.9 + px) * 1.2), horizon - high - reed - 1, 3, 6)
      }
    }
  }

  return {
    draw(at) {
      const { ctx, time, after, told } = at
      const landed = after >= 0
      ctx.drawImage(sky.canvas, 0, 0)
      for (let i = 0; i < 90; i++) {
        ctx.globalAlpha = 0.5 + Math.sin(time * (0.7 + chance(i, 4)) + i * 2.4) * 0.4
        dot(ctx, chance(i, 1) * width, chance(i, 2) ** 1.4 * (horizon - 10), 1, i % 5 ? '#ece2ff' : '#ffe9c0')
      }
      ctx.globalAlpha = 1
      if (landed) {
        drawGlow(ctx, cx, cy, radius + 50, [96, 84, 92], 0.9)
        drawPieces(at, false)
      } else drawMoon(at)
      shore(at)
      const air = airOf(at, 0, 0, 0.9)
      shockwave(air, inks, reach * 1.5, 'back')
      if (landed) paintGuest(at, { lit: { ink: '#07050f', share: 1 - during(after, 0.08, 0.6) }, lift: Math.sin(clamp(after / 0.4) * Math.PI) * 8 })
      else shadow(at)
      shockwave(air, inks, reach * 1.5, 'front')
      if (landed) {
        LOOKS[guest.elements[0]!].before({ ...air, bare: true, plenty: 0.6 })
        drawPieces(at, true)
      }
      drawMirror(ctx, at.glass, view, horizon + 1, 1, time)
      // A road of light over the water
      const road = landed ? 1 : glide(during(told, 0.1, MOON.risen))
      for (let i = 0; i < GLITTER; i++) {
        const row = chance(i, 11)
        ctx.globalAlpha = clamp(Math.sin(time * (1.4 + chance(i, 13) * 2) + i * 1.9)) * 0.85 * road
        ctx.fillStyle = i % 4 ? '#ffe9c4' : '#ffffff'
        ctx.fillRect(Math.round(x + (chance(i, 12) - 0.5) * (radius * 0.8 + row * 90)), Math.round(horizon + 3 + row * (height - horizon)), 3 + Math.round(row * 9), 1)
      }
      ctx.globalAlpha = 1
      paintFlash(at, '#fff6dc', 0.36)
      if (!landed && told < 0.08) fill(at, '#04040c', 1 - told / 0.08)
    },
    happen({ motes, after }, passed, dt) {
      if (passed(0)) motes.burst(cx, cy, 90, ['#ffffff', '#fff0cc', css(lifted(halo, 0.3))], { force: 170, life: 1.8, pull: 70, up: 0.2, size: 2 })
      // Light falls like rain for as long as anybody looks
      if (after > 0 && motes.random() < dt * 22) motes.add({ x: x + (motes.random() - 0.5) * booth.width * 1.4, y: cy - radius - 20 + motes.random() * 30, vx: 0, vy: 26 + motes.random() * 30, life: 2.6, size: 1, color: motes.random() < 0.3 ? css(lifted(halo, 0.4)) : '#fff0cc' })
    },
  }
}
