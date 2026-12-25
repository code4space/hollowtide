import type { Point } from './map/geometry'

export const lengthOf = (path: readonly Point[]) => path.slice(1).reduce((sum, { x, y }, i) => sum + Math.hypot(x - path[i]!.x, y - path[i]!.y), 0)

// Points at even gaps, `from` of the way skipped at the start
export function stepsAlong(path: readonly Point[], gap: number, { from = 0, to = 0 } = {}): Point[] {
  const total = lengthOf(path)
  const steps: Point[] = []
  let next = from
  let walked = 0
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!]
    const part = Math.hypot(b.x - a.x, b.y - a.y)
    while (part && next <= walked + part && next <= total - to) {
      const t = (next - walked) / part
      steps.push({ x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) })
      next += gap
    }
    walked += part
  }
  return steps
}

// Squares of whole pixels as one SVG path
export const squares = (points: readonly Point[], size: number) =>
  points.map(({ x, y }) => `M${x - Math.floor(size / 2)} ${y - Math.floor(size / 2)}h${size}v${size}h-${size}z`).join('')

// Keyframes that land on whole pixels only
export const walkFrames = (path: readonly Point[], stride = 2): Keyframe[] => {
  const steps = [...stepsAlong(path, stride), path.at(-1)!]
  return steps.map(({ x, y }) => ({ transform: `translate(calc(${x} * var(--u)), calc(${y} * var(--u)))`, easing: 'steps(1, end)' }))
}
