import { useState } from 'react'
import { useSaveLoadoutMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { TEAM_SIZE } from '../../../lib/game'
import { toast } from '../../../ui/toast'

// The team on the boards, and the one being put together
export function useTeamDraft(loadout: readonly string[]) {
  const [draft, setDraft] = useState<string[] | null>(null)
  const [saveLoadout, saving] = useSaveLoadoutMutation()
  const team = draft ?? loadout.slice(0, TEAM_SIZE)

  function toggle(id: string) {
    if (team.includes(id)) setDraft(team.filter((member) => member !== id))
    else if (team.length < TEAM_SIZE) setDraft([...team, id])
    else return
    audio.play('select')
  }
  async function save() {
    const result = await saveLoadout(team)
    if (!result.data) return
    audio.play('buff')
    toast('Your team is set', { tone: 'good' })
    setDraft(null)
  }
  return {
    team,
    editing: draft !== null,
    full: team.length >= TEAM_SIZE,
    busy: saving.isLoading,
    error: draft ? saving.error : undefined,
    edit: () => setDraft([...team]),
    cancel: () => {
      saving.reset()
      setDraft(null)
    },
    toggle,
    save,
  }
}
export type TeamDraft = ReturnType<typeof useTeamDraft>
