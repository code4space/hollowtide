import { useEffect, useRef } from 'react'
import { followFocus } from './followFocus'
import './input.css'

const CORNERS = ['nw', 'ne', 'sw', 'se']

// Four brackets that glide from control to control
export function FocusFrame() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => followFocus(ref.current!), [])
  return (
    <div ref={ref} className="focus-frame" popover="manual" aria-hidden>
      {CORNERS.map((corner) => (
        <i key={corner} data-corner={corner} />
      ))}
    </div>
  )
}
