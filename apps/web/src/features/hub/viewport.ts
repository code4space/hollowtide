import { useLayoutEffect, useState, useSyncExternalStore, type RefObject } from 'react'

const listen = (changed: () => void) => {
  window.addEventListener('resize', changed)
  return () => window.removeEventListener('resize', changed)
}
const measure = () => `${document.documentElement.clientWidth || window.innerWidth} ${window.innerHeight}`

export function useViewport() {
  const [width, height] = useSyncExternalStore(listen, measure).split(' ').map(Number)
  return { width: width!, height: height! }
}

// Room between the edge of the quay and what hangs below it
const ROPE = 14
type Box = RefObject<HTMLElement | null>

export interface Cover { left: number; top: number; right: number; bottom: number }
interface Clearing { inset: number; covers: readonly Cover[] }

const coverOf = (element: Element): Cover => {
  const { left, top, right, bottom } = element.getBoundingClientRect()
  return { left: Math.round(left), top: Math.round(top), right: Math.round(right), bottom: Math.round(bottom) }
}

// What the interface leaves free for the scene. Marked parts hide faces.
export function useClearing(home: Box, dock: Box) {
  const [clearing, setClearing] = useState<Clearing>({ inset: 0, covers: [] })
  const { width, height } = useViewport()
  useLayoutEffect(() => {
    if (!home.current || !dock.current) return
    const below = dock.current
    // Sound and settings belong to the frame around us
    const parts = [...home.current.querySelectorAll('[data-cover]'), ...document.querySelectorAll('.topbar :is(a, button)')]
    const look = () => {
      const next = { inset: Math.round(window.innerHeight - below.getBoundingClientRect().top + ROPE), covers: parts.map(coverOf) }
      setClearing((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
    }
    look()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(look)
    observer.observe(below)
    for (const part of parts) observer.observe(part)
    return () => observer.disconnect()
  }, [home, dock, width, height])
  return clearing
}
