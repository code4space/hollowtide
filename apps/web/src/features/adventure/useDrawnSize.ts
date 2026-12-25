import { useEffect, useRef, useState } from 'react'

export interface DrawnSize { width: number; height: number }

const pixelOf = (element: Element) => parseFloat(getComputedStyle(element).getPropertyValue('--u')) || 2

// Room of an element in drawn pixels
export function useDrawnSize<T extends HTMLElement>(before: DrawnSize) {
  const ref = useRef<T>(null)
  const [size, setSize] = useState(before)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const u = pixelOf(element)
      const [width, height] = [Math.floor(element.clientWidth / u), Math.floor(element.clientHeight / u)]
      if (width && height) setSize((old) => (old.width === width && old.height === height ? old : { width, height }))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [])

  return [ref, size] as const
}
