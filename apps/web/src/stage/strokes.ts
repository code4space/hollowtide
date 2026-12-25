import { chance, type Ctx } from './canvas'

const TURN = Math.PI * 2

// One instant of an arrival, every share from 0 to 1
export interface Beat {
  // Seconds of the whole show
  t: number
  // The element comes together, the body turns to light, it closes, it holds its breath
  gather: number
  light: number
  swap: number
  hold: number
  lift: number
  // Seconds since the last blow and since the landing, negative before
  since: number
  after: number
}
// Everything a look needs to paint one instant
export interface Air {
  ctx: Ctx
  width: number
  height: number
  // The ground below the driftkin
  x: number
  y: number
  // Half the width and the height of the body
  half: number
  tall: number
  moment: Beat
  // 1 on large screens, less on phones
  plenty: number
  // The body is a shape in front of the backdrop
  inside?: boolean
  // Nothing large may stand before the body
  bare?: boolean
}
export type Ink = string

export const dot = (ctx: Ctx, x: number, y: number, size: number, ink: Ink) => {
  ctx.fillStyle = ink
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size)
}

const patterns = new Map<string, HTMLCanvasElement>()
// Small drawings from rows of letters, kept as sheets
export function stamp(ctx: Ctx, rows: readonly string[], colors: Readonly<Record<string, Ink>>, x: number, y: number, flip = false) {
  const key = rows.join('/') + Object.values(colors).join()
  let sheet = patterns.get(key)
  if (!sheet) {
    sheet = document.createElement('canvas')
    sheet.width = rows[0]!.length
    sheet.height = rows.length
    const pen = sheet.getContext('2d')!
    rows.forEach((row, py) => [...row].forEach((letter, px) => {
      const ink = colors[letter]
      if (ink) dot(pen, px + 0.5, py + 0.5, 1, ink)
    }))
    patterns.set(key, sheet)
  }
  const [left, top] = [Math.round(x - sheet.width / 2), Math.round(y - sheet.height / 2)]
  if (!flip) return ctx.drawImage(sheet, left, top)
  ctx.save()
  ctx.translate(left + sheet.width, top)
  ctx.scale(-1, 1)
  ctx.drawImage(sheet, 0, 0)
  ctx.restore()
}

export function bar(ctx: Ctx, from: readonly [number, number], to: readonly [number, number], ink: Ink, size = 1) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]))))
  ctx.fillStyle = ink
  for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(from[0] + ((to[0] - from[0]) * i) / steps - size / 2), Math.round(from[1] + ((to[1] - from[1]) * i) / steps - size / 2), size, size)
}

interface Stream {
  count: number
  salt: number
  // Lives per second
  pace: number
  // From where it starts to be there, and until when
  strength: number
}
export interface Mote { index: number; age: number; luck: (salt: number) => number }
// Things that are born, live and go, always the same way
export function stream({ moment: { t }, plenty }: Air, { count, salt, pace, strength }: Stream, each: (mote: Mote) => void) {
  const alive = Math.round(count * plenty)
  for (let index = 0; index < alive; index++) {
    if (chance(index, salt) > strength) continue
    const run = t * pace * (0.75 + chance(index, salt + 1) * 0.5) + chance(index, salt + 2)
    const life = Math.floor(run)
    each({ index, age: run - life, luck: (extra) => chance(index * 31 + life, salt + 3 + extra) })
  }
}

interface Burst { count: number; salt: number; speed: number; fall: number; lasts: number; up?: number }
export interface Shard { index: number; x: number; y: number; age: number; turn: number; luck: number; rests: boolean }
// Thrown from the landing, falls back to the ground
export function burst({ moment: { after }, plenty, x, y, tall }: Air, { count, salt, speed, fall, lasts, up = 1 }: Burst, each: (shard: Shard) => void) {
  if (after < 0 || after > lasts) return
  const many = Math.round(count * plenty)
  for (let index = 0; index < many; index++) {
    const own = chance(index, salt)
    const angle = (index / many + own * 0.08) * TURN
    const force = speed * (0.45 + chance(index, salt + 1) * 0.75)
    const long = lasts * (0.6 + chance(index, salt + 2) * 0.4)
    if (after > long) continue
    const ground = y + (chance(index, salt + 3) - 0.35) * 16
    const start = y - tall * (0.25 + chance(index, salt + 4) * 0.5)
    const flying = start + (Math.sin(angle) * force * 0.5 - force * 0.55 * up) * after + (fall * after * after) / 2
    const rests = flying > ground
    const drag = (1 - Math.exp(-after * 2.4)) / 2.4
    each({ index, x: x + Math.cos(angle) * force * drag * 1.5, y: Math.min(flying, ground), age: after / long, turn: angle, luck: own, rests })
  }
}

export interface Coil { turns: number; radius: (share: number) => number; high: number; spin: number; from?: number; to?: number }
// A ribbon wound around the body. Its back half belongs behind it
export function coil({ x, y }: Air, { turns, radius, high, spin, from = 0, to = 1 }: Coil, front: boolean, each: (px: number, py: number, share: number, angle: number) => void) {
  // Close enough to leave no gaps
  const steps = Math.ceil(turns * TURN * Math.max(radius(0.5), radius(1)) * 1.15)
  for (let i = Math.floor(from * steps); i <= Math.min(steps, to * steps); i++) {
    const share = i / steps
    const angle = share * turns * TURN + spin
    if (Math.sin(angle) >= 0 !== front) continue
    const reach = radius(share)
    each(x + Math.cos(angle) * reach, y - share * high + Math.sin(angle) * reach * 0.26, share, angle)
  }
}

// A flat ring on the ground, front or back half or both
export function hoop({ ctx }: Pick<Air, 'ctx'>, x: number, y: number, reach: number, ink: Ink, { flat = 0.28, size = 1, alpha = 1, side }: { flat?: number; size?: number; alpha?: number; side?: 'front' | 'back' } = {}) {
  if (alpha <= 0.03 || reach < 1) return
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.fillStyle = ink
  const steps = Math.ceil(reach * 5)
  let last = ''
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * TURN
    if (side && (Math.sin(angle) >= 0 ? 'front' : 'back') !== side) continue
    const [px, py] = [Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach * flat)]
    const key = `${px} ${py}`
    if (key !== last) ctx.fillRect(px, py, size, size)
    last = key
  }
  ctx.globalAlpha = 1
}

// The blow of the landing runs outwards
export function shockwave(air: Air, colors: readonly Ink[], reach: number, side: 'front' | 'back') {
  const { after } = air.moment
  colors.forEach((ink, index) => {
    const share = (after - index * 0.09) / 0.75
    if (share <= 0 || share >= 1) return
    const wide = (1 - (1 - share) ** 3) * reach * (1 - index * 0.16)
    hoop(air, air.x, air.y + 2, wide, ink, { side, size: share < 0.3 ? 3 : share < 0.65 ? 2 : 1, alpha: 1 - share ** 2 })
  })
}

export { chance, TURN }
