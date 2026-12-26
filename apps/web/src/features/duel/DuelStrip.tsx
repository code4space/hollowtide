import { useEffect } from 'react'
import type { DuelistView, DuelView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { Flag } from '../../ui/Flag'
import { useNow } from '../journal/time'
import { secondsLeft } from './time'

const HURRY = 10

function Duelist({ person, side }: { person: DuelistView; side: 0 | 1 }) {
  return (
    <p className="duelist" data-side={side}>
      <Flag flag={person.flag} />
      <strong>{side === 0 ? 'You' : person.username}</strong>
      <span className="num">{person.rating}</span>
    </p>
  )
}

export function DuelStrip({ duel, heardAt, yourTurn }: { duel: DuelView; heardAt: number; yourTurn: boolean }) {
  // The tick may lag behind the news
  const now = Math.max(useNow(250), heardAt)
  const { you, opponent, turnLeft, opponentAway } = duel
  const seconds = turnLeft === null ? null : secondsLeft(heardAt + turnLeft, now)
  const hurry = yourTurn && seconds !== null && seconds <= HURRY

  useEffect(() => {
    if (hurry) audio.play('notify')
  }, [hurry])

  return (
    <div className="duel-strip" data-testid="duel-strip">
      <Duelist person={you} side={0} />
      {seconds !== null && (
        <p className="turn-clock" role="timer" data-hurry={hurry} data-yours={yourTurn} data-testid="turn-clock">
          <span className="sr-only">{yourTurn ? 'Your turn, ' : 'Their turn, '}</span>
          <span className="num">{seconds}</span>
          <span className="sr-only"> seconds left</span>
        </p>
      )}
      <Duelist person={opponent} side={1} />
      {opponentAway !== null && (
        <p className="duel-away" data-testid="opponent-away">
          {opponent.username} lost the connection and has {secondsLeft(heardAt + opponentAway, now)}s to return.
        </p>
      )}
    </div>
  )
}
