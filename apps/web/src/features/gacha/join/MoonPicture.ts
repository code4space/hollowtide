import { bayer, chance, clamp, during, glide, makeSheet, pack, paintPixels, rgbOf, type RGB, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { dot, shockwave, TURN } from '../../../stage/strokes'
import { drawMirror } from '../scene/Night'
import { css, lifted } from '../scene/tierLight'
import { CRACKS, MOON } from './joinScript'
import { airOf, fill, mix, paintFlash, paintGuest, type Instant, type Picture } from './picture'

const [HIGH, LOW]: [RGB, RGB] = [rgbOf('#0a0820'), rgbOf('#4a2f66')]
const [PALE, GREY, WARM]: [RGB, RGB, RGB] = [rgbOf('#fff6dc'), rgbOf('#c9b8c8'), rgbOf('#ffd9a0')]
const CRATERS = [[-0.35, -0.3, 0.2], [0.28, -0.42, 0.13], [0.42, 0.18, 0.24], [-0.12, 0.3, 0.16], [-0.55, 0.22, 0.11], [0.06, -0.06, 0.09], [0.1, 0.62, 0.12]] as const
const SHARDS = 46
const GLITTER = 60
// How far each blow opens the moon, as a share of its radius
const OPENS = [0.42, 0.74, 1.05] as const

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

// A shard and where its middle lies, from the middle of the moon
interface Shard { sheet: Sheet; x: number; y: number; i: number }

// Small ones in the middle, large ones at the rim, and the lines between them
function broken(moon: Sheet, radius: number): { shards: Shard[]; cracks: Sheet } {
  const size = radius * 2
  const seeds = Array.from({ length: SHARDS }, (_, i): Spot => {
    const [reach, angle] = [radius * ((i + 0.6) / SHARDS) ** 0.62, i * 2.399 + chance(i, 21) * 0.9]
    return [radius + Math.cos(angle) * reach, radius + Math.sin(angle) * reach]
  })
  const cracks = makeSheet(size, size)
  const boxes = seeds.map(() => ({ left: size, top: size, right: 0, low: 0 }))
  const owners = new Int16Array(size * size).fill(-1)
  paintPixels(cracks, (px, py) => {
    if (Math.hypot(px + 0.5 - radius, py + 0.5 - radius) > radius) return 0
    let [first, second, owner] = [Infinity, Infinity, 0]
    seeds.forEach(([sx, sy], i) => {
      const far = Math.hypot(px - sx, py - sy)
      if (far < first) [first, second, owner] = [far, first, i]
      else if (far < second) second = far
    })
    owners[py * size + px] = owner
    const box = boxes[owner]!
    Object.assign(box, { left: Math.min(box.left, px), top: Math.min(box.top, py), right: Math.max(box.right, px), low: Math.max(box.low, py) })
    return second - first < 1.3 ? pack([255, 255, 255]) : 0
  })
  const { data } = moon.ctx.getImageData(0, 0, size, size)
  const shards = boxes.flatMap(({ left, top, right, low }, i): Shard[] => {
    if (right < left) return []
    const sheet = makeSheet(right - left + 1, low - top + 1)
    paintPixels(sheet, (px, py) => {
      const at = (py + top) * size + px + left
      return owners[at] === i ? pack([data[at * 4]!, data[at * 4 + 1]!, data[at * 4 + 2]!]) : 0
    })
    return [{ sheet, x: (left + right) / 2 - radius, y: (top + low) / 2 - radius, i }]
  })
  return { shards, cracks }
}

// Tier 7: a shadow play before the largest moon there is. Then the moon breaks, and there is colour
export function moonPicture({ guest, view, booth }: Pick<Instant, 'guest' | 'view' | 'booth'>): Picture {
  const { width, height } = view
  const { x, y } = booth
  const horizon = y + 6
  const radius = Math.round(Math.min(booth.width * 0.46, booth.height * 0.36, 66))
  const [cx, cy] = [x, y - Math.max(34, radius * 0.72)]
  const moon = moonOf(radius)
  const { shards, cracks } = broken(moon, radius)
  const sky = makeSheet(width, height)
  paintPixels(sky, (px, py) => pack(mix(HIGH, LOW, Math.min(1, Math.floor(clamp(py / horizon) ** 2 * 7 + bayer(px, py) * 0.9) / 7)).map(Math.round) as unknown as RGB))
  const { halo, waves: { inks, reach } } = LOOKS[guest.elements[0]!]

  const drawMoon = ({ ctx, told, time }: Instant) => {
    const rise = glide(during(told, 0, MOON.risen))
    const top = cy + (1 - rise) * (radius * 2 + 10)
    drawGlow(ctx, cx, top, radius + 46, [92, 70, 78], 0.35 + rise * 0.65)
    ctx.drawImage(moon.canvas, cx - radius, Math.round(top) - radius)
    const blows = CRACKS.filter((from) => told >= from).length
    if (!blows) return
    // Every blow lets out more light than the one before
    const open = OPENS[blows - 1]! * glide(during(told, CRACKS[blows - 1]!, CRACKS[blows - 1]! + 0.04))
    const since = (OPENS[blows - 2] ?? 0) + Math.max(0, open - (OPENS[blows - 2] ?? 0))
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, top, radius * since, 0, TURN)
    ctx.clip()
    ctx.drawImage(cracks.canvas, cx - radius, Math.round(top) - radius)
    ctx.restore()
    drawGlow(ctx, cx, top, Math.round(radius * since) + 14, [120, 110, 90], 0.35 + blows * 0.15 + Math.sin(time * 30) * 0.08)
  }

  // They find a new way around whoever broke it
  const drawShards = ({ ctx, after, time }: Instant, front: boolean) => {
    for (const { sheet: { canvas }, x: dx, y: dy, i } of shards) {
      const out = 1 - Math.exp(-after * 3.2)
      const settle = glide(during(after, 0.35, 1.9))
      const angle = (i / shards.length) * TURN * 3 + time * 0.22
      if (settle > 0.5 && Math.sin(angle) >= 0 !== front) continue
      if (settle <= 0.5 && front) continue
      const orbit: Spot = [Math.cos(angle) * (radius + 16 + (i % 4) * 7), Math.sin(angle) * (13 + (i % 4) * 3) + 6]
      const force = 1.3 + chance(i, 22) * 1.5
      const flung: Spot = [dx * (1 + out * force), dy * (1 + out * force) + after * after * 14]
      const [sx, sy] = [cx + flung[0] + (orbit[0] - flung[0]) * settle, cy + flung[1] + (orbit[1] - flung[1]) * settle]
      // Thrown ones turn over and over
      const share = 1 - settle * (0.5 + chance(i, 8) * 0.3)
      const turns = Math.cos(after * (5 + chance(i, 23) * 6) * (1 - settle * 0.8) + i * Number(after > 0.1))
      const [wide, high] = [Math.max(2, Math.round(canvas.width * share * Math.max(0.25, Math.abs(turns)))), Math.max(2, Math.round(canvas.height * share))]
      ctx.drawImage(canvas, Math.round(sx - wide / 2), Math.round(sy - high / 2), wide, high)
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
        drawShards(at, false)
      } else drawMoon(at)
      shore(at)
      const air = airOf(at, 0, 0, 0.9)
      shockwave(air, inks, reach * 1.5, 'back')
      if (landed) paintGuest(at, { lit: { ink: '#07050f', share: 1 - during(after, 0.08, 0.6) }, lift: Math.sin(clamp(after / 0.4) * Math.PI) * 8 })
      else shadow(at)
      shockwave(air, inks, reach * 1.5, 'front')
      if (landed) {
        LOOKS[guest.elements[0]!].before({ ...air, bare: true, plenty: 0.6 })
        drawShards(at, true)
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
