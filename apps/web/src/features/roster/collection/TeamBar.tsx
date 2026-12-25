import { useBack } from '../../../input'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { ErrorAlert } from '../../../ui/states'
import type { TeamDraft } from './useTeamDraft'

export function TeamBar({ draft }: { draft: TeamDraft }) {
  useBack(draft.cancel)
  return (
    <div className="roost-team-bar pixel night" role="group" aria-label="Choosing your team">
      <p role="status">
        <strong>{draft.team.length} of {TEAM_SIZE}</strong>
        <span>{draft.full ? 'Your team is complete.' : 'Tap a Familiar to bring it along.'}</span>
      </p>
      <Button tone="dark" onClick={draft.cancel} data-testid="cancel-team">Cancel</Button>
      <Button weight="primary" disabled={draft.team.length === 0 || draft.busy} onClick={draft.save} data-testid="save-team">Save team</Button>
      <ErrorAlert error={draft.error} />
    </div>
  )
}
