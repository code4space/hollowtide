import type { DuelCallView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { Button } from '../../ui/Button'
import { Flag } from '../../ui/Flag'
import { TimeLeft } from '../journal/TimeLeft'
import type { LobbyProps } from './lobbyProps'
import { momentAfter } from './time'

export function Calls({ calls, heardAt, ready, team, actions, onStale }: LobbyProps & { calls: DuelCallView[] }) {
  if (!calls.length) return null
  return (
    <ul className="sign-calls" aria-label="Duel calls">
      {calls.map(({ id, code, from, expiresIn }) => (
        <li key={id} data-testid="duel-call">
          <p className="sign-main"><Flag flag={from.flag} /> {from.username} calls you</p>
          <TimeLeft label={`to a friendly duel. Rating ${from.rating}, open for`} endsAt={momentAfter(heardAt, expiresIn)} onEnd={onStale} />
          <div className="row">
            <Button
              weight="primary"
              size="small"
              disabled={!ready}
              onClick={() => {
                audio.play('bell')
                void actions.run(actions.join({ creatureIds: team, code }))
              }}
              data-testid="call-accept"
            >
              Accept
            </Button>
            <Button tone="dark" size="small" disabled={actions.busy} onClick={() => actions.run(actions.declineCall(id))} data-testid="call-decline">Decline</Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
