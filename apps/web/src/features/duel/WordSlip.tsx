import { useState, type FormEvent } from 'react'
import type { DuelInviteView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { Button } from '../../ui/Button'
import { TimeLeft } from '../journal/TimeLeft'
import { CODE_LENGTH, type LobbyProps } from './lobbyProps'
import { momentAfter } from './time'
import { WordBoxes } from './WordBoxes'
import './word.css'

function OpenWord({ invite: { code, expiresIn }, heardAt, actions, onStale }: { invite: DuelInviteView } & Pick<LobbyProps, 'heardAt' | 'actions' | 'onStale'>) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    // Not every browser allows this
    await navigator.clipboard?.writeText(code).then(() => setCopied(true), () => undefined)
  }

  return (
    <div className="word-open" data-testid="open-invite">
      <p>Send this code to your rival. The duel starts when they enter it.</p>
      <p className="word-code" data-testid="duel-code">{[...code].map((letter, i) => <span key={i}>{letter}</span>)}</p>
      <TimeLeft label="Open for" endsAt={momentAfter(heardAt, expiresIn)} onEnd={onStale} />
      <div className="row">
        <Button tone="green" onClick={copy} data-testid="copy-code">{copied ? 'Copied' : 'Copy code'}</Button>
        <Button disabled={actions.busy} onClick={() => actions.run(actions.cancelInvite())} data-testid="cancel-invite">Cancel</Button>
      </div>
    </div>
  )
}

export function WordSlip({ lobby: { invite }, heardAt, ready, team, actions, onStale }: LobbyProps) {
  const [code, setCode] = useState('')

  function join(event: FormEvent) {
    event.preventDefault()
    audio.play('bell')
    void actions.run(actions.join({ creatureIds: team, code }))
  }

  return (
    <section className="word-slip" aria-labelledby="private-title">
      <h2 id="private-title">Private duel</h2>
      {invite && !invite.friend && <OpenWord invite={invite} heardAt={heardAt} actions={actions} onStale={onStale} />}
      {invite?.friend && <p>One rival at a time: {invite.friend} has your call.</p>}
      {!invite && (
        <div className="word-make">
          <p>Meet somebody you know. Make a code and pass it on.</p>
          <Button disabled={!ready} onClick={() => actions.run(actions.invite({ creatureIds: team, friendshipId: null }))} data-testid="make-code">Make a code</Button>
        </div>
      )}
      <form className="word-join" onSubmit={join}>
        <WordBoxes value={code} onChange={setCode} />
        <Button type="submit" tone="green" disabled={!ready || code.length < CODE_LENGTH} data-testid="join-duel">Join</Button>
      </form>
      <p className="muted">Friendly duels are for fun: no rating, no prizes.</p>
    </section>
  )
}
