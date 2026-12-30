const spot = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const ease = (t: number) => t * t * (3 - 2 * t)

// Soft noise that repeats sideways after `period`
export function noiseAt(x: number, y: number, period: number) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)]
  const [tx, ty] = [ease(x - x0), ease(y - y0)]
  const at = (dx: number, dy: number) => spot((x0 + dx) % period, y0 + dy)
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * tx
  return top + (at(0, 1) + (at(1, 1) - at(0, 1)) * tx - top) * ty
}
