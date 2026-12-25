import { chance, css, type Ctx, type Rgb } from '../canvas'
import type { View } from '../view'
import type { Area, Life } from './kinds'

// Everything here is a plain function of time, so a still picture is complete too
type Of<K extends Life['kind']> = Life extends infer L ? (L extends Life ? (K extends L['kind'] ? L : never) : never) : never
export type Draw<K extends Life['kind']> = (ctx: Ctx, life: Of<K>, view: View, time: number) => void

export const loop = (value: number, size: number) => ((value % size) + size) % size
export const dot = (ctx: Ctx, x: number, y: number, width = 1, height = 1) => ctx.fillRect(Math.round(x), Math.round(y), width, height)

// Falls or rises through an area and comes back on the other side
function travel([left, top, right, bottom]: Area, i: number, time: number, down: number, across: number) {
  const speed = 0.7 + chance(i, 3) * 0.6
  const high = bottom - top
  const y = loop(chance(i, 1) * high + time * down * speed, high)
  return { x: left + loop(chance(i, 2) * (right - left) + time * across * speed, right - left), y: top + y, share: y / high }
}

export const snow: Draw<'snow'> = (ctx, { color, count, area, size }, { left, top }, time) => {
  ctx.fillStyle = css(color, size === 1 ? 0.85 : 0.95)
  for (let i = 0; i < count; i++) {
    const { x, y } = travel(area, i, time, 11 * size, 5 * size)
    dot(ctx, x - left + Math.sin(time * 0.9 + i) * 4, y - top, size, size)
  }
}

export const petals: Draw<'petals'> = (ctx, { colors, count, area }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const { x, y, share } = travel(area, i, time, 9, -5)
    const turn = Math.sin(time * 1.8 + i * 2)
    ctx.fillStyle = css(colors[i % colors.length]!, share > 0.94 ? 0.5 : 1)
    const flat = turn > 0.3
    dot(ctx, x - left + turn * 7, y - top, flat ? 3 : turn < -0.4 ? 1 : 2, flat ? 1 : 2)
  }
}

export const embers: Draw<'embers'> = (ctx, { colors, count, area }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const { x, y, share } = travel(area, i, time, -17, 4)
    const age = 1 - share
    if (age > 0.75 && chance(i, 8) > 0.4 && Math.sin(time * 7 + i) > 0) continue
    ctx.fillStyle = css(colors[Math.min(colors.length - 1, Math.floor((age + chance(i, 5) * 0.2) * colors.length))]!)
    dot(ctx, x - left + Math.sin(time * 1.6 + i * 3) * 5, y - top, chance(i, 7) > 0.72 && age < 0.5 ? 2 : 1, 1)
  }
}

export const motes: Draw<'motes'> = (ctx, { color, count, area: [x0, y0, x1, y1] }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const light = Math.sin(time * (0.5 + chance(i, 4) * 0.6) + i * 2.1)
    if (light < 0.05) continue
    ctx.fillStyle = css(color, light > 0.7 ? 0.95 : light > 0.35 ? 0.6 : 0.3)
    dot(ctx, x0 + chance(i, 1) * (x1 - x0) - left + Math.sin(time * 0.21 + i) * 9, y0 + chance(i, 2) * (y1 - y0) - top + Math.cos(time * 0.27 + i * 1.7) * 7)
  }
}

export const seeds: Draw<'seeds'> = (ctx, { color, count, area }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const { x, y } = travel(area, i, time, 3, 26)
    const [px, py] = [x - left, y - top + Math.sin(time * 1.3 + i) * 6]
    ctx.fillStyle = css(color)
    dot(ctx, px, py)
    ctx.fillStyle = css(color, 0.55)
    for (const [dx, dy] of [[-1, -1], [1, -1], [0, -2]] as const) dot(ctx, Math.round(px) + dx, Math.round(py) + dy)
  }
}

export const gusts: Draw<'gusts'> = (ctx, { color, count, area: [x0, y0, x1, y1] }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const pace = 9 + chance(i, 2) * 6
    const lap = (time + chance(i, 1) * pace) / pace
    const [turn, t] = [Math.floor(lap), (lap % 1) * 4]
    if (t > 1) continue
    const y = y0 + chance(i * 31 + turn, 5) * (y1 - y0) - top
    const head = x0 - 60 + t * (x1 - x0 + 120) - left
    const long = 26 + chance(i, 6) * 30
    for (let d = 0; d < long; d++) {
      ctx.fillStyle = css(color, 0.5 * Math.sin((d / long) * Math.PI))
      dot(ctx, head - d, y + Math.sin((head - d) / 17 + i) * 2)
    }
  }
}

export const rain: Draw<'rain'> = (ctx, { color, count, area }, { left, top }, time) => {
  ctx.fillStyle = css(color, 0.42)
  for (let i = 0; i < count; i++) {
    const { x, y } = travel(area, i, time, 230, -60)
    for (let d = 0; d < 6; d++) dot(ctx, x - left - Math.floor(d / 4), y - top + d)
  }
}

export function twinkle(ctx: Ctx, x: number, y: number, color: Rgb, light: number, flat: boolean) {
  if (light <= 0) return
  const reach = light > 0.85 ? 2 : light > 0.5 ? 1 : 0
  ctx.fillStyle = css(color, 0.5 + light * 0.5)
  dot(ctx, x - reach, y, reach * 2 + 1, 1)
  if (!flat && reach) dot(ctx, x, y - reach, 1, reach * 2 + 1)
}

export const sparkles: Draw<'sparkles'> = (ctx, { color, count, area: [x0, y0, x1, y1] }, { left, top }, time) => {
  for (let i = 0; i < count; i++) {
    const lap = time / (2.6 + chance(i, 3) * 2) + chance(i, 4)
    const turn = Math.floor(lap)
    const light = Math.sin(Math.min(1, (lap % 1) * 2.6) * Math.PI)
    twinkle(ctx, Math.round(x0 + chance(i + turn * 17, 1) * (x1 - x0) - left), Math.round(y0 + chance(i + turn * 17, 2) * (y1 - y0) - top), color, light, false)
  }
}

