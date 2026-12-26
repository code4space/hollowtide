import { useCallback, useEffect, useRef, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { placeTip } from './placeTip'

const HOVER_MS = 220
const PRESS_MS = 420
const LINGER_MS = 1800

const viewSize = () => ({ width: document.documentElement.clientWidth, height: window.innerHeight })

interface Options {
  // A tap opens it too, until the next touch elsewhere
  tap?: boolean
}

export function useTip({ tap = false }: Options = {}) {
  const tip = useRef<HTMLSpanElement>(null)
  const anchor = useRef<Element | null>(null)
  const timer = useRef(0)

  const hide = useCallback(() => {
    clearTimeout(timer.current)
    anchor.current = null
    if (tip.current) delete tip.current.dataset.open
    if (tip.current?.matches(':popover-open')) tip.current.hidePopover()
  }, [])

  const place = useCallback(() => {
    const bubble = tip.current
    if (!bubble || !anchor.current) return
    const box = anchor.current.getBoundingClientRect()
    if (box.bottom < 0 || box.top > window.innerHeight) return hide()
    const { left, top, side, point } = placeTip(box, { width: bubble.offsetWidth, height: bubble.offsetHeight }, viewSize())
    Object.assign(bubble.style, { left: `${left}px`, top: `${top}px` })
    bubble.style.setProperty('--point', `${point}px`)
    bubble.dataset.side = side
  }, [hide])

  const show = (element: Element) => {
    const bubble = tip.current
    if (!bubble) return
    anchor.current = element
    bubble.dataset.open = 'true'
    if (bubble.showPopover && !bubble.matches(':popover-open')) bubble.showPopover()
    place()
  }

  const after = (delay: number, run: () => void) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(run, delay)
  }

  useEffect(() => {
    // follows its anchor while the page scrolls
    window.addEventListener('scroll', place, { capture: true, passive: true })
    const elsewhere = ({ target }: Event) => { if (tap && anchor.current && !anchor.current.contains(target as Node)) hide() }
    document.addEventListener('pointerdown', elsewhere)
    return () => {
      window.removeEventListener('scroll', place, { capture: true })
      document.removeEventListener('pointerdown', elsewhere)
      hide()
    }
  }, [place, hide, tap])

  const anchorOf = ({ currentTarget }: { currentTarget: Element }) => currentTarget.firstElementChild ?? currentTarget
  const handlers = {
    onPointerEnter: (event: PointerEvent) => {
      const element = anchorOf(event)
      if (event.pointerType === 'mouse') after(HOVER_MS, () => show(element))
    },
    onPointerLeave: (event: PointerEvent) => event.pointerType === 'mouse' && hide(),
    onPointerDown: (event: PointerEvent) => {
      const element = anchorOf(event)
      if (event.pointerType === 'mouse') hide()
      else if (!tap) after(PRESS_MS, () => show(element))
    },
    onPointerUp: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return
      if (!tap) after(anchor.current ? LINGER_MS : 0, hide)
      else if (anchor.current) hide()
      else show(anchorOf(event))
    },
    onPointerCancel: hide,
    onFocus: (event: FocusEvent) => event.target.matches(':focus-visible') && show(anchorOf(event)),
    onBlur: hide,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !anchor.current) return
      event.preventDefault()
      hide()
    },
  }
  return { tip, handlers }
}
