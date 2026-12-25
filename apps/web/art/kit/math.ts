export type V2 = [number, number]
export type V3 = [number, number, number]
// Row-major 3x4 affine transform
export type M34 = number[]

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3): V3 => scale(a, 1 / (Math.hypot(...a) || 1))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export const rad = (degrees: number) => (degrees * Math.PI) / 180

export const IDENTITY: M34 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
export function multiply(a: M34, b: M34): M34 {
  const out: number[] = []
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    let sum = col === 3 ? a[row * 4 + 3]! : 0
    for (let k = 0; k < 3; k++) sum += a[row * 4 + k]! * b[k * 4 + col]!
    out.push(sum)
  }
  return out
}
export const apply = (m: M34, [x, y, z]: V3): V3 => [
  m[0]! * x + m[1]! * y + m[2]! * z + m[3]!, m[4]! * x + m[5]! * y + m[6]! * z + m[7]!, m[8]! * x + m[9]! * y + m[10]! * z + m[11]!,
]
export const turn = (m: M34, [x, y, z]: V3): V3 => [
  m[0]! * x + m[1]! * y + m[2]! * z, m[4]! * x + m[5]! * y + m[6]! * z, m[8]! * x + m[9]! * y + m[10]! * z,
]
export const move = ([x, y, z]: V3): M34 => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]
export const stretch = ([x, y, z]: V3): M34 => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]
// Degrees, applied Z then X then Y
export function rotate([rx, ry, rz]: V3): M34 {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rad(rx)), Math.sin(rad(rx)), Math.cos(rad(ry)), Math.sin(rad(ry)), Math.cos(rad(rz)), Math.sin(rad(rz))]
  const x: M34 = [1, 0, 0, 0, 0, cx, -sx, 0, 0, sx, cx, 0]
  const y: M34 = [cy, 0, sy, 0, 0, 1, 0, 0, -sy, 0, cy, 0]
  const z: M34 = [cz, -sz, 0, 0, sz, cz, 0, 0, 0, 0, 1, 0]
  return multiply(y, multiply(x, z))
}
export function invert(m: M34): M34 {
  const [a, b, c, tx, d, e, f, ty, g, h, i, tz] = m as [number, number, number, number, number, number, number, number, number, number, number, number]
  const [A, B, C] = [e * i - f * h, c * h - b * i, b * f - c * e]
  const det = 1 / (a * A + d * B + g * C)
  const r = [A * det, B * det, C * det, (f * g - d * i) * det, (a * i - c * g) * det, (c * d - a * f) * det, (d * h - e * g) * det, (b * g - a * h) * det, (a * e - b * d) * det]
  return [
    r[0]!, r[1]!, r[2]!, -(r[0]! * tx + r[1]! * ty + r[2]! * tz),
    r[3]!, r[4]!, r[5]!, -(r[3]! * tx + r[4]! * ty + r[5]! * tz),
    r[6]!, r[7]!, r[8]!, -(r[6]! * tx + r[7]! * ty + r[8]! * tz),
  ]
}
