import { useLayoutEffect, useRef, useState } from 'react'

export interface StageSize {
  width: number
  height: number
  // Field offset within the whole screen
  top: number
  screenWidth: number
  screenHeight: number
}

const FALLBACK: StageSize = { width: 375, height: 440, top: 130, screenWidth: 375, screenHeight: 812 }

export function useStageSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(FALLBACK)

  useLayoutEffect(() => {
    const field = ref.current
    const screen = field?.closest('.battle')
    if (!field || !screen || typeof ResizeObserver === 'undefined') return
    const measure = () =>
      setSize({
        width: field.clientWidth, height: field.clientHeight, top: field.offsetTop,
        screenWidth: screen.clientWidth, screenHeight: screen.clientHeight,
      })
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    observer.observe(screen)
    measure()
    return () => observer.disconnect()
  }, [])

  return { ref, size }
}
