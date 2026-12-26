import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'
import { useTip } from './useTip'
import './tooltip.css'

interface Props {
  tip: ReactNode
  // One focusable element
  children: ReactElement<{ 'aria-describedby'?: string }>
  // Opens on a tap instead of a long press
  tap?: boolean
}

// Hover, keyboard focus, or a long press on touch
export function Tooltip({ tip: content, children, tap }: Props) {
  const id = useId()
  const { tip, handlers } = useTip({ tap })
  return (
    <span className="tooltip-anchor" {...handlers}>
      {cloneElement(children, { 'aria-describedby': id })}
      <span ref={tip} id={id} role="tooltip" className="tooltip" popover="manual">
        {content}
      </span>
    </span>
  )
}
