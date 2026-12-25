import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { CHAPTERS, chapterIcon, linkTo, neighbour, SPREADS, type SpreadId } from '../chapters'

const RIBBONS: readonly { id: SpreadId; name: string; icon: string }[] = [
  { id: 'contents', name: 'Contents', icon: uiIcon('bookmark') },
  { id: 'index', name: 'Index', icon: uiIcon('magnifier') },
  ...CHAPTERS.map(({ id, name }) => ({ id, name, icon: chapterIcon(id) })),
]

const STEPS: Record<string, (open: SpreadId) => SpreadId> = {
  ArrowRight: (open) => neighbour(open, 1),
  ArrowLeft: (open) => neighbour(open, -1),
  Home: () => SPREADS[0]!,
  End: () => SPREADS.at(-1)!,
}

export function Ribbons({ open }: { open: SpreadId }) {
  const navigate = useNavigate()
  const row = useRef<HTMLDivElement>(null)
  const ribbonOf = (id: SpreadId) => row.current?.querySelector<HTMLElement>(`#almanac-tab-${id}`)

  // Keeps the open ribbon in sight on a phone, without moving the page
  useEffect(() => {
    const [list, ribbon] = [row.current, ribbonOf(open)]
    if (list && ribbon) list.scrollLeft = ribbon.offsetLeft - (list.clientWidth - ribbon.offsetWidth) / 2
  }, [open])

  const choose = (id: SpreadId) => {
    audio.play('page')
    void navigate(linkTo(id))
  }
  const step = (event: KeyboardEvent) => {
    const next = STEPS[event.key]?.(open)
    if (!next) return
    event.preventDefault()
    choose(next)
    ribbonOf(next)?.focus({ preventScroll: true })
  }

  return (
    <div className="ribbons" role="tablist" aria-label="Chapters" ref={row} onKeyDown={step}>
      {RIBBONS.map(({ id, name, icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`almanac-tab-${id}`}
          className="ribbon"
          style={{ '--cloth': `url('/book/ribbon/${id}.png')`, '--cloth-open': `url('/book/ribbon/${id}-open.png')` } as CSSProperties}
          data-element={id}
          aria-selected={id === open}
          aria-controls="almanac-panel"
          aria-label={name}
          tabIndex={id === open ? 0 : -1}
          onClick={() => choose(id)}
          data-testid={`almanac-${id}`}
        >
          <Icon src={icon} />
          <span className="ribbon-name">{name}</span>
        </button>
      ))}
    </div>
  )
}
