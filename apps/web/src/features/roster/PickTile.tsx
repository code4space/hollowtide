import type { CreatureView } from '@hollowtide/contracts'
import { TileFace } from './CreatureTile'
import { tileLabel } from './tileLabel'

interface Props {
  creature: CreatureView
  place?: number | null
  pressed: boolean
  disabled?: boolean
  onPick: () => void
  testId?: string
}

// A portrait that is chosen, not opened
export const PickTile = ({ creature, place = null, pressed, disabled, onPick, testId = 'pick-tile' }: Props) => (
  <button
    type="button"
    className="tile"
    data-tier={creature.species.tier}
    aria-pressed={pressed}
    aria-label={tileLabel(creature, place)}
    aria-description={creature.gist}
    disabled={disabled}
    onClick={onPick}
    data-testid={testId}
  >
    <TileFace creature={creature} place={place} />
  </button>
)
