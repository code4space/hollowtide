import type { CaptainView } from '@hollowtide/contracts'
import { captainIcon } from '../../../lib/art'
import { KeyCap } from '../../../ui/KeyCap'
import type { CardProps } from './CallTile'
import { Resolve } from './Resolve'

interface Props extends CardProps {
  captain: CaptainView
  // Some command can be given
  heard: boolean
}

// Opens the commands where there is no room for all
export function CaptainButton({ card, captain: { resolve, most }, heard, live, on, rest, onPress, onPoint, onPointerDown }: Props) {
  return (
    <button
      type="button"
      className="captain-button"
      data-card={card.id}
      data-on={on}
      data-heard={heard}
      aria-label={`Captain, ${resolve} of ${most} Resolve${heard ? '' : ', no command now'}`}
      data-rest={rest !== null || undefined}
      aria-description={rest ?? undefined}
      aria-disabled={!live || rest !== null || undefined}
      aria-keyshortcuts="C"
      data-testid={live ? 'captain-button' : undefined}
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => event.pointerType === 'mouse' && onPoint()}
      onFocus={onPoint}
    >
      <img className="captain-horn" src={captainIcon('horn')} alt="" width={32} height={32} draggable={false} />
      <strong>Captain</strong>
      <Resolve value={resolve} most={most} />
      <span className="move-key"><KeyCap name="c" /></span>
    </button>
  )
}
