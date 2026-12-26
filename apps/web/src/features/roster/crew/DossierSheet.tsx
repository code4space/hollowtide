import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { inputMode } from '../../../input/mode'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { DossierActs, DossierBody, DossierHead } from './Dossier'
import './dossierSheet.css'

const SWIPE = 56
interface Props {
  creature: CreatureView
  // Null at either end of the page
  before: CreatureView | null
  after: CreatureView | null
  onTurn: (creature: CreatureView) => void
  onCompare: () => void
  onClose: () => void
}

const Turn = ({ to, name, icon, onTurn, testId }: { to: CreatureView | null; name: string; icon: string; onTurn: Props['onTurn']; testId: string }): ReactNode => (
  <button type="button" className="roost-sheet-turn" aria-disabled={!to} aria-label={to ? `${name}: ${to.species.name}` : name} onClick={() => to && onTurn(to)} data-testid={testId}><Icon src={uiIcon(icon)} /></button>
)

// For thumbs: read here, swipe to the next, and nobody is picked by accident
export function DossierSheet({ creature, before, after, onTurn, onCompare, onClose }: Props) {
  const from = useRef<{ x: number; y: number; grip: boolean } | null>(null)
  const [drag, setDrag] = useState(0)
  const [way, setWay] = useState<'next' | 'before' | null>(null)
  const sheet = useRef<HTMLElement>(null)
  useBack(onClose)
  // A thumb gets no ring, but a screen reader reads on in here
  useEffect(() => {
    const pick = inputMode() === 'keys' ? sheet.current?.querySelector<HTMLElement>('[data-testid="dossier-pick"]') : null
    ;(pick ?? sheet.current)?.focus({ preventScroll: true })
  }, [])

  function turn(to: CreatureView | null, going: 'next' | 'before') {
    if (!to) return
    setWay(going)
    onTurn(to)
  }
  function press(event: PointerEvent) {
    from.current = { x: event.clientX, y: event.clientY, grip: event.target instanceof Element && event.target.closest('.roost-sheet-grip') !== null }
  }
  function move({ clientY }: PointerEvent) {
    if (from.current?.grip) setDrag(Math.max(0, clientY - from.current.y))
  }
  function lift({ clientX, clientY }: PointerEvent) {
    const start = from.current
    from.current = null
    setDrag(0)
    if (!start) return
    const [dx, dy] = [clientX - start.x, clientY - start.y]
    if (start.grip && dy > SWIPE) return onClose()
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? after : before, dx < 0 ? 'next' : 'before')
  }
  function cancel() {
    from.current = null
    setDrag(0)
  }

  return (
    <aside
      ref={sheet}
      tabIndex={-1}
      className="pixel night roost-sheet"
      data-reader
      style={drag ? { transform: `translateY(${drag}px)` } : undefined}
      aria-label={`About ${creature.species.name}`}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={cancel}
      data-testid="dossier-sheet"
      data-who={creature.id}
    >
      <div className="roost-sheet-grip">
        <Turn to={before} name="Before" icon="chevronLeft" onTurn={(to) => turn(to, 'before')} testId="sheet-before" />
        <i aria-hidden />
        <Turn to={after} name="Next" icon="chevronRight" onTurn={(to) => turn(to, 'next')} testId="sheet-next" />
        <button type="button" className="roost-sheet-turn" aria-label="Close" onClick={onClose} data-testid="sheet-close"><Icon src={uiIcon('close')} /></button>
      </div>
      <div className="roost-sheet-page" key={creature.id} data-way={way}>
        <DossierHead creature={creature} />
        <DossierBody creature={creature} onCompare={onCompare} />
      </div>
      <DossierActs creature={creature} onCompare={onCompare} />
    </aside>
  )
}
