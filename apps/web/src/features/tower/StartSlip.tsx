import { Link } from 'react-router-dom'
import type { TowerFloorView } from '@hollowtide/contracts'
import { useShortcuts } from '../../input'
import { TEAM_SIZE } from '../../lib/game'
import { Button } from '../../ui/Button'
import { Lineup } from './lineup/Lineup'
import './permit.css'

interface Props {
  checkpoints: number[]
  floor: number
  // What waits on the first floor of this climb
  door?: TowerFloorView
  team: string[]
  busy: boolean
  onFloor: (floor: number) => void
  onTeam: (team: string[]) => void
  onStart: () => void
}

const foesOf = ({ floor, theme, level, foes, bossRule }: TowerFloorView) => ({
  level,
  title: `Waiting on floor ${floor}`, kinds: foes.elements.map((element) => [element]), note: bossRule?.text ?? theme?.text,
})

export function StartSlip({ checkpoints, floor, door, team, busy, onFloor, onTeam, onStart }: Props) {
  const free = TEAM_SIZE - team.length
  const stuck = busy || !team.length
  useShortcuts({ g: { label: `Climb from floor ${floor}`, run: onStart } }, { active: !stuck })
  return (
    <section className="permit" aria-label="Start a climb">
      <header className="permit-head">
        <h2>Climber's slip</h2>
        <p>Drowned Spire, one party of {TEAM_SIZE}</p>
      </header>
      <Lineup noun="climbers" team={team} foes={door && foesOf(door)} hint="Health carries from floor to floor, so somebody who heals goes a long way." onChange={onTeam} />
      {free > 0 && (
        <p className="permit-note" data-testid="climbers-hint">You have room for {free} more. Short of friends? <Link to="/encounter">Catch partners</Link>.</p>
      )}
      <fieldset className="permit-floors">
        <legend>Start at floor</legend>
        <div>
          {checkpoints.map((each) => (
            <label key={each}>
              <input type="radio" name="floor" checked={floor === each} onChange={() => onFloor(each)} data-testid={`start-floor-${each}`} />
              <span className="num">{each}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button weight="primary" size="big" hint="g" disabled={stuck} onClick={onStart} data-focus-first data-testid="start-climb">
        {busy ? 'Opening the gate...' : `Climb from floor ${floor}`}
      </Button>
      <p className="permit-small">Health carries from floor to floor. After each floor you pick a boon that lasts the whole climb.</p>
    </section>
  )
}
