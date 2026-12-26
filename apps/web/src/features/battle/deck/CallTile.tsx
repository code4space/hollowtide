import type { CSSProperties, PointerEvent } from 'react'
import type { CaptainView } from '@hollowtide/contracts'
import { commandIcon } from '../../../lib/art'
import { KeyCap } from '../../../ui/KeyCap'
import { isReady, type Card } from './cards'

export interface CardProps {
  card: Card
  live: boolean
  on: boolean
  armed: boolean
  // Why a drill wants none of it now
  rest: string | null
  onPress: (event: { detail: number }) => void
  onPoint: () => void
  onPointerDown: (event: PointerEvent) => void
}

function Foot({ card: { wait, call }, captain }: { card: Card; captain: CaptainView }) {
  const { cost, reason } = call!
  if (wait > 0) return <><i className="move-clock" style={{ '--quarter': 4 - Math.min(4, wait) } as CSSProperties} />{wait}</>
  // The lamps above already tell these two
  if (!reason || captain.spoken || cost > captain.resolve) {
    return <span className="resolve">{Array.from({ length: cost }, (_, at) => <i key={at} data-lit={at < captain.resolve} />)}</span>
  }
  return <small>{reason}</small>
}

// A signal cloth, never a card
export function CallTile({ card, captain, live, on, armed, rest, onPress, onPoint, onPointerDown }: CardProps & { captain: CaptainView }) {
  const { id, name, state, key, call } = card
  const { cost, reason } = call!
  return (
    <button
      type="button"
      className="call"
      data-card={id}
      data-state={state}
      data-on={on}
      data-armed={armed}
      aria-label={`${name}, ${reason ?? `costs ${cost} Resolve`}`}
      data-rest={rest !== null || undefined}
      aria-description={rest ?? undefined}
      aria-disabled={!live || !isReady(card) || rest !== null || undefined}
      aria-keyshortcuts={key}
      data-testid={live ? `command-${id}` : undefined}
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => event.pointerType === 'mouse' && onPoint()}
      onFocus={onPoint}
    >
      <img src={commandIcon(call!.id)} alt="" width={24} height={24} draggable={false} />
      <span className="call-text">
        <strong>{name}</strong>
        <span className="call-foot"><Foot card={card} captain={captain} /></span>
      </span>
      <span className="move-key"><KeyCap name={key} /></span>
    </button>
  )
}
