import type { DuelLobbyView } from '@hollowtide/contracts'
import { counted } from '../../lib/counted'

export function HouseRules({ lobby: { level, turnTime, roundLimit } }: { lobby: DuelLobbyView }) {
  return (
    <section className="house-rules" aria-labelledby="rules-title">
      <h2 id="rules-title">Rules of the ring</h2>
      <ul>
        <li>Everyone fights at level {level} with equal strength, whatever their level, stars or skill ranks. Only your choices count.</li>
        <li>You have {counted(turnTime / 1000, 'second')} a turn.</li>
        <li>After round {roundLimit} the healthier team wins.</li>
      </ul>
    </section>
  )
}
