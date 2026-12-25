export type Direction = 'up' | 'down' | 'left' | 'right'

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

interface Span {
  start: number
  end: number
}

// Rows are kept more strictly than columns
const DRIFT = { row: { aside: 4, off: 160 }, column: { aside: 2.5, off: 48 } }
const CENTRE = 0.12

const middle = ({ start, end }: Span) => (start + end) / 2
const size = ({ start, end }: Span) => end - start
const gap = (a: Span, b: Span) => Math.max(0, a.start - b.end, b.start - a.end)
const contains = (outer: Box, inner: Box) =>
  outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom

// Turns every direction into "forwards"
function along(box: Box, direction: Direction): { ahead: Span; across: Span } {
  const x = { start: box.left, end: box.right }
  const y = { start: box.top, end: box.bottom }
  const flip = ({ start, end }: Span) => ({ start: -end, end: -start })
  switch (direction) {
    case 'right': return { ahead: x, across: y }
    case 'left': return { ahead: flip(x), across: y }
    case 'down': return { ahead: y, across: x }
    case 'up': return { ahead: flip(y), across: x }
  }
}

function cost(from: Box, to: Box, direction: Direction): number | null {
  const [a, b] = [along(from, direction), along(to, direction)]
  if (middle(b.ahead) <= middle(a.ahead) + 1) return null
  const slack = Math.min(size(a.ahead), size(b.ahead)) / 2
  const nested = contains(from, to) || contains(to, from)
  if (!nested && b.ahead.start < a.ahead.end - slack) return null
  const aside = gap(a.across, b.across)
  const offCentre = Math.abs(middle(a.across) - middle(b.across))
  const drift = direction === 'left' || direction === 'right' ? DRIFT.row : DRIFT.column
  return Math.max(0, b.ahead.start - a.ahead.end) + aside * drift.aside + (aside > 0 ? drift.off : 0) + offCentre * CENTRE
}

function cheapest(count: number, priceOf: (index: number) => number | null): number {
  let best = -1
  let price = Infinity
  for (let index = 0; index < count; index++) {
    const next = priceOf(index)
    if (next !== null && next < price) [best, price] = [index, next]
  }
  return best
}

// Index of the best box in that direction, or -1. A toll makes a box less welcome
export const nearest = (from: Box, boxes: readonly Box[], direction: Direction, tollOf: (index: number) => number = () => 0) =>
  cheapest(boxes.length, (index) => {
    const price = cost(from, boxes[index]!, direction)
    return price === null ? null : price + tollOf(index)
  })

// Index of the box closest to a place, in any direction
export const closest = (to: Box, boxes: readonly Box[]) =>
  cheapest(boxes.length, (index) => {
    const [a, b] = [along(to, 'right'), along(boxes[index]!, 'right')]
    return gap(a.ahead, b.ahead) + gap(a.across, b.across) + (Math.abs(middle(a.ahead) - middle(b.ahead)) + Math.abs(middle(a.across) - middle(b.across))) * CENTRE
  })
