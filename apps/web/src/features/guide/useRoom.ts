import { useLayoutEffect, useRef } from 'react'

// The page moves down by this much
export function useRoom<T extends HTMLElement>() {
  const card = useRef<T>(null)
  useLayoutEffect(() => {
    if (!card.current || typeof ResizeObserver === 'undefined') return
    const { style } = document.documentElement
    const observer = new ResizeObserver(([entry]) => style.setProperty('--guide-room', `${entry!.target.clientHeight}px`))
    observer.observe(card.current)
    return () => {
      observer.disconnect()
      style.removeProperty('--guide-room')
    }
  }, [])
  return card
}
