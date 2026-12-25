import type { PointerEvent } from 'react'
import { elementIcon, itemIcon, statIcon, uiIcon } from '../../../lib/art'
import { KeyCap } from '../../../ui/KeyCap'
import { AIM_NAMES, isReady, type Card } from './cards'

const TEST_IDS: Partial<Record<Card['id'], string>> = { attack: 'command-attack', guard: 'command-defend', finisher: 'command-finisher', items: 'command-item' }
const STATE_WORDS = { ready: '', cooling: 'Ready in', muffled: 'Muffled', locked: 'Not learned', empty: 'Empty', charging: '' }

const iconFor = ({ id, element }: Card) => {
  if (id === 'attack') return statIcon('atk')
  if (id === 'guard') return statIcon('def')
  if (id === 'finisher') return statIcon('star')
  if (id === 'items') return itemIcon('balm')
  return element ? elementIcon(element) : uiIcon('lock')
}

interface Props {
  card: Card
  live: boolean
  on: boolean
  armed: boolean
  count?: number
  onPress: (event: { detail: number }) => void
  onPoint: () => void
  onPointerDown: (event: PointerEvent) => void
}

function CardState({ card, count }: { card: Card; count?: number }) {
  if (card.state === 'cooling') {
    return (
      <span className="move-wait">
        <i className="move-clock" style={{ '--quarter': 4 - Math.min(4, card.wait) } as React.CSSProperties} aria-hidden />
        <span className="sr-only">{STATE_WORDS.cooling} </span>{card.wait}<span className="sr-only"> turns</span>
      </span>
    )
  }
  if (card.id === 'items' && count) return <span className="move-aim">{count} left</span>
  return <span className="move-aim">{STATE_WORDS[card.state] || AIM_NAMES[card.aim]}</span>
}

export function ActionCard({ card, live, on, armed, count, onPress, onPoint, onPointerDown }: Props) {
  const { id, name, text, element, state, key } = card
  const ability = id === 'knack' || id === 'element' || id === 'signature'
  const testId = TEST_IDS[id] ?? `command-${id}`
  return (
    <button
      type="button"
      className="move-card"
      data-card={id}
      data-kind={ability ? 'ability' : id}
      data-element={ability ? (element ?? undefined) : undefined}
      data-state={state}
      data-on={on}
      data-armed={armed}
      aria-disabled={!live || !isReady(card) || undefined}
      aria-keyshortcuts={key.toUpperCase()}
      data-testid={live ? testId : undefined}
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => event.pointerType === 'mouse' && onPoint()}
      onFocus={onPoint}
    >
      <span className="move-head">
        <img src={iconFor(card)} alt="" width={24} height={24} />
        <strong>{name}</strong>
      </span>
      {ability && <span className="move-text">{text}</span>}
      <span className="move-foot">
        <CardState card={card} count={count} />
        <span className="move-key"><KeyCap name={key} /></span>
      </span>
    </button>
  )
}
