import type { Spot } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

export interface Places {
  horizon: number
  // Middle of the landing stage, and the row the friends stand on
  middle: number
  floor: number
  friends: readonly Spot[]
  ferry: Spot | null
  wave: Spot
  // How far each name moves aside for the one in front
  names: readonly number[]
}

// Room for the page beside them
const PAGE = 142

export function placesFor({ width, height, tall }: View, count = 3): Places {
  if (tall) {
    const triangle = count === 3 && height >= 370
    const tablet = width > 230
    return {
      horizon: Math.round(height * (tablet ? 0.43 : 0.36)),
      middle: Math.round(width / 2),
      floor: Math.round(height * (tablet ? 0.57 : triangle ? 0.475 : 0.47)),
      friends: triangle ? [[-44, 0], [44, 0], [0, 38]] : inRow(count, tablet ? 76 : Math.min(60, Math.round(width * 0.32))),
      ferry: null,
      wave: [44, 66],
      names: triangle ? [-16, 16, 0] : [],
    }
  }
  const [apart, aside, ferry] = width > 560 ? [100, 10, 86] : width > 420 ? [86, 22, 66] : [64, 0, null]
  const middle = Math.round((width - PAGE) / 2) + aside
  return {
    horizon: Math.round(height * 0.45),
    middle,
    floor: Math.round(height * 0.76),
    friends: inRow(count, apart),
    ferry: ferry === null ? null : [ferry - middle, -34],
    wave: [40, 62],
    names: [],
  }
}

const inRow = (count: number, apart: number): Spot[] => Array.from({ length: count }, (_, i): Spot => [(i - (count - 1) / 2) * apart, i % 2 ? 12 : 0])

// The button over one friend and the shift of its name, in screen pixels
export function frameOf(view: View, index: number, count: number) {
  const { middle, floor, friends, names } = placesFor(view, count)
  const [x, y] = friends[index]!
  const apart = Math.abs((friends[1] ?? friends[0]!)[0] - friends[0]![0])
  const [wide, high] = [Math.min(80, apart || 80), 84]
  return { aside: (names[index] ?? 0) * view.scale, left: (middle + x - wide / 2) * view.scale, top: (floor + y - high) * view.scale, width: wide * view.scale, height: (high + 4) * view.scale }
}
