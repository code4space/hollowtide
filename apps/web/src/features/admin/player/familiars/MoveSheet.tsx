import type { FamiliarLine, PlayerSheet } from '@hollowtide/contracts/admin'
import { useMoveFamiliarMutation } from '../../api/officeApi'
import { DeedSheet } from '../../parts/DeedSheet'
import { Creature } from './Creature'

export function MoveSheet({ player, familiar, way, onClose }: { player: PlayerSheet; familiar: FamiliarLine; way: 'remove' | 'return'; onClose: () => void }) {
  const [move] = useMoveFamiliarMutation()
  const takes = way === 'remove'
  return (
    <DeedSheet
      title={takes ? `Take ${familiar.name} away` : `Bring ${familiar.name} back`} action={takes ? 'Take it away' : 'Bring it back'} grave={takes} onClose={onClose}
      send={({ requestId, reason }) => move({ player: player.id, id: familiar.id, way, requestId, reason })}
    >
      <Creature familiar={familiar} detailed />
      <p>{takes ? `It leaves ${player.username} at once, also the team and saved teams. You can bring it back from the list "Taken away".` : `It returns to ${player.username} just as it was.`}</p>
    </DeedSheet>
  )
}
