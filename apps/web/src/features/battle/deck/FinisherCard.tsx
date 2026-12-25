import type { CSSProperties, PointerEvent } from 'react'
import { percentOf } from '../../../lib/game'
import { KeyCap } from '../../../ui/KeyCap'
import { FINISHER_COST } from '../commands'
import type { Card } from './cards'

interface Props {
  card: Card
  momentum: number
  live: boolean
  on: boolean
  armed: boolean
  onPress: (event: { detail: number }) => void
  onPoint: () => void
  onPointerDown: (event: PointerEvent) => void
}

export function FinisherCard({ card, momentum, live, on, armed, onPress, onPoint, onPointerDown }: Props) {
  const share = percentOf(momentum, FINISHER_COST)
  const full = share >= 100
  return (
    <button
      type="button"
      className="move-card finisher-card"
      data-card={card.id}
      data-kind="finisher"
      data-state={card.state}
      data-on={on}
      data-armed={armed}
      data-full={full}
      data-guide={full ? 'momentum' : undefined}
      aria-disabled={!live || !full || undefined}
      aria-keyshortcuts="F"
      data-testid={live && full ? 'command-finisher' : undefined}
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => event.pointerType === 'mouse' && onPoint()}
      onFocus={onPoint}
    >
      <span className="tank" aria-hidden>
        <span className="tank-water" style={{ '--share': share / 100 } as CSSProperties} />
      </span>
      <span className="finisher-text">
        <strong>{card.name}</strong>
        <span className="finisher-share" role="meter" aria-label="Your momentum" aria-valuemin={0} aria-valuemax={FINISHER_COST} aria-valuenow={momentum}>
          {full ? 'Ready!' : <>{momentum}<small>/{FINISHER_COST}</small></>}
        </span>
      </span>
      <span className="move-key"><KeyCap name="f" /></span>
    </button>
  )
}
