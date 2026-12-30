import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import { placeTip } from '../../ui/placeTip'
import { intoView, keptFree, overShelf, standClear } from './target'
import './coach.css'

interface Props {
  // The exact thing that is meant, with a ring around it
  find: () => Element | null
  // Where to stand without one
  rest?: () => Element | null
  // Upper edge of what must stay free, seen from the thing
  shelf?: (target: Element) => number | null
  label: string
  testId: string
  hint?: string
  wide?: boolean
  children: ReactNode
}

const viewSize = () => ({ width: document.documentElement.clientWidth, height: window.innerHeight })
const middleOf = ({ width, height }: ReturnType<typeof viewSize>) => ({ left: width / 2, top: height * 0.7, width: 0, height: 0 })

function place(target: Element | null, anchor: Element | null, shelf: number | null, bubble: HTMLElement, ring: HTMLElement) {
  const view = viewSize()
  const box = (target ?? anchor)?.getBoundingClientRect() ?? middleOf(view)
  const { area, inView } = intoView(box, view)
  const stand = overShelf(area, shelf)
  const size = { width: bubble.offsetWidth, height: bubble.offsetHeight }
  const tip = placeTip(stand.area, size, view)
  const clear = standClear(area, { ...size, left: tip.left, top: tip.top }, view, keptFree())
  const { left, top } = clear ?? tip
  bubble.dataset.clear = String(clear !== null)
  bubble.dataset.side = target && stand.points && !clear ? tip.side : 'none'
  bubble.style.transform = `translate(${left}px, ${top}px)`
  bubble.style.setProperty('--point', `${tip.point}px`)
  ring.hidden = !target || !inView
  Object.assign(ring.style, { transform: `translate(${Math.round(box.left)}px, ${Math.round(box.top)}px)`, width: `${Math.round(box.width)}px`, height: `${Math.round(box.height)}px` })
}

// A bubble that follows its thing while anything scrolls, resizes or moves
export function Pointer({ find, rest, shelf, label, testId, hint, wide, children }: Props) {
  const bubble = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const settle = useEffectEvent(() => {
    const target = find()
    if (bubble.current && ring.current && (target || rest)) place(target, rest?.() ?? null, (target && shelf?.(target)) ?? null, bubble.current, ring.current)
  })

  useEffect(() => {
    let frame = 0
    const follow = () => {
      settle()
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
      <span ref={ring} className="coach-ring" aria-hidden />
      <div ref={bubble} className="coach-mark" data-wide={wide} role="group" aria-label={label} data-testid={testId} data-hint={hint}>
        {children}
      </div>
    </>
  )
}
