import type { Area } from '../../ui/placeTip'

interface Size { width: number; height: number }
interface Spot { left: number; top: number }

const EDGE = 8
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

export function targetOf(key: string): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(`[data-guide="${key}"]`)]
  // A busy screen has nothing to point at
  return all.find((element) => !element.closest('[data-guide-wait]') && (element.checkVisibility?.() ?? true)) ?? null
}

// Close enough for the arrow to touch
const NEAR = 12
// Stands over all buttons, even if the one it means is further down
export function overShelf(area: Area, shelf: number | null) {
  const points = shelf === null || area.top - shelf < NEAR
  return { points, area: points ? area : { ...area, top: shelf, height: area.top + area.height - shelf } }
}

const GAP = 10
const meet = (a: Area, b: Area) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height
const middleOf = ({ left, top, width, height }: Area) => [left + width / 2, top + height / 2] as const

const areasOf = (selector: string): Area[] => [...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect())

// What must be seen while somebody explains the page, the longest list first
export function keptFree(): (readonly Area[])[] {
  const actors = areasOf('[data-guide-keep="actor"]')
  return actors.length ? [[...actors, ...areasOf('[data-guide-keep="words"], .topbar')], actors] : []
}

export function standClear(anchor: Area, tip: Area, view: Size, lists: readonly (readonly Area[])[]): Spot | null {
  if (!lists[0]?.some((area) => meet(area, tip))) return null
  for (const kept of lists) {
    const free = nearestFree(anchor, tip, view, kept)
    if (free) return free
  }
  return null
}

// Beside, above or below any of them
function nearestFree(anchor: Area, tip: Area, view: Size, kept: readonly Area[]): Spot | null {
  const { width, height } = tip
  const [x, y] = middleOf(anchor)
  const far = (area: Area) => Math.hypot(middleOf(area)[0] - x, middleOf(area)[1] - y)
  const isFree = (area: Area) => area.left >= EDGE && area.top >= EDGE && area.left + width <= view.width - EDGE && area.top + height <= view.height - EDGE && ![anchor, ...kept].some((other) => meet(other, area))
  const [free] = [anchor, ...kept].flatMap((area): Area[] => {
    const [middle, centre] = middleOf(area)
    const [left, top] = [clamp(middle - width / 2, EDGE, view.width - width - EDGE), clamp(centre - height / 2, EDGE, view.height - height - EDGE)]
    return [
      { left: area.left + area.width + GAP, top, width, height }, { left: area.left - width - GAP, top, width, height },
      { left, top: area.top - height - GAP, width, height }, { left, top: area.top + area.height + GAP, width, height },
    ]
  }).filter(isFree).sort((a, b) => far(a) - far(b))
  return free ? { left: Math.round(free.left), top: Math.round(free.top) } : null
}

// What is out of view is pointed at from the edge
export function intoView({ left, top, width, height }: Area, view: { width: number; height: number }) {
  const [first, last] = [clamp(top, EDGE, view.height - EDGE), clamp(top + height, EDGE, view.height - EDGE)]
  return { area: { left, top: first, width, height: last - first }, inView: last - first >= Math.min(height, EDGE) }
}
