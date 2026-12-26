import { Link } from 'react-router-dom'
import { useAppSelector } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { Button } from '../../ui/Button'
import { Flag } from '../../ui/Flag'
import { useNow } from '../journal/time'
import { TimeLeft } from '../journal/TimeLeft'
import { Calls } from './Calls'
import { isRunning } from './duelSlice'
import type { LobbyProps } from './lobbyProps'
import { moodOf } from './mood'
import { formatWait, momentAfter } from './time'
import './sign.css'

function Searching({ since }: { since: number }) {
  const now = useNow()
  return (
    <div role="status" data-testid="searching">
      <p className="sign-main">Who will answer?</p>
      <p>Looking for a rival <time className="num sign-clock" aria-hidden>{formatWait(now - since)}</time></p>
    </div>
  )
}

function Nobody({ open }: { open: boolean }) {
  return (
    <div>
      <p className="sign-main">{open ? 'Room for one' : 'Nobody yet'}</p>
      <p>{open ? 'Whoever enters your code fights you here.' : 'Ring the bell, pass on a code, or call a friend.'}</p>
    </div>
  )
}

// Over the corner opposite: who is waiting there
export function RivalSign(props: LobbyProps) {
  const { lobby: { searching, invite, calls }, heardAt, actions, onStale } = props
  const { line, view } = useAppSelector((state) => state.duel)
  const running = isRunning(view)
  const mood = moodOf(props.lobby, running)

  return (
    <section className="rival-sign" data-lit={mood !== 'none' && line === 'open'} data-mood={mood} aria-label="The corner opposite">
      {line !== 'open' && <p className="sign-line" role="status" data-testid="duel-offline">Reaching the other players...</p>}
      {running && (
        <Link className="sign-return" to="/duel/battle" onClick={() => audio.play('click')} data-testid="return-duel">
          <strong className="sign-main">Your duel is running</strong>
          <span><Flag flag={view.opponent.flag} /> {view.opponent.username} is waiting, and so is the clock.</span>
          <span className="btn btn-yellow">Return</span>
        </Link>
      )}
      {searching !== null && <Searching since={heardAt - searching} />}
      {invite?.friend && (
        <div data-testid="open-invite">
          <p className="sign-main">Waiting for {invite.friend}</p>
          <TimeLeft label="to answer. Open for" endsAt={momentAfter(heardAt, invite.expiresIn)} onEnd={onStale} />
          <Button tone="dark" size="small" disabled={actions.busy} onClick={() => actions.run(actions.cancelInvite())} data-testid="cancel-invite">Cancel</Button>
        </div>
      )}
      <Calls {...props} calls={calls} />
      {(mood === 'none' || mood === 'open') && line === 'open' && <Nobody open={mood === 'open'} />}
    </section>
  )
}
