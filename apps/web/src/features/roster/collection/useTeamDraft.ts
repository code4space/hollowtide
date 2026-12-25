import { useState } from 'react'
import { useSaveLoadoutMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { toast } from '../../../ui/toast'
import { useLineup } from '../team/useLineup'
import { useSuggestion } from '../team/useSuggestion'
import { useTeam } from '../team/useTeam'

// The team on the boards, and the one being put together
export function useTeamDraft(loadout: readonly string[]) {
  const [editing, setEditing] = useState(false)
  const lineup = useLineup(loadout, editing)
  const members = useTeam(lineup.team)
  const suggestion = useSuggestion(lineup)
  const [saveLoadout, saving] = useSaveLoadoutMutation()

  function leave() {
    saving.reset()
    lineup.forget()
    setEditing(false)
  }
  async function save() {
    const asked = lineup.version()
    const result = await saveLoadout(lineup.team)
    if (!result.data) return
    audio.play('buff')
    toast('Your team is set', { tone: 'good' })
    // Later picks still wait to be saved
    if (lineup.version() === asked) leave()
  }
  return { lineup, members, suggestion, editing, busy: saving.isLoading, error: editing ? saving.error : undefined, edit: () => setEditing(true), cancel: leave, save }
}
export type TeamDraft = ReturnType<typeof useTeamDraft>
