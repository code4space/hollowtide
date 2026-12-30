import { useLayoutEffect, useRef, useState } from 'react'

const isOverfull = ({ scrollHeight, clientHeight, scrollWidth, clientWidth }: HTMLElement) => scrollHeight > clientHeight + 1 || scrollWidth > clientWidth + 1

// Finds, before the first picture, how far words have to give way
export function useFit(words: string, most: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [given, setGiven] = useState({ words, level: 0 })
  const level = given.words === words ? given.level : 0
  useLayoutEffect(() => {
    const box = ref.current
    if (!box || level >= most) return
    const measure = () => { if (isOverfull(box)) setGiven({ words, level: level + 1 }) }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [level, most, words])
  return { ref, level }
}
