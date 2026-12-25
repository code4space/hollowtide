import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { audio } from '../audio/AudioManager'
import { Icon } from './Icon'
import './tabs.css'

export interface TabItem<Id extends string> {
  id: Id
  label: ReactNode
  icon?: string
  badge?: number
  // Spoken after the number, for example "ready to claim"
  badgeLabel?: string
  testId?: string
}

interface Props<Id extends string> {
  label: string
  items: readonly TabItem<Id>[]
  open: Id
  onOpen: (id: Id) => void
  // Names both sides, the panel is <TabPanel name open>
  name: string
}

const STEPS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
}

export function Tabs<Id extends string>({ label, items, open, onOpen, name }: Props<Id>) {
  const list = useRef<HTMLDivElement>(null)

  function choose(id: Id) {
    if (id === open) return
    audio.play('page')
    onOpen(id)
  }

  function step(event: KeyboardEvent) {
    const next = STEPS[event.key]?.(items.findIndex(({ id }) => id === open), items.length)
    if (next === undefined) return
    event.preventDefault()
    choose(items[next]!.id)
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
  }

  return (
    <div className="tabs" role="tablist" aria-label={label} ref={list} onKeyDown={step}>
      {items.map(({ id, label: text, icon, badge = 0, badgeLabel, testId }) => (
        <button
          key={id}
          type="button"
          role="tab"
          className="tab"
          id={`${name}-tab-${id}`}
          aria-selected={id === open}
          aria-controls={`${name}-panel`}
          tabIndex={id === open ? 0 : -1}
          onClick={() => choose(id)}
          data-testid={testId ?? `${name}-tab-${id}`}
        >
          {icon && <Icon src={icon} />}
          <span className="tab-text">{text}</span>
          {badge > 0 && (
            <span className="badge-count">
              {badge}
              {badgeLabel && <span className="sr-only"> {badgeLabel}</span>}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export const TabPanel = ({ name, open, children, className = '' }: { name: string; open: string; children: ReactNode; className?: string }) => (
  <div role="tabpanel" id={`${name}-panel`} aria-labelledby={`${name}-tab-${open}`} className={className}>
    {children}
  </div>
)
