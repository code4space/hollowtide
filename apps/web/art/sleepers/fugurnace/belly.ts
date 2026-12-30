// What it has swallowed: a whole beach, and one bellows by mistake.
// In shares of its size, x to the right and y up. 1 is solid, 0 is only light
type Spot = readonly [x: number, y: number]
const near = (x: number, y: number, [ax, ay]: Spot, [bx, by]: Spot) => {
  const [ex, ey] = [bx - ax, by - ay]
  const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)))
  return Math.hypot(x - ax - ex * t, y - ay - ey * t)
}

const duneAt = (x: number) => -0.44 + Math.sin(x * 4.2 + 2.6) * 0.06 + Math.sin(x * 9.4) * 0.014

const FRONDS = [3.0, 2.45, 1.75, 1.05, 0.35, -0.1]
function palm(x: number, y: number, sway: number): boolean {
  const [foot, knee, top] = [[0.3, duneAt(0.3) - 0.03], [0.34 + sway * 0.4, -0.24], [0.29 + sway, -0.04]] as const
  if (near(x, y, foot, knee) < 0.026 || near(x, y, knee, top) < 0.022) return true
  const [dx, dy] = [x - top[0], y - top[1]]
  if (Math.hypot(dx, dy + 0.02) < 0.042) return true
  return FRONDS.some((turn) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const along = dx * cos + dy * sin
    const aside = (cos < 0 ? 1 : -1) * dx * sin + Math.abs(cos) * dy
    return along > 0 && along < 0.25 && Math.abs(aside + along * along * 2.6) < 0.036 * (1 - along / 0.27)
  })
}

// Half in the sand
function bellows(x: number, y: number, bob: number): boolean {
  const [dx, dy] = [x + 0.3, y + 0.42 - bob]
  const [cos, sin] = [Math.cos(0.9), Math.sin(0.9)]
  const [u, v] = [dx * cos + dy * sin, -dx * sin + dy * cos]
  const body = u > -0.16 && u < 0.12 && Math.abs(v) < 0.12 - (u + 0.16) * 0.3
  const folds = body && u > -0.12 && u < 0.05 && Math.abs(((v * 20 + 40) % 1) - 0.5) < 0.16
  return (body && !folds) || (u >= 0.1 && u < 0.24 && Math.abs(v) < 0.022)
}

export function swallowed(x: number, y: number, t: number): number {
  const wave = Math.sin(t * Math.PI * 2)
  if (y < duneAt(x)) return y > duneAt(x) - 0.03 ? 0.5 : 1
  return palm(x, y, wave * 0.02) || bellows(x, y, wave * 0.01) ? 1.6 : 0
}
