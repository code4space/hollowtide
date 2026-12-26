import type { DragEvent, ReactNode } from 'react'
import { elementIcon, iconOf, roleIcon, statIcon, uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { draggedInto } from '../team/drag'
import type { Lineup } from '../team/useLineup'
import type { Member } from '../team/useTeam'
import { figuresOf, useCrew } from './crewContext'
import './dock.css'

function Place({ index, member }: { index: number; member?: Member }) {
  const { lineup: { open, incoming, joined, send }, gaze, fit, scouting } = useCrew()
  const creature = member?.data
  const power = creature && figuresOf(scouting, creature).power
  const asked = incoming !== null && member !== undefined
  const onDrop = (event: DragEvent) => {
    const dragged = draggedInto(event)
    if (dragged) send({ type: 'drop', index, ...dragged })
  }
  // On a phone a face at hand is there to be read
  const press = () => (fit === 'narrow' && creature && !asked ? gaze.open(creature) : send({ type: 'berth', index }))
  return (
    <li>
      <button
        type="button"
        className="roost-dock-place"
        data-berth
        data-asked={asked}
        data-fresh={creature && joined.includes(creature.id)}
        aria-pressed={open === index}
        aria-label={creature ? `${creature.species.name}, place ${index + 1}, ${creature.species.role}, ${creature.species.elements.join(' and ')}, power ${power}` : `Place ${index + 1} is free`}
        onClick={press}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        data-testid={`dock-place-${index}`}
      >
        <span className="roost-dock-number" aria-hidden>{index + 1}</span>
        {creature && (
          <>
            <img key={creature.id} className="roost-dock-face" src={iconOf(creature.species.sprite)} alt="" draggable={false} />
            <span className="roost-dock-kinds" aria-hidden>
              <Icon src={roleIcon(creature.species.role)} size={16} />
              {creature.species.elements.map((element) => <Icon key={element} src={elementIcon(element)} size={16} />)}
            </span>
            <span className="roost-dock-power" aria-hidden><Icon src={statIcon('power')} size={12} />{power}</span>
          </>
        )}
      </button>
    </li>
  )
}

export const UndoButton = ({ undo, canUndo }: Pick<Lineup, 'undo' | 'canUndo'>) => (
  <button type="button" className="btn btn-dark roost-undo" aria-disabled={!canUndo} aria-label="Take back the last change" title="Take back the last change" aria-keyshortcuts="u" onClick={undo} data-testid="team-undo">
    <Icon src={uiIcon('refresh')} className="flip" />
  </button>
)

// The team at the thumb while the stage is out of sight
export function Dock({ news, children }: { news: ReactNode; children: ReactNode }) {
  const { lineup: { dock, undo, canUndo }, members } = useCrew()
  return (
    <section ref={dock} className="pixel night roost-dock" aria-label="Your team at hand">
      {news}
      <ol className="roost-dock-places">
        {Array.from({ length: TEAM_SIZE }, (_, index) => <Place key={index} index={index} member={members[index]} />)}
      </ol>
      <div className="roost-dock-acts">
        <UndoButton undo={undo} canUndo={canUndo} />
        {children}
      </div>
    </section>
  )
}
