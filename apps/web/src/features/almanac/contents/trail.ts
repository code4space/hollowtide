// Camps on the drawn map in percent, see art/book/trail.ts
export const CAMPS = [[20, 70], [44, 32], [70, 62], [96, 28], [121, 54]].map(([x, y]) => ({ x: (x! / 140) * 100, y: (y! / 96) * 100 }))
const [START, END] = [2, 97]

// How much of the road is behind the player, in percent of the width
export function walkedTo(befriended: number, total: number, stops: readonly number[]) {
  const road = [{ at: 0, x: START }, ...stops.map((at, i) => ({ at, x: CAMPS[i]?.x ?? END })), { at: Math.max(total, (stops.at(-1) ?? 0) + 1), x: END }]
  const next = road.findIndex(({ at }) => at > befriended)
  if (next < 1) return END
  const [from, to] = [road[next - 1]!, road[next]!]
  return from.x + ((befriended - from.at) / (to.at - from.at)) * (to.x - from.x)
}
