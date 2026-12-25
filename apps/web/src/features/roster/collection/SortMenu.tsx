import { useEffect, useRef, useState } from 'react'
import type { RosterSort } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { SORTS } from '../useRosterParams'

const SORT_NAMES: Record<RosterSort, string> = { newest: 'Newest', power: 'Strongest', level: 'Level', tier: 'Rarest', element: 'Element', affinity: 'Closest', name: 'Name' }

export function SortMenu({ value, onChange }: { value: RosterSort; onChange: (sort: RosterSort) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
    box.current?.querySelector('button')?.focus()
  }
  useBack(open ? close : null)
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('.roost-sort-list [aria-pressed="true"]')?.focus()
    const outside = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <div className="roost-sort-menu" ref={box}>
      <Button tone="dark" icon={uiIcon('sort')} aria-expanded={open} aria-label={`Order: ${SORT_NAMES[value]}`} onClick={() => setOpen(!open)} data-testid="roster-sort">
        <span className="roost-sieve-word">{SORT_NAMES[value]}</span>
      </Button>
      {open && (
        <div className="pixel night roost-sort-list" role="group" aria-label="Order" data-focus-scope>
          {SORTS.map((sort) => (
            <button
              key={sort}
              type="button"
              aria-pressed={sort === value}
              onClick={() => {
                audio.play('select')
                onChange(sort)
                close()
              }}
              data-testid={`roster-sort-${sort}`}
            >
              {SORT_NAMES[sort]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
