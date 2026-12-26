import { useEffect, useState, type RefObject } from 'react'
import type { Point } from '../battle/boss/types'

type Box = RefObject<HTMLElement | null>
const STEPS = 5
const step = (way: number) => Math.round(way * STEPS) / STEPS
const middleOf = (element: Element): Point => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return [left + width / 2, top + height / 2]
}

// Eyes that follow somebody, or the mouse where nobody is named
export function useGaze(eyes: Box, whom?: Box, home: Point = [0, 0]): Point {
  const [homeX, homeY] = home
  const [gaze, setGaze] = useState(home)

  useEffect(() => {
    let frame = 0
    let mouse: Point | null = null
    const look = () => {
      frame = 0
      const goal = whom ? whom.current && middleOf(whom.current) : mouse
      if (!eyes.current) return
      const [x, y] = middleOf(eyes.current)
      const [dx, dy] = goal ? [goal[0] - x, goal[1] - y] : [0, 0]
      const far = Math.max(Math.hypot(dx, dy), window.innerHeight / 3)
      const next: Point = goal ? [step(dx / far), step(dy / far)] : [homeX, homeY]
      setGaze((old) => (old[0] === next[0] && old[1] === next[1] ? old : next))
    }
    const soon = () => { frame ||= requestAnimationFrame(look) }
    const follow = ({ pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType !== 'mouse') return
      mouse = [clientX, clientY]
      soon()
    }
    soon()
    window.addEventListener('scroll', soon, { passive: true })
    window.addEventListener('resize', soon)
    if (!whom) window.addEventListener('pointermove', follow, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', soon)
      window.removeEventListener('resize', soon)
      window.removeEventListener('pointermove', follow)
    }
  }, [eyes, whom, homeX, homeY])
  return gaze
}
