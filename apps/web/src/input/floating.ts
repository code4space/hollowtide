import type { Box } from './geometry'
import { stopOf } from './reach'

interface Holders {
  // Nearest ancestor that does not scroll with the page
  pinned: Element | null
  // Nearest ancestor that hides what lies outside
  scroller: Element | null
}

function holdersOf(element: Element, known: Map<Element, Holders>): Holders {
  const parent = element.parentElement
  const stored = known.get(element)
  if (stored) return stored
  const above = parent ? holdersOf(parent, known) : { pinned: null, scroller: null }
  const { position, overflowX, overflowY } = getComputedStyle(element)
  const holders = {
    pinned: position === 'fixed' || position === 'sticky' ? element : above.pinned,
    scroller: element !== document.body && /auto|scroll/.test(overflowX + overflowY) ? element : above.scroller,
  }
  known.set(element, holders)
  return holders
}

const outside = (box: Box, frame: Box) =>
  box.right <= frame.left || box.left >= frame.right || box.bottom <= frame.top || box.top >= frame.bottom

// Puts a pinned bar at the end of the page it belongs to
function unpin(box: Box): Box {
  const { scrollY, innerHeight } = window
  const rest = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY)
  const shift = (box.top + box.bottom) / 2 < innerHeight / 2 ? -scrollY : rest
  return { left: box.left, right: box.right, top: box.top + shift, bottom: box.bottom + shift }
}

// Boxes as a player understands the page, null for what a scroller hides
export function mapPage(from: Element, elements: readonly Element[]): (Box | null)[] {
  const known = new Map<Element, Holders>()
  const pinned = holdersOf(from, known).pinned
  return elements.map((element) => {
    const box = stopOf(element)
    const holders = holdersOf(element, known)
    if (holders.scroller && !holders.scroller.contains(from) && outside(box, holders.scroller.getBoundingClientRect())) return null
    return !pinned && holders.pinned ? unpin(box) : box
  })
}
