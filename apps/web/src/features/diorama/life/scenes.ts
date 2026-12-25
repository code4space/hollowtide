import { bayer, chance, css, makeSheet, rgb, type Rgb } from '../canvas'
import { drawHalo } from '../light'
import { toView } from '../view'
import { dot, loop, twinkle, type Draw } from './swarms'

export const glints: Draw<'glints'> = (ctx, { color, area: [x0, y0, x1, y1], count, plane }, view, time) => {
  for (let i = 0; i < count; i++) {
    const lap = time / (2.2 + chance(i, 3) * 2.4) + chance(i, 4)
    const spot = i + Math.floor(lap) * 13
    const light = Math.sin(Math.min(1, (lap % 1) * 2) * Math.PI)
    const [x, y] = toView(view, plane, x0 + chance(spot, 1) * (x1 - x0), y0 + chance(spot, 2) * (y1 - y0))
    twinkle(ctx, Math.round(x), Math.round(y), color, light, true)
  }
}

// Two of them, never far apart
export const butterflies: Draw<'butterflies'> = (ctx, { colors, area: [x0, y0, x1, y1] }, { left, top }, time) => {
  colors.forEach((color, i) => {
    const t = time * 0.34 + i * 0.7
    const x = Math.round((x0 + x1) / 2 + Math.sin(t) * (x1 - x0) * 0.5 + Math.sin(t * 5.3) * 5 - left)
    const y = Math.round((y0 + y1) / 2 + Math.sin(t * 1.7 + 1) * (y1 - y0) * 0.5 + Math.sin(t * 9) * 3 - top)
    const open = Math.sin(time * 11 + i * 2) > 0
    ctx.fillStyle = css(color)
    for (const side of [-1, 1]) {
      dot(ctx, x + (side > 0 ? 1 : open ? -2 : -1), y - 2, open ? 2 : 1, 2)
      dot(ctx, x + side, y, 1, 2)
    }
    ctx.fillStyle = css(rgb('#4a2f42'))
    dot(ctx, x, y - 1, 1, 3)
  })
}

export const gulls: Draw<'gulls'> = (ctx, { color, tip, area: [x0, y0, x1, y1] }, { left, top }, time) => {
  for (let i = 0; i < 3; i++) {
    const x = Math.round(x0 - 20 + loop(time * 7 + i * 13 + 90, x1 - x0 + 160) - left)
    const y = Math.round(y0 + (y1 - y0) * (0.4 + i * 0.2) + Math.sin(time * 0.5 + i) * 5 - top)
    const beat = Math.floor(time * 3 + i) % 6
    const wing = beat < 1 ? -1 : beat < 2 ? 1 : 0
    ctx.fillStyle = css(color)
    dot(ctx, x - 2, y - wing)
    dot(ctx, x - 1, y - (wing === 1 ? 0 : wing))
    dot(ctx, x, y)
    dot(ctx, x + 1, y - (wing === 1 ? 0 : wing))
    ctx.fillStyle = css(tip)
    dot(ctx, x + 2, y - wing)
    dot(ctx, x - 3, y - wing)
  }
}

const KITE = ['....a....', '...aab...', '..aaabb..', '.aaaabbb.', 'aaaaabbbb', '.bbbbaaa.', '..bbbaa..', '...bba...', '....b....']
export const kites: Draw<'kites'> = (ctx, { at }, { left, top, height }, time) => {
  at.forEach(([kx, ky, cloth, stripe], i) => {
    const x = Math.round(kx - left + Math.sin(time * 0.6 + i * 2) * 8)
    const y = Math.round(ky - top + Math.sin(time * 0.9 + i * 3) * 5)
    ctx.fillStyle = 'rgba(60,70,120,0.4)'
    for (let s = 0; y + 8 + s * 2 < Math.min(height, 156 - top); s++) dot(ctx, x + 4 - s * 0.62 + Math.sin(s / 12) * 3, y + 8 + s * 2)
    KITE.forEach((row, dy) => [...row].forEach((letter, dx) => {
      if (letter === '.') return
      ctx.fillStyle = letter === 'a' ? cloth : stripe
      dot(ctx, x + dx, y + dy)
    }))
    for (let s = 0; s < 15; s++) {
      ctx.fillStyle = s % 4 < 2 ? cloth : stripe
      dot(ctx, x + 5 + s * 0.9 + Math.sin(time * 4 + s * 0.7 + i) * 1.6, y + 9 + s)
    }
  })
}

export const flow: Draw<'flow'> = (ctx, { color, path, count }, { left, top }, time) => {
  ctx.fillStyle = css(color)
  for (let i = 0; i < count; i++) {
    const at = loop(i / count + time * 0.05, 1) * (path.length - 1)
    const [a, b] = [path[Math.floor(at)]!, path[Math.floor(at) + 1]!]
    dot(ctx, a[0] + (b[0] - a[0]) * (at % 1) - left, a[1] + (b[1] - a[1]) * (at % 1) - top + (chance(i, 2) - 0.5) * 3, 2 + Math.floor(at), 1)
  }
}

const RISE = 26
export const bubbles: Draw<'bubbles'> = (ctx, { color, edge, pools, long = RISE }, { left, top }, time) => {
  pools.forEach(([x, y, rx, ry], p) => {
    for (let i = 0; i < 5; i++) {
      const lap = time / (2.8 + chance(i, p) * 2.6) + chance(i, p + 4)
      const [t, spot] = [lap % 1, i + Math.floor(lap) * 11 + p * 100]
      const [bx, by] = [Math.round(x + (chance(spot, 1) - 0.5) * 2 * rx - left + Math.sin(t * 9 + i) * 1.4), Math.round(y + (chance(spot, 2) - 0.5) * 2 * ry - top - Math.max(0, t - 0.3) * long)]
      const size = t < 0.15 ? 1 : t < 0.3 ? 2 : 3
      ctx.fillStyle = css(edge)
      if (t > 0.94) for (const [dx, dy] of [[-2, -1], [3, -1], [-1, 2], [2, 2]] as const) dot(ctx, bx + dx, by + dy)
      else {
        dot(ctx, bx, by, size, size)
        ctx.fillStyle = css(color)
        dot(ctx, bx, by, Math.max(1, size - 1), 1)
      }
    }
  })
}

const LONG = 256
const strips = new Map<string, HTMLCanvasElement>()
const smooth = (x: number, salt: number, period: number) => {
  const [low, t] = [Math.floor(x), x % 1]
  const [a, b] = [chance(low % period, salt), chance((low + 1) % period, salt)]
  return a + (b - a) * t * t * (3 - 2 * t)
}
// One torn sheet of mist that meets its own beginning
function mist(color: Rgb, thick: number) {
  const key = `${color.join()} ${thick}`
  const known = strips.get(key)
  if (known) return known
  const { canvas, ctx } = makeSheet(LONG, thick * 2)
  ctx.fillStyle = css(color)
  for (let y = 0; y < thick * 2; y++) for (let x = 0; x < LONG; x++) {
    const body = 1 - Math.abs(y - thick) / thick
    const veil = smooth(x / 32, Math.floor(y / 5), 8) * 0.6 + smooth(x / 12.8, Math.floor(y / 3) + 40, 20) * 0.4
    const deep = veil + body * 0.7 - 0.72
    if (deep > 0) {
      ctx.globalAlpha = deep + (bayer(x, y) - 0.5) * 0.14 > 0.2 ? 0.95 : 0.5
      ctx.fillRect(x, y, 1, 1)
    }
  }
  strips.set(key, canvas)
  return canvas
}
export const fog: Draw<'fog'> = (ctx, { color, y, thick, power }, { left, top, width }, time) => {
  const strip = mist(color, thick)
  for (const [pace, lift, share] of [[2.4, 0, 1], [-1.5, 3, 0.6]] as const) {
    ctx.globalAlpha = power * share
    for (let x = -loop(left + time * pace + lift * 40, LONG); x < width; x += LONG) ctx.drawImage(strip, Math.round(x), y - thick + lift - top)
  }
  ctx.globalAlpha = 1
}

export const veil: Draw<'veil'> = (ctx, { color, area: [, y0, , y1], power }, { left, top, width }, time) => {
  ctx.globalCompositeOperation = 'lighter'
  for (let x = 0; x < width; x += 3) {
    const wave = Math.sin((x + left) / 23 + time * 0.35) + Math.sin((x + left) / 11 - time * 0.22) * 0.7
    if (wave < 0.5) continue
    ctx.fillStyle = css(color, Math.round((wave - 0.5) * 4) / 4 * power * 0.5)
    const drop = Math.round(Math.sin((x + left) / 38 + 1) * 10)
    ctx.fillRect(x, y0 + drop - top, 3, y1 - y0)
  }
  ctx.globalCompositeOperation = 'source-over'
}

// Slow light inside the clouds, never a flash
export const swells: Draw<'swells'> = (ctx, { color, at }, view, time) => {
  at.forEach(([x, y, radius], i) => {
    const light = Math.max(0, Math.sin(time * 0.7 + i * 2.1)) ** 5
    drawHalo(ctx, ...toView(view, 'back', x, y), radius, color, light * 0.5)
  })
}

export const arcs: Draw<'arcs'> = (ctx, { color, glow, at }, view, time) => {
  at.forEach(([x, y, plane], i) => {
    const lap = time / 1.9 + i * 0.5
    if (lap % 1 > 0.22) return
    const jump = Math.floor(lap * 9)
    let [px, py] = toView(view, plane, x, y)
    drawHalo(ctx, px, py, 14, glow, 0.4)
    ctx.fillStyle = css(color)
    const way = chance(jump, i) * Math.PI * 2
    for (let s = 0; s < 9; s++) {
      px += Math.cos(way) * 1.6 + (chance(jump + s, 5) - 0.5) * 3
      py += Math.sin(way) * 1.3 + (chance(jump + s, 7) - 0.5) * 3
      dot(ctx, px, py)
    }
  })
}

export const wisps: Draw<'wisps'> = (ctx, { color, at }, { left, top }, time) => {
  at.forEach(([wx, wy], i) => {
    const [x, y] = [wx - left + Math.sin(time * 0.4 + i * 2) * 12, wy - top + Math.sin(time * 0.7 + i) * 6]
    drawHalo(ctx, x, y, 12, color, 0.4 + Math.sin(time * 1.4 + i * 3) * 0.16)
    ctx.fillStyle = css([240, 255, 248])
    dot(ctx, x, y, 2, 2)
  })
}
