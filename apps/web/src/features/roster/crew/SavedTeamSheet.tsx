import { useSaveLoadoutMutation } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { toast } from '../../../ui/toast'
import { CrewSheet } from './CrewSheet'
import type { Foes } from './outlook'

interface Props {
  loadout: readonly string[]
  foes?: Foes
  hint?: string
  onClose: () => void
}

// Changes the team that goes along everywhere, without leaving the page
export function SavedTeamSheet({ loadout, onClose, ...about }: Props) {
  const [saveLoadout] = useSaveLoadoutMutation()
  async function keep(team: string[]) {
    const { error } = await saveLoadout(team)
    if (error) return toast(errorMessage(error), { tone: 'bad' })
    audio.play('buff')
    toast('Your team is set', { tone: 'good' })
  }
  return <CrewSheet {...about} title="Your team" team={loadout} onDone={(team) => void keep(team)} onClose={onClose} />
}
