import { useEffect, useState, type RefObject } from 'react'

// True while an element is scrolled out of sight
export function useOffstage(target: RefObject<HTMLElement | null>) {
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!target.current || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver(([entry]) => setAway(!entry!.isIntersecting), { rootMargin: '-64px 0px 0px' })
    watch.observe(target.current)
    return () => watch.disconnect()
  }, [target])
  return away
}
