import { audio } from '../../../audio/AudioManager'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import { TileFace } from '../../roster/CreatureTile'
import { RosterBrowser } from '../../roster/RosterBrowser'
import { tileLabel } from '../../roster/tileLabel'
import { PickedRow } from './PickedRow'
import './lineup.css'

interface Props {
  team: string[]
  noun: string
  onChange: (team: string[]) => void
  onClose: () => void
}

export function PickSheet({ team, noun, onChange, onClose }: Props) {
  const full = team.length >= TEAM_SIZE
  function toggle(id: string) {
    audio.play('select')
    onChange(team.includes(id) ? team.filter((member) => member !== id) : [...team, id])
  }

  return (
    <Modal title={`Pick ${TEAM_SIZE} ${noun}`} onClose={onClose} testId="team-sheet" width="wide">
      <div className="trio-bar">
        <p role="status">{team.length} of {TEAM_SIZE} picked{full && '. Take one out to swap.'}</p>
        <PickedRow team={team} onRemove={toggle} />
        <Button weight={full ? 'primary' : 'normal'} onClick={onClose} data-testid="team-done">Done</Button>
      </div>
      <RosterBrowser
        renderTile={(creature) => {
          const place = team.indexOf(creature.id)
          return (
            <button
              type="button"
              className="tile"
              data-tier={creature.species.tier}
              aria-pressed={place >= 0}
              aria-label={tileLabel(creature)}
              disabled={place < 0 && full}
              onClick={() => toggle(creature.id)}
              data-testid="pick-tile"
            >
              <TileFace creature={creature} />
            </button>
          )
        }}
      />
    </Modal>
  )
}
