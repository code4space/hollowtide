export interface Box { left: number; top: number; right: number; bottom: number }
interface Size { width: number; height: number }

const meets = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const around = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
})

export const grown = ({ left, top, right, bottom }: Box, by: number): Box => ({
  left: Math.round(left) - by, top: Math.round(top) - by, right: Math.round(right) + by, bottom: Math.round(bottom) + by,
})

// A body and its plate become one light
export function merged(boxes: readonly Box[]): Box[] {
  const lights: Box[] = []
  for (let box of boxes) {
    for (let at = lights.findIndex((light) => meets(light, box)); at >= 0; at = lights.findIndex((light) => meets(light, box))) {
      box = around(box, lights[at]!)
      lights.splice(at, 1)
    }
    lights.push(box)
  }
  return lights
}

// Drawn with one pixel cut off every corner
export function outline({ left, top, right, bottom }: Box, cut: number): string {
  const [l, t, r, b] = [left + cut, top + cut, right - cut, bottom - cut]
  return `M${l} ${top}H${r}V${t}H${right}V${b}H${r}V${bottom}H${l}V${b}H${left}V${t}H${l}Z`
}

// Below the task and above the cards, on the line that explains the chosen one
export function slipFor(slip: Size, line: Box, strip: Box | null, view: Size): { left: number; top: number } {
  const middle = (line.left + line.right) / 2
  const left = Math.max(0, Math.min(view.width - slip.width, middle - slip.width / 2))
  // On a small phone on its side the task lies below, in front of the page
  const floor = strip && strip.top >= line.top ? strip.bottom : line.bottom
  return { left: Math.round(left), top: Math.round(Math.max(0, floor - slip.height)) }
}

// The frame of the card reaches past its box
const EDGE = 18

// On the deck, or above it, or right at the top: wherever nothing meant is hidden
export function standFor(card: Size, lights: readonly Box[], deckTop: number, view: Size): number {
  const left = (view.width - card.width) / 2
  const isFree = (top: number) => top >= EDGE && !lights.some((light) => meets(light, { left, top, right: left + card.width, bottom: top + card.height }))
  const low = view.height - card.height - EDGE
  return Math.round([low, Math.min(low, deckTop - card.height - EDGE), EDGE].find(isFree) ?? Math.max(EDGE, low))
}
