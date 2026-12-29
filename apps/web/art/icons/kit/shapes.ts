// Signed distance to a flat shape: negative inside
export type Shape = (x: number, y: number) => number
export type Point = readonly [number, number]
// x, y, radius
type Knot = readonly [number, number, number]

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const radians = (degrees: number) => (degrees * Math.PI) / 180

export const disc = (cx: number, cy: number, r: number): Shape => (x, y) => Math.hypot(x - cx, y - cy) - r

export const oval = (cx: number, cy: number, rx: number, ry: number): Shape => (x, y) => {
  const k0 = Math.hypot((x - cx) / rx, (y - cy) / ry)
  const k1 = Math.hypot((x - cx) / (rx * rx), (y - cy) / (ry * ry))
  return k1 < 1e-6 ? -Math.min(rx, ry) : (k0 * (k0 - 1)) / k1
}

export const box = (left: number, top: number, right: number, bottom: number, r = 0): Shape => (x, y) => {
  const dx = Math.abs(x - (left + right) / 2) - (right - left) / 2 + r
  const dy = Math.abs(y - (top + bottom) / 2) - (bottom - top) / 2 + r
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r
}

export const poly = (points: readonly Point[], r = 0): Shape => (x, y) => {
  let best = Infinity
  let sign = 1
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i]!
    const [bx, by] = points[j]!
    const [ex, ey, wx, wy] = [bx - ax, by - ay, x - ax, y - ay]
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1))
    best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
    if (ay > y !== by > y && x < (ex * wy) / ey + ax) sign = -sign
  }
  return sign * Math.sqrt(best) - r
}

export const stroke = (knots: readonly Knot[]): Shape => (x, y) => {
  let best = Infinity
  for (let i = 1; i < knots.length; i++) {
    const [ax, ay, ar] = knots[i - 1]!
    const [bx, by, br] = knots[i]!
    const [ex, ey] = [bx - ax, by - ay]
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))
    best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t) - ar - (br - ar) * t)
  }
  return best
}

// Smooth stroke through every knot
export function curve(knots: readonly Knot[], steps = 8): Shape {
  const path: Knot[] = []
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)]!, knots[i]!, knots[i + 1]!, knots[Math.min(knots.length - 1, i + 2)]!]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
      path.push([at(0), at(1), b[2] + (c[2] - b[2]) * t])
    }
  }
  path.push(knots.at(-1)!)
  return stroke(path)
}

// Degrees, clockwise, zero at the right
export function arc(cx: number, cy: number, radius: number, from: number, to: number, widthFrom: number, widthTo = widthFrom): Shape {
  const steps = Math.max(6, Math.ceil(Math.abs(to - from) / 12))
  return stroke(Array.from({ length: steps + 1 }, (_, i): Knot => {
    const t = i / steps
    const angle = radians(from + (to - from) * t)
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, widthFrom + (widthTo - widthFrom) * t]
  }))
}

// Winds inwards from the rim, 360 degrees a turn
export function spiral(cx: number, cy: number, reach: number, from: number, sweep: number, width: number, widthTo = width): Shape {
  const steps = Math.ceil(Math.abs(sweep) / 15)
  return stroke(Array.from({ length: steps + 1 }, (_, i): Knot => {
    const t = i / steps
    const angle = radians(from + sweep * t)
    return [cx + Math.cos(angle) * reach * (1 - t), cy + Math.sin(angle) * reach * (1 - t), width + (widthTo - width) * t]
  }))
}

export const star = (cx: number, cy: number, points: number, outer: number, inner: number, turn = -90, r = 0): Shape =>
  poly(Array.from({ length: points * 2 }, (_, i): Point => {
    const angle = radians(turn + (i * 180) / points)
    const reach = i % 2 ? inner : outer
    return [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach]
  }), r)

export const join = (...shapes: Shape[]): Shape => (x, y) => Math.min(...shapes.map((s) => s(x, y)))
export const cut = (shape: Shape, ...holes: Shape[]): Shape => (x, y) => Math.max(shape(x, y), ...holes.map((s) => -s(x, y)))
export const within = (...shapes: Shape[]): Shape => (x, y) => Math.max(...shapes.map((s) => s(x, y)))
export const grow = (shape: Shape, by: number): Shape => (x, y) => shape(x, y) - by
export const shift = (shape: Shape, dx: number, dy: number): Shape => (x, y) => shape(x - dx, y - dy)
export const scale = (shape: Shape, by: number): Shape => (x, y) => shape(x / by, y / by) * by
export const mirror = (shape: Shape, axis: number): Shape => (x, y) => shape(2 * axis - x, y)
export function spin(shape: Shape, degrees: number, cx: number, cy: number): Shape {
  const [c, s] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))]
  return (x, y) => shape(cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c)
}
