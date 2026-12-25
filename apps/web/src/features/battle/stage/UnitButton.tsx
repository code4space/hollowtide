import { useRef, type CSSProperties, type PointerEvent } from 'react'
import type { UnitView } from '@hollowtide/contracts'
import type { Placement } from './layout'

export type Mark = 'main' | 'option' | 'area' | null

interface Props {
  unit: UnitView
  place: Placement
  mark: Mark
  looked: boolean
  friendly: boolean
  outlook: string
  onPress: () => void
  onHold: () => void
  onPoint: (by: 'focus' | 'hover') => void
  onLeave: () => void
}

const HOLD_MS = 450

// A target while choosing, else its sheet
export function UnitButton({ unit, place, mark, looked, friendly, outlook, onPress, onHold, onPoint, onLeave }: Props) {
  const { x, y, w, h } = place.body
  const legal = mark === 'main' || mark === 'option'
  const hold = useRef<{ timer: number; held: boolean }>({ timer: 0, held: false })
  const release = () => clearTimeout(hold.current.timer)
  const style = { left: x, top: y, width: w, height: h, zIndex: (legal ? 1030 : 1000) + (unit.side === 0 ? 1 : 0), '--s': `${place.scale}px` } as CSSProperties
  return (
    <button
      type="button"
      className="unit-button"
      style={style}
      data-unit-button={unit.id}
      data-mark={mark ?? (looked ? 'look' : undefined)}
      data-friendly={friendly}
      aria-label={legal ? `Target ${unit.name}${outlook}` : `Look at ${unit.side === 1 ? 'enemy ' : ''}${unit.name}`}
      data-testid={legal ? `command-target-${unit.id}` : `look-${unit.id}`}
      onPointerDown={(event: PointerEvent) => {
        hold.current.held = false
        if (event.pointerType === 'mouse') return
        hold.current.timer = window.setTimeout(() => {
          hold.current.held = true
          onHold()
        }, HOLD_MS)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerEnter={(event) => event.pointerType === 'mouse' && onPoint('hover')}
      onPointerLeave={(event) => {
        release()
        if (event.pointerType === 'mouse') onLeave()
      }}
      onFocus={() => onPoint('focus')}
      onBlur={onLeave}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        event.stopPropagation()
        if (!hold.current.held) onPress()
        hold.current.held = false
      }}
    >
      {(mark || looked) && ['nw', 'ne', 'sw', 'se'].map((corner) => <i key={corner} data-corner={corner} />)}
    </button>
  )
}
