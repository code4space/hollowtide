import type { DragEvent, ReactNode } from 'react'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { sceneOf } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { dragOut, draggedInto } from '../../roster/team/drag'
import { useFinePointer } from '../../roster/team/useFinePointer'
import type { Lineup as LineupModel } from '../../roster/team/useLineup'
import type { Member } from '../../roster/team/useTeam'
import { Berth } from './Berth'
import './lineup.css'

interface Props {
  lineup: LineupModel
  members: Member[]
  highStakes: boolean
  wager: string | null
  onWager: (id: string) => void
  // Buttons in its upper corner
  children: ReactNode
}

export function Lineup({ lineup: { team, open, incoming, send, stage }, members, highStakes, wager, onWager, children }: Props) {
  const newcomer = useGetCreatureQuery(incoming ?? '', { skip: !incoming }).data
  const draggable = useFinePointer()
  const dropInto = (index: number) => (event: DragEvent) => {
    const dragged = draggedInto(event)
    if (dragged) send({ type: 'drop', index, ...dragged })
  }

  return (
    <section ref={stage} className="lineup" data-stakes={highStakes} aria-label="Battle deck" style={{ backgroundImage: `url(${sceneOf('battle/arena')})` }}>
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
            onDrag={draggable ? (event) => dragOut(event, { id }) : undefined}
            onDrop={dropInto(index)}
          />
        ))}
        {Array.from({ length: TEAM_SIZE - team.length }, (_, index) => (
          <li className="berth" key={index} onDragOver={(event) => event.preventDefault()} onDrop={dropInto(team.length + index)}>
            <button type="button" className="berth-spot berth-empty" data-berth onClick={() => send({ type: 'berth', index: team.length + index })}>
              <span className="berth-plate">Pick one</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
