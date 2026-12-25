import { useEffect, useRef } from 'react'
import { useBack } from '../../input'
import { Button } from '../../ui/Button'
import { placeTip } from '../../ui/placeTip'
import type { Hint } from './hints'
import { intoView, targetOf } from './target'
import './coach.css'

const viewSize = () => ({ width: document.documentElement.clientWidth, height: window.innerHeight })

function place(key: string, bubble: HTMLElement, ring: HTMLElement) {
  const target = targetOf(key)
  if (!target) return
  const box = target.getBoundingClientRect()
  const { area, inView } = intoView(box, viewSize())
  const { left, top, side, point } = placeTip(area, { width: bubble.offsetWidth, height: bubble.offsetHeight }, viewSize())
  bubble.dataset.side = side
  bubble.style.transform = `translate(${left}px, ${top}px)`
  bubble.style.setProperty('--point', `${point}px`)
  ring.hidden = !inView
  Object.assign(ring.style, { transform: `translate(${Math.round(box.left)}px, ${Math.round(box.top)}px)`, width: `${Math.round(box.width)}px`, height: `${Math.round(box.height)}px` })
}

// Follows its control while anything scrolls, resizes or moves
export function CoachMark({ hint: { key, title, text }, onDone }: { hint: Hint; onDone: () => void }) {
  const bubble = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  useBack(onDone)

  useEffect(() => {
    let frame = 0
    const follow = () => {
      if (bubble.current && ring.current) place(key, bubble.current, ring.current)
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [key])

  return (
    <>
      <span ref={ring} className="coach-ring" aria-hidden />
      <div ref={bubble} className="coach-mark" role="group" aria-label="A hint" data-testid="coach-mark" data-hint={key}>
        <strong>{title}</strong>
        <p>{text}</p>
        <Button size="small" tone="yellow" onClick={onDone} data-testid="coach-done">Got it</Button>
      </div>
    </>
  )
}
