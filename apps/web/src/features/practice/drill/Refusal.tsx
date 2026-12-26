import { useEffect, useLayoutEffect, useRef } from 'react'
import { useBack } from '../../../input'
import type { Spot } from '../../battle/deck/gate'
import { slipFor } from './boxes'
import { layOver } from './layOver'
import { linePlace, placeOf, stripPlace } from './places'

const FRAME = 4

function lay(slip: HTMLElement | null) {
  const line = linePlace()
  if (!slip || !line) return
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
  const strip = stripPlace()[0]?.getBoundingClientRect() ?? null
  const below = line.getBoundingClientRect()
  // Nothing half read looks out behind it
  Object.assign(slip.style, { width: `${below.width + 2 * FRAME}px`, minHeight: `${below.height}px` })
  const { left, top } = slipFor({ width: slip.offsetWidth, height: slip.offsetHeight }, below, strip, view)
  Object.assign(slip.style, { left: `${left}px`, top: `${top}px` })
}

// Why not this. Marks what was pressed, and leaves everybody in sight
export function Refusal({ at, text, onDone }: { at: Spot; text: string; onDone: () => void }) {
  const slip = useRef<HTMLParagraphElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  useBack(onDone)
  useLayoutEffect(() => {
    const place = () => {
      lay(slip.current)
      layOver(mark.current, placeOf(at))
    }
    place()
    window.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [at])
  useEffect(() => {
    const since = performance.now()
    // Escape has its own way back, and the key that was wrong comes first
    const onKey = ({ key, timeStamp }: KeyboardEvent) => { if (key !== 'Escape' && timeStamp > since) onDone() }
    window.addEventListener('pointerdown', onDone)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDone)
      window.removeEventListener('keydown', onKey)
    }
  }, [onDone])
  return (
    <>
      <span ref={mark} className="drill-no" aria-hidden />
      <p ref={slip} className="drill-slip" role="alert" data-testid="drill-refusal">{text}</p>
    </>
  )
}
