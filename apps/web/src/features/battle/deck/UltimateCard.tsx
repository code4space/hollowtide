import { useEffect, useRef, type CSSProperties } from 'react'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, factIcon } from '../../../lib/art'
import { percentOf } from '../../../lib/game'
import { Facts } from '../../../ui/Facts'
import { KeyCap } from '../../../ui/KeyCap'
import { ULTIMATE_COST } from '../commands'
import type { CardProps } from './CallTile'

// Letters that fit two lines at full size
const LONG_NAME = 16

// The wave of the team, in the hands of whoever is up
export function UltimateCard({ card, momentum, live, on, armed, rest, onPress, onPoint, onPointerDown }: CardProps & { momentum: number }) {
  const share = percentOf(momentum, ULTIMATE_COST)
  const full = share >= 100
  const wasFull = useRef(full)
  useEffect(() => {
    if (full && !wasFull.current) audio.play('waveFull')
    wasFull.current = full
  }, [full])

  return (
    <button
      type="button"
      className="move-card ultimate-card"
      data-card={card.id}
      data-kind="ultimate"
      data-state={card.state}
      data-on={on}
      data-armed={armed}
      data-full={full}
      data-guide={full ? 'momentum' : undefined}
      data-rest={rest !== null || undefined}
      aria-description={rest ?? undefined}
      aria-disabled={!live || !full || rest !== null || undefined}
      aria-keyshortcuts="F"
      data-testid={live && full ? 'command-ultimate' : undefined}
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => event.pointerType === 'mouse' && onPoint()}
      onFocus={onPoint}
    >
      <span className="tank" aria-hidden>
        <span className="tank-water" style={{ '--share': share / 100 } as CSSProperties} />
      </span>
      <span className="ultimate-text">
        <span className="ultimate-name" data-long={card.name.length > LONG_NAME || undefined}>
          <img src={card.element ? elementIcon(card.element) : factIcon('momentum')} alt="" width={24} height={24} />
          <strong>{card.name}</strong>
        </span>
        <Facts facts={card.facts} size="small" brief limit={2} className="move-facts" />
        <span className="ultimate-share" role="meter" aria-label="Your momentum" aria-valuemin={0} aria-valuemax={ULTIMATE_COST} aria-valuenow={momentum}>
          {full ? 'Ready!' : <>{momentum}<small>/{ULTIMATE_COST}</small></>}
        </span>
      </span>
      <span className="move-key"><KeyCap name="f" /></span>
    </button>
  )
}
