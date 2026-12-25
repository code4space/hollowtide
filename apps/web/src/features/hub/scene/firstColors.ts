import { blendAt } from './light'

// Sky, horizon, sand and quay before the first picture is drawn
const FIRST = [
  ['#0b0f30', '#27406b', '#3d4a72', '#39407c'], ['#46558f', '#ffd9a8', '#c79a92', '#8a6d96'],
  ['#2f86d6', '#f4eccb', '#dcc794', '#8a7a94'], ['#1c1b4c', '#ff9f70', '#a5688a', '#5f467f'],
] as const

export function firstColors(hour: number) {
  const { from, to, share } = blendAt(hour)
  const [sky, horizon, sand, quay] = FIRST[share < 0.5 ? from : to]!
  return `linear-gradient(${sky}, ${horizon} 48%, ${sand} 48% 56%, ${quay} 56%)`
}
