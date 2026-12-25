import type { ReactNode, Ref } from 'react'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { sceneOf } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Berth } from './Berth'
import type { LineupEvent, LineupState } from './lineupState'
import type { Member } from './useTeam'
import './lineup.css'

interface Props extends LineupState {
  members: Member[]
  highStakes: boolean
  wager: string | null
  onWager: (id: string) => void
  send: (event: LineupEvent) => void
  // Save button and its answer
  children: ReactNode
  ref: Ref<HTMLElement>
}

export function Lineup({ team, open, incoming, members, highStakes, wager, onWager, send, children, ref }: Props) {
  const newcomer = useGetCreatureQuery(incoming ?? '', { skip: !incoming }).data

  return (
    <section ref={ref} className="lineup" data-stakes={highStakes} aria-label="Battle deck" style={{ backgroundImage: `url(${sceneOf('battle/arena')})` }}>
      <header className="lineup-head">
        <h2 className="pill">Battle deck {team.length}/{TEAM_SIZE}</h2>
        {children}
      </header>
      {incoming && <p className="lineup-question" role="status">Who makes room for {newcomer?.species.name ?? 'it'}?</p>}
      <ul className="berths">
        {members.map(({ id, data, error }, index) => (
          <Berth
            key={index}
            index={index}
            id={id}
            creature={data}
            error={error}
            open={open === index}
            asked={incoming !== null}
            wagerable={highStakes}
            wagered={wager === id}
            onPress={() => send({ type: 'berth', index })}
            onWager={() => onWager(id)}
            onRemove={() => send({ type: 'remove', id })}
          />
        ))}
        {Array.from({ length: TEAM_SIZE - team.length }, (_, index) => (
          <li className="berth" key={index}>
            <button type="button" className="berth-spot berth-empty" onClick={() => send({ type: 'berth', index: team.length + index })}>
              <span className="berth-plate">Pick below</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
