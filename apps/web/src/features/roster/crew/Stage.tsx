import { useState, type DragEvent, type ReactNode } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { sceneOf } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { prefersReducedMotion } from '../../../lib/motion'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { dragOut, draggedInto } from '../team/drag'
import { useFinePointer } from '../team/useFinePointer'
import { Berth } from './Berth'
import { figuresOf, useCrew } from './crewContext'
import './stage.css'

// Whoever left hops out of the picture
function Leaver({ id, index }: { id: string; index: number }) {
  const { data } = useGetCreatureQuery(id)
  const [gone, setGone] = useState(prefersReducedMotion)
  if (gone || !data) return null
  return (
    <span className="berth-leaver" style={{ gridColumn: index + 1 }} aria-hidden onAnimationEnd={() => setGone(true)}>
      <Familiar form={data.species.sprite} {...whoIs(data)} className="creature-sprite" scene={{ place: 'player' }} signs={false} />
    </span>
  )
}

export interface StageLook {
  title: string
  scene?: string
  // Turns the light red
  danger?: boolean
  extra?: (creature: CreatureView) => ReactNode
  marked?: string | null
}

// The three berths, in front of the place they are chosen for
export function Stage({ look: { title, scene = 'battle/arena', danger = false, extra, marked = null }, children }: { look: StageLook; children?: ReactNode }) {
  const { lineup: { team, open, incoming, joined, left, send, stage }, members, gaze, scouting } = useCrew()
  const newcomer = useGetCreatureQuery(incoming ?? skipToken).currentData
  const draggable = useFinePointer()
  const dropInto = (index: number) => (event: DragEvent) => {
    const dragged = draggedInto(event)
    if (dragged) send({ type: 'drop', index, ...dragged })
  }

  return (
    <section ref={stage} className="lineup" data-stakes={danger} aria-label={title} style={{ backgroundImage: `url(${sceneOf(scene)})` }}>
      <header className="lineup-head">
        <h2 className="pill">{title} {team.length}/{TEAM_SIZE}</h2>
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
            figures={data && figuresOf(scouting, data)}
            error={error}
            open={open === index}
            asked={incoming !== null}
            fresh={joined.includes(id)}
            gaze={gaze}
            extra={data && extra?.(data)}
            marked={marked === id}
            onPress={() => send({ type: 'berth', index })}
            onRemove={() => send({ type: 'remove', id })}
            onDrag={draggable ? (event) => dragOut(event, { id }) : undefined}
            onDrop={dropInto(index)}
          />
        ))}
        {Array.from({ length: TEAM_SIZE - team.length }, (_, index) => (
          <li className="berth" key={`free-${team.length + index}`} data-wanted={open === team.length + index} onDragOver={(event) => event.preventDefault()} onDrop={dropInto(team.length + index)}>
            <button type="button" className="berth-spot berth-empty" data-berth onClick={() => send({ type: 'berth', index: team.length + index })}>
              <span className="berth-plate">Pick one</span>
            </button>
          </li>
        ))}
      </ul>
      {left && <div className="berths berths-leaving" aria-hidden><Leaver key={`${left.id}-${team.join()}`} {...left} /></div>}
    </section>
  )
}
