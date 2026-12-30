import { ease } from './body'

// A value over one beat, share runs from 0 to 1
export type Curve = (share: number) => number

const TURN = Math.PI * 2

// Glides from point to point and comes to rest at each
export function keys(...points: readonly (readonly [at: number, value: number])[]): Curve {
  return (share) => {
    const next = points.findIndex(([at]) => at > share)
    if (next === 0) return points[0]![1]
    if (next < 0) return points.at(-1)![1]
    const [[from, a], [to, b]] = [points[next - 1]!, points[next]!]
    return a + (b - a) * ease((share - from) / (to - from))
  }
}
// There and back, a number of times
export const sway = (amount: number, times = 1): Curve => (share) => Math.sin(share * TURN * times) * amount
// Up and down again from nothing
export const swell = (amount: number, times = 1): Curve => (share) => ((1 - Math.cos(share * TURN * times)) / 2) * amount
// Off the ground between two moments
export const leap = (from: number, to: number, high: number): Curve => (share) => (share <= from || share >= to ? 0 : Math.sin(((share - from) / (to - from)) * Math.PI) * high)
// The same again within a part of the beat
export const during = (from: number, to: number, curve: Curve): Curve => (share) => (share <= from || share >= to ? 0 : curve((share - from) / (to - from)))
export const sum = (...curves: readonly Curve[]): Curve => (share) => curves.reduce((total, curve) => total + curve(share), 0)
export const around = (middle: number, curve: Curve): Curve => (share) => middle + curve(share)
