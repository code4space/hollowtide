import { hex, type RGB } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { bayer } from '../../scenes/kit/color.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import type { Giant, Pose } from '../giant.ts'
import { count, mix, TAU } from '../kit.ts'

export const BUBBLE = { width: 184, height: 192, zoom: 30, centerX: 92, baseline: 172 }
// Middle of the glass, and where a friend floats in it
const [CX, CY, R] = [92, 88, 66]
const SEAT = 30

interface Look {
  t: number
  // Share of its whole size
  size: number
  // 0 fresh from the fire, 1 hard and white
  cold: number
  // Cracks from top to bottom, 0 to 1
  cracked: number
  // Pushed in from the left
  dent: number
}
const FRESH: Look = { t: 0, size: 1, cold: 0, cracked: 0, dent: 0 }

const INK = hex('#3a1426')
const INK_COLD = hex('#1d2f5c')
const WARM = ['#ff7a34', '#ffa84a', '#ffd67a', '#fff4cc'].map(hex)
const COOL = ['#6fa6dc', '#a4d2f2', '#d4f0ff', '#ffffff'].map(hex)
const FILM = ['#ffc4dc', '#e2c4ff', '#bfe6ff', '#c8ffe4', '#fff4bc'].map(hex)

// Edge of the wobbling glass in one direction
function edgeAt(turn: number, { t, cold, dent }: Look) {
  const soft = 1 - cold * 0.85
  const wobble = Math.sin(turn * 2 + t * TAU) * 0.022 + Math.sin(turn * 3 - t * TAU) * 0.014
  // It still hangs a little
  const sag = Math.max(0, Math.sin(turn)) ** 3 * 0.03
  const push = dent * 0.2 * Math.max(0, Math.cos(turn - Math.PI * 0.94)) ** 6
  return 1 + (wobble + sag) * soft - push
}

const crackAt = (x: number, y: number, cracked: number) => count(5).some((i) => {
  const home = [-0.08, 0.36, -0.46, 0.66, -0.74][i]!
  if (i / 5 >= cracked) return false
  const bend = (noise(y * 4 + i * 9, i, 5) - 0.5) * 0.42 + (noise(y * 13 + i * 5, i, 8) - 0.5) * 0.14
  return Math.abs(x - home * (1 - y * y * 0.4) - bend) < 0.016 && y > -0.95 + i * 0.12 && y < mix(-0.3, 0.98, cracked)
})

// Ferns of ice that grow from the rim
const frostAt = (x: number, y: number, far: number, cold: number) => {
  const turn = Math.atan2(y, x)
  const fern = fbm(turn * 5 + 20, far * 3 + 4, 14) * 0.7 + Math.abs(Math.sin(turn * 17 + Math.sin(far * 24) * 1.4)) * 0.3
  return far > mix(1.2, 0.5, cold) + fern * 0.42
}

export function drawBubble(picture: Canvas, cx: number, cy: number, radius: number, look: Look) {
  const { cold, cracked, t, size } = look
  const r = radius * size
  const inks = cold > 0.5 ? COOL : WARM
  const put = (x: number, y: number, ink: RGB, share: number) => picture.set(x, y, ink, Math.round(share * 255))
  for (let py = Math.floor(cy - r * 1.3); py <= cy + r * 1.3; py++) for (let px = Math.floor(cx - r * 1.3); px <= cx + r * 1.3; px++) {
    const [x, y] = [(px + 0.5 - cx) / r, (py + 0.5 - cy) / r]
    const turn = Math.atan2(y, x)
    const edge = edgeAt(turn, look)
    const far = Math.hypot(x, y) / edge
    const line = 1.4 / r
    if (far > 1 + line) continue
    if (far > 1) { put(px, py, cold > 0.5 ? INK_COLD : INK, 1); continue }
    if (cracked && crackAt(x, y, cracked)) { put(px, py, inks[3]!, 1); continue }
    const dots = bayer(px, py)
    // Light on it: a window, and its echo below
    const shine = (far > 0.72 && far < 0.84 && turn > -2.72 && turn < -1.95 && Math.abs(turn + 2.34) > 0.04) || (far > 0.7 && far < 0.8 && turn < -2.86) || (far > 0.84 && far < 0.89 && turn > 0.42 && turn < 1.12)
    if (shine) { put(px, py, inks[3]!, 0.95); continue }
    if (cold && frostAt(x, y, far, cold)) { put(px, py, dots > 0.6 ? COOL[3]! : dots > 0.25 ? COOL[2]! : COOL[1]!, far > 0.86 ? 0.95 : 0.72); continue }
    if (far > 0.955) { put(px, py, inks[y < -0.2 ? 2 : 1]!, 1); continue }
    if (far > 0.88) { put(px, py, inks[y > 0.35 && !cold ? 1 : 0]!, far > 0.92 || dots > 0.5 ? 0.82 : 0.55); continue }
    const film = far * 5 + (noise(x * 2 + 9 + Math.cos(t * TAU) * 0.3, y * 2 + 9 + Math.sin(t * TAU) * 0.3, 6) - 0.5) * 4
    const ring = far + (dots - 0.5) * 0.1
    if (ring > 0.7) { put(px, py, cold ? COOL[0]! : FILM[Math.floor(film + 20) % FILM.length]!, 0.42); continue }
    put(px, py, cold ? COOL[1]! : WARM[1]!, ring > 0.5 ? 0.26 : 0.14 + cold * 0.1)
  }
  // Where it came off the pipe
  const [nx, ny] = [cx + r * 0.16, cy - r * edgeAt(-Math.PI / 2, look)]
  const knob = Math.max(1, r * 0.085)
  for (let py = Math.floor(ny - knob * 2.4); py <= ny + 1; py++) for (let px = Math.floor(nx - knob * 2); px <= nx + knob * 2; px++) {
    const up = (ny - py) / (knob * 2.2)
    const wide = knob * (0.75 + Math.max(0, up - 0.4) * 1.1)
    const off = Math.abs(px + 0.5 - nx)
    if (up > 1 || off > wide + 1) continue
    put(px, py, off > wide || up > 0.88 ? (cold > 0.5 ? INK_COLD : INK) : inks[off < wide * 0.4 ? 3 : 2]!, 1)
  }
}

// Splinters on their way out
function shatter(picture: Canvas, share: number, cold: boolean) {
  const next = random('splinters')
  const inks = cold ? COOL : WARM
  for (const i of count(46)) {
    const turn = (i / 46) * TAU + next() * 0.2
    const far = R * mix(0.72 + next() * 0.3, 1.02 + next() * 0.24, share)
    const [x, y] = [CX + Math.cos(turn) * far, CY + Math.sin(turn) * far * 0.96 + share * share * 26]
    const [long, wide, spin] = [(5 + next() * 9) * (1 - share * 0.5), (2 + next() * 3) * (1 - share * 0.4), next() * 3 + share * 3]
    const [cos, sin] = [Math.cos(spin), Math.sin(spin)]
    const ink = inks[1 + (i % 3)]!
    const reach = Math.ceil(long + 2)
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const [u, v] = [Math.abs(dx * cos + dy * sin) / long, Math.abs(-dx * sin + dy * cos) / wide]
      if (u + v < 1) picture.set(Math.round(x + dx), Math.round(y + dy), ink, 255)
      else if (u + v < 1.35 && !picture.get(Math.round(x + dx), Math.round(y + dy))[3]) picture.set(Math.round(x + dx), Math.round(y + dy), cold ? INK_COLD : INK, 255)
    }
  }
}

const zoom = BUBBLE.zoom
const seat = () => ({ seat: [0, (BUBBLE.baseline - CY - SEAT) / zoom / Math.cos((9 / 360) * TAU), 0] as [number, number, number] })
const glass = (look: Partial<Look>) => (): Pose => ({ spots: seat(), finish: (picture) => drawBubble(picture, CX, CY, R, { ...FRESH, ...look }) })
const pieces = (share: number, cold: boolean) => (): Pose => ({ spots: seat(), finish: (picture) => shatter(picture, share, cold) })
const loop = (name: string, frames: number, look: (t: number) => Partial<Look>) => count(frames).map((i) => [`${name}${i}`, glass({ t: i / frames, ...look(i / frames) })] as const)

export const bubbleFrames: Giant['frames'] = Object.fromEntries([
  ...loop('idle', 6, () => ({})),
  ...[0.2, 0.46, 0.78, 1.08].map((size, i) => [`grow${i}`, glass({ size, t: i / 4 })] as const),
  // It has stopped glowing
  ...loop('cool', 4, (t) => ({ cold: 0.62 + Math.sin(t * TAU) * 0.05 })),
  ['clench', glass({ cold: 1, size: 0.94, cracked: 0.2 })], ['snap', glass({ cold: 1, size: 0.9, cracked: 1 })],
  ['hurt', glass({ dent: 1, cracked: 0.3 })], ['hurtcold', glass({ dent: 0.3, cold: 0.62, cracked: 0.6 })],
  ...[0.1, 0.45, 0.85].map((share, i) => [`burst${i}`, pieces(share, false)] as const), ...[0.1, 0.45, 0.85].map((share, i) => [`ice${i}`, pieces(share, true)] as const),
  ['none', () => ({ spots: seat() })],
])

// Small enough for the turn strip, with the fire it was blown from
export const bubbleFace = (): Pose => ({
  finish: (picture) => {
    const { width } = picture
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
      const [dx, dy] = [(x + 0.5) / width - 0.5, (y + 0.5) / width - 0.54]
      const far = Math.hypot(dx, dy) * 2 + (bayer(x, y) - 0.5) * 0.1
      if (far < 0.62) picture.set(x, y, far < 0.2 ? WARM[2]! : far < 0.4 ? WARM[1]! : WARM[0]!, far < 0.4 ? 235 : 170)
    }
    const inside = new Map<string, readonly [number, number, number, number]>()
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) inside.set(`${x} ${y}`, picture.get(x, y))
    drawBubble(picture, width / 2, width * 0.54, width * 0.42, FRESH)
    // The glow shines through the glass
    for (const [key, [r, g, b, a]] of inside) {
      const [x, y] = key.split(' ').map(Number) as [number, number]
      const over = picture.get(x, y)
      if (!a || over[3] > 200) continue
      const share = over[3] / 255
      picture.set(x, y, [r, g, b].map((c, i) => Math.round(c + (over[i]! - c) * share)), Math.max(a, over[3]))
    }
  },
})
