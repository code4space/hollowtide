import type { Role } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { Button } from '../../../ui/Button'
import { ErrorAlert } from '../../../ui/states'
import { TeamDock } from '../team/TeamDock'
import { useSuggestion } from '../team/useSuggestion'
import type { TeamDraft } from './useTeamDraft'

// Stays at the lower edge while the player looks through the shelves
export function TeamBar({ draft, onSeek }: { draft: TeamDraft; onSeek: (role: Role) => void }) {
  const { lineup, members } = draft
  const suggestion = useSuggestion(lineup.team, lineup.send)
  useBack(lineup.open === null && lineup.incoming === null ? draft.cancel : null)
  return (
    <div className="roost-team-bar">
      <ErrorAlert error={draft.error} />
      <TeamDock lineup={lineup} members={members} onSeek={onSeek}>
        <Button tone="dark" disabled={suggestion.busy} onClick={() => void suggestion.suggest()} data-testid="suggest-team">{suggestion.busy ? 'Looking...' : 'Suggest'}</Button>
        <Button tone="dark" onClick={draft.cancel} data-testid="cancel-team">Cancel</Button>
        <Button weight="primary" disabled={lineup.team.length === 0 || draft.busy} onClick={() => void draft.save()} data-testid="save-team">Save team</Button>
      </TeamDock>
    </div>
  )
}
