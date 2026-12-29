import { useEffect, useEffectEvent } from 'react'

// Ends by itself, or with the next press of anything
export function useMoment(length: number, onEnd: () => void) {
  const end = useEffectEvent(onEnd)
  useEffect(() => {
    const timer = setTimeout(() => end(), length)
    const skip = (event: Event) => { if (!(event instanceof KeyboardEvent && event.repeat)) end() }
    window.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', skip)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
    }
  }, [length])
}
