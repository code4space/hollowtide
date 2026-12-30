import { elementIcon, factIcon, statIcon, uiIcon } from '../../../lib/art'
import { Facts } from '../../../ui/Facts'
import { KeyCap } from '../../../ui/KeyCap'
import type { CardProps } from './CallTile'
import { AIM_NAMES, isReady, type Card } from './cards'

const TEST_IDS: Partial<Record<Card['id'], string>> = { attack: 'command-attack', guard: 'command-defend', ultimate: 'command-ultimate' }
const STATE_WORDS = { ready: '', cooling: 'Ready in', muffled: 'Muffled', locked: 'Not learned', charging: '', blocked: '' }

const iconFor = ({ id, element }: Card) => {
  if (id === 'attack') return statIcon('atk')
  if (id === 'guard') return statIcon('def')
  if (id === 'ultimate') return factIcon('momentum')
  return element ? elementIcon(element) : uiIcon('lock')
}

function CardState({ card }: { card: Card }) {
  if (card.state === 'cooling') {
    return (
      <span className="move-wait">
        <i className="move-clock" style={{ '--quarter': 4 - Math.min(4, card.wait) } as React.CSSProperties} aria-hidden />
        <span className="sr-only">{STATE_WORDS.cooling} </span>{card.wait}<span className="sr-only"> {card.wait === 1 ? 'turn' : 'turns'}</span>
      </span>
    )
  }
  return <span className="move-aim">{STATE_WORDS[card.state] || AIM_NAMES[card.aim]}</span>
}

export function ActionCard({ card, live, on, armed, rest, onPress, onPoint, onPointerDown }: CardProps) {
  const { id, name, text, facts, element, state, key } = card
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
      data-rest={rest !== null || undefined}
      aria-description={rest ?? undefined}
      aria-disabled={!live || !isReady(card) || rest !== null || undefined}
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
      {ability && (facts.length > 0 ? <Facts facts={facts} size="small" brief limit={3} className="move-facts" /> : <span className="move-text">{text}</span>)}
      <span className="move-foot">
        <CardState card={card} />
        <span className="move-key"><KeyCap name={key} /></span>
      </span>
    </button>
  )
}
