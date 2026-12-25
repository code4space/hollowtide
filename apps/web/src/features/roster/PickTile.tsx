import type { DragEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { TileFace } from './CreatureTile'
import { tileLabel } from './tileLabel'
import { peekHandlers } from './team/peek'

interface Props {
  creature: CreatureView
  place?: number | null
  pressed: boolean
  disabled?: boolean
  onPick: () => void
  // Shows what it would change before the pick
  peeks?: boolean
  onDrag?: (event: DragEvent) => void
  testId?: string
}

// A portrait that is chosen, not opened
export function PickTile({ creature, place = null, pressed, disabled, onPick, peeks = false, onDrag, testId = 'pick-tile' }: Props) {
  return (
    <button
      type="button"
      className="tile"
      data-tier={creature.species.tier}
      aria-pressed={pressed}
      aria-label={tileLabel(creature, place)}
      disabled={disabled}
      draggable={onDrag ? true : undefined}
      onDragStart={onDrag}
      {...(peeks ? peekHandlers(creature, onPick) : { onClick: onPick })}
      data-testid={testId}
    >
      <TileFace creature={creature} place={place} />
    </button>
  )
}
