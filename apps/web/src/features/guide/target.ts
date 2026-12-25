import type { Area } from '../../ui/placeTip'

const EDGE = 8
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

export function targetOf(key: string): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(`[data-guide="${key}"]`)]
  // A busy screen has nothing to point at
  return all.find((element) => !element.closest('[data-guide-wait]') && (element.checkVisibility?.() ?? true)) ?? null
}

// What is out of view is pointed at from the edge
export function intoView({ left, top, width, height }: Area, view: { width: number; height: number }) {
  const [first, last] = [clamp(top, EDGE, view.height - EDGE), clamp(top + height, EDGE, view.height - EDGE)]
  return { area: { left, top: first, width, height: last - first }, inView: last - first >= Math.min(height, EDGE) }
}
