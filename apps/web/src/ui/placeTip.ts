export interface Area {
  left: number
  top: number
  width: number
  height: number
}

const GAP = 10
const EDGE = 8

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

// Above the anchor if there is room, always inside the view
export function placeTip(anchor: Area, tip: { width: number; height: number }, view: { width: number; height: number }) {
  const above = anchor.top - tip.height - GAP
  const below = anchor.top + anchor.height + GAP
  const side: 'above' | 'below' = above >= EDGE || below + tip.height > view.height - EDGE ? 'above' : 'below'
  const middle = anchor.left + anchor.width / 2
  const left = clamp(middle - tip.width / 2, EDGE, Math.max(EDGE, view.width - tip.width - EDGE))
  return { left: Math.round(left), top: Math.round(Math.max(EDGE, side === 'above' ? above : below)), side, point: Math.round(clamp(middle - left, 12, tip.width - 12)) }
}
