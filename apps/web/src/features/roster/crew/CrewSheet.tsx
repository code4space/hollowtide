import { Modal } from '../../../ui/Modal'
import { sameTeam } from '../team/lineupState'
import { useLineup } from '../team/useLineup'
import { Crew, type CrewProps } from './Crew'

interface Props extends Pick<CrewProps, 'least' | 'foes' | 'rule' | 'hint' | 'unavailable'> {
  title: string
  team: readonly string[]
  // Gets the team as it was left, only when it changed
  onDone: (team: string[]) => void
  onClose: () => void
}

// The same choice over another page. Closing keeps what stands in the berths
export function CrewSheet({ title, team, onDone, onClose, ...crew }: Props) {
  const lineup = useLineup(team)
  function finish() {
    if (lineup.team.length > 0 && !sameTeam(lineup.team, team)) onDone(lineup.team)
    onClose()
  }
  return (
    <Modal title={title} onClose={finish} testId="team-sheet" width="full">
      <Crew {...crew} sheet lineup={lineup} start={{ label: 'Done', run: finish, testId: 'team-done' }} />
    </Modal>
  )
}
