import type { Brush, Look } from '../brush'
import { range } from '../kit'

type Ink = string | null | undefined
// A small thing for one picture, pixel by pixel, with a dark edge around it
export interface Drawing { w: number; h: number; ink: (x: number, y: number) => Ink; edge: string | null }

export const DARK = '#1b1433'
export const shaped = (w: number, h: number, ink: Drawing['ink'], edge: string | null = DARK): Drawing => ({ w, h, ink, edge })
export function mapped(rows: readonly string[], inks: Record<string, string>, edge: string | null = DARK): Drawing {
  return shaped(Math.max(...rows.map(({ length }) => length)), rows.length, (x, y) => inks[rows[y]?.[x] ?? ' '], edge)
}

// How a round thing catches the light, tones from dark to bright, u and v from -1 to 1
export function lit(tones: readonly string[], u: number, v: number) {
  const light = -u * 0.4 - v * 0.65 + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * 0.6
  return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(((light + 0.5) / 1.4) * tones.length)))]!
}

const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
function painted({ w, h, ink, edge }: Drawing) {
  if (typeof CanvasRenderingContext2D === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w + 2
  canvas.height = h + 2
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? null : ink(x, y))
  for (const y of range(h + 2)) for (const x of range(w + 2)) {
    const color = at(x - 1, y - 1) ?? (NEIGHBOURS.some(([dx, dy]) => at(x - 1 + dx, y - 1 + dy)) ? edge : null)
    if (!color) continue
    ctx.fillStyle = color
    ctx.fillRect(x, y, 1, 1)
  }
  return canvas
}

const canvases = new Map<Drawing, HTMLCanvasElement | null>()
export function put(b: Brush, drawing: Drawing, look: Look) {
  if (!canvases.has(drawing)) canvases.set(drawing, painted(drawing))
  const canvas = canvases.get(drawing)
  if (canvas) b.picture(canvas, [0, 0, canvas.width, canvas.height], canvas.height, look)
}
