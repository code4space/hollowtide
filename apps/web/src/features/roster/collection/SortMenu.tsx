import { useEffect, useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useBack, useShortcuts } from '../../../input'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { SORTS, SORT_WORDS, turned, wordsOf, type Order } from '../sorts'

interface Props {
  order: Order
  onChoose: (order: Order) => void
}

export function SortMenu({ order, onChoose }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
    box.current?.querySelector('button')?.focus()
  }
  function choose(next: Order) {
    audio.play('sortTurn')
    onChoose(next)
  }
  useBack(open ? close : null)
  useShortcuts({ o: { label: 'Turn the order around', run: () => choose(turned(order)) } }, { title: 'Collection' })
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('.roost-sort-list [aria-pressed="true"]')?.focus()
    const outside = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <div className="roost-sort-menu" ref={box}>
      <Button tone="dark" icon={uiIcon('sort')} aria-expanded={open} aria-label={`Order: ${SORT_WORDS[order.sort].name}, ${wordsOf(order)}`} onClick={() => setOpen(!open)} data-testid="roster-sort">
        <span className="roost-sieve-word">{SORT_WORDS[order.sort].name}</span>
      </Button>
      <button type="button" className="btn btn-dark roost-sort-way" aria-label={`${wordsOf(order)}. Turn around`} title={wordsOf(order)} aria-keyshortcuts="o" onClick={() => choose(turned(order))} data-testid="roster-way">
        <Icon src={uiIcon(order.way === 'down' ? 'chevronDown' : 'chevronUp')} />
      </button>
      {open && (
        <div className="pixel night roost-sort-list" role="group" aria-label="Order" data-focus-scope>
          {SORTS.map((sort) => {
            const chosen = sort === order.sort
            return (
              <button
                key={sort}
                type="button"
                aria-pressed={chosen}
                onClick={() => {
                  choose({ sort, way: chosen ? order.way : 'down' })
                  close()
                }}
                data-testid={`roster-sort-${sort}`}
              >
                <b>{SORT_WORDS[sort].name}</b>
                <small>{SORT_WORDS[sort][chosen ? order.way : 'down']}</small>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
