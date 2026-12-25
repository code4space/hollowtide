import type { Role } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { Button } from '../../../ui/Button'
import { ErrorAlert } from '../../../ui/states'
import { Icon } from '../../../ui/Icon'
import { uiIcon } from '../../../lib/art'
import { TeamDock } from '../team/TeamDock'
import type { TeamDraft } from './useTeamDraft'

// Stays at the lower edge while the player looks through the shelves
export function TeamBar({ draft, onSeek }: { draft: TeamDraft; onSeek: (role: Role) => void }) {
  const { lineup, members } = draft
  useBack(lineup.open === null && lineup.incoming === null ? draft.cancel : null)
  return (
    <div className="roost-team-bar">
      <ErrorAlert error={draft.error} />
      <TeamDock lineup={lineup} members={members} onSeek={onSeek}>
        <Button tone="dark" className="roost-dock-cancel" onClick={draft.cancel} data-testid="cancel-team"><Icon src={uiIcon('close')} /><span>Cancel</span></Button>
        <Button weight="primary" disabled={lineup.team.length === 0 || draft.busy} onClick={() => void draft.save()} data-testid="save-team">Save<span className="roost-dock-more"> team</span></Button>
      </TeamDock>
    </div>
  )
}
