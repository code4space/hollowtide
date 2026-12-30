import { bodyOf } from './layout'

export type Build = 'light' | 'middle' | 'heavy'
// Width times height of a middling body
const TYPICAL = 5000
const [LEAST, MOST] = [0.65, 1.5]

// 1 is a middling body, seen from the front
export function massOf(sprite: string) {
  const { left, top, right, bottom } = bodyOf(sprite, 1)
  return Math.max(LEAST, Math.min(MOST, ((right - left) * (bottom - top)) / TYPICAL))
}
export function buildOf(sprite: string): Build {
  const mass = massOf(sprite)
  return mass < 0.85 ? 'light' : mass > 1.12 ? 'heavy' : 'middle'
}
