import { useEffect, useRef, useState, type RefObject } from 'react'
import type { SleeperId } from '@hollowtide/contracts'
import { calmLook } from '../../battle/boss/calm'
import { SHOWS } from '../../battle/boss/registry'
import { SleeperFigure } from '../../battle/boss/SleeperFigure'
import type { Mood } from '../sleepers'
import { useGaze } from '../useGaze'

// Five giants are a lot of pictures, so only those nearby are drawn
function useNear(box: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((seen) => setNear(seen.some(({ isIntersecting }) => isIntersecting)), { rootMargin: '60% 0px' })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [box])
  return near
}

// Its cave in the wall. Whoever is awake watches the bell
export function Hollow({ id, mood, visitor }: { id: SleeperId; mood: Mood; visitor: RefObject<HTMLElement | null> }) {
  const box = useRef<HTMLDivElement>(null)
  const near = useNear(box)
  const gaze = useGaze(box, visitor)
  const show = SHOWS[id]
  return (
    <div ref={box} className="hollow" data-mood={mood} aria-hidden>
      <span className="hollow-inside">
        {show
          ? near && <SleeperFigure show={show} look={calmLook(show, mood === 'asleep' ? { phase: 3, asleep: true } : {})} pixel="var(--k)" gaze={gaze} />
          : <i className="hollow-mound" />}
      </span>
      <i className="hollow-rim" />
    </div>
  )
}
