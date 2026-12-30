import { useState } from 'react'
import { Link } from 'react-router-dom'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { TEAM_SIZE } from '../../lib/game'
import { KeyHint } from '../../ui/KeyCap'
import { CrewSheet } from '../roster/crew'
import type { Member } from './useTeam'

interface Props {
  team: string[]
  members: readonly (Member | null)[]
  level: number
  onChange: (team: string[]) => void
}

// The painted trio is one button
export function RedCorner({ team, members, level, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const missing = TEAM_SIZE - team.length
  useShortcuts({ t: { label: 'Choose duelists', run: () => setOpen(true) } })

  return (
    <div className="red-corner">
      <button type="button" className="corner-press" onClick={() => { audio.play('click'); setOpen(true) }} aria-keyshortcuts="t" data-testid="choose-team">
        <span className="sr-only">Choose duelists, {team.length} of {TEAM_SIZE} picked:</span>
        {members.map((member, i) => (
          <span key={member?.id ?? i} className="corner-place" data-empty={!team[i]}>
            <span>{member?.name ?? (team[i] ? '...' : 'Free')}</span>
          </span>
        ))}
        <span className="corner-change">Change team<KeyHint name="t" /></span>
      </button>
      {missing > 0 && (
        <p className="pill corner-hint" data-testid="duelists-hint">
          <span>Pick {missing} more to duel. Short of friends? <Link to="/encounter">Catch partners</Link>.</span>
        </p>
      )}
      {open && (
        <CrewSheet
          title="Choose duelists"
          team={team}
          least={TEAM_SIZE}
          rule="even"
          hint={`Everybody fights at level ${level} with equal strength, whatever their level, stars or ranks. The numbers here are those of the ring.`}
          onDone={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}
