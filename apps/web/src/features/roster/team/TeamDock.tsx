import type { DragEvent, ReactNode, Ref } from 'react'
import type { Role } from '@hollowtide/contracts'
import { elementIcon, iconOf, roleIcon, statIcon, uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { draggedInto } from './drag'
import { aimHandlers } from './peek'
import { TeamPreview } from './TeamPreview'
import type { Lineup } from './useLineup'
import type { Member } from './useTeam'
import './dock.css'

interface Props {
  lineup: Lineup
  members: Member[]
  onSeek: (role: Role) => void
  // Buttons that finish the choice
  children: ReactNode
}

interface PlaceProps { index: number; member?: Member; lineup: Lineup }

function Place({ index, member, lineup: { open, incoming, send } }: PlaceProps) {
  const creature = member?.data
  const onDrop = (event: DragEvent) => {
    const dragged = draggedInto(event)
    if (dragged) send({ type: 'drop', index, ...dragged })
  }
  return (
    <li>
      <button
        type="button"
        className="roost-dock-place"
        data-berth
        data-asked={incoming !== null && member !== undefined}
        aria-pressed={open === index}
        aria-label={creature ? `${creature.species.name}, place ${index + 1}, ${creature.species.role}, ${creature.species.elements.join(' and ')}, power ${creature.power}. Swap` : `Place ${index + 1} is free`}
        onClick={() => send({ type: 'berth', index })}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        {...(incoming && member ? aimHandlers(index) : {})}
        data-testid={`dock-place-${index}`}
      >
        <span className="roost-dock-number" aria-hidden>{index + 1}</span>
        {creature && (
          <>
            <img className="roost-dock-face" src={iconOf(creature.species.sprite)} alt="" draggable={false} />
            <span className="roost-dock-kinds" aria-hidden>
              <Icon src={roleIcon(creature.species.role)} size={16} />
              {creature.species.elements.map((element) => <Icon key={element} src={elementIcon(element)} size={16} />)}
            </span>
            <span className="roost-dock-power" aria-hidden><Icon src={statIcon('power')} size={12} />{creature.power}</span>
          </>
        )}
      </button>
    </li>
  )
}

export const UndoButton = ({ lineup: { undo, canUndo } }: { lineup: Lineup }) => (
  <button type="button" className="btn btn-dark roost-undo" disabled={!canUndo} aria-label="Take back the last change" title="Take back the last change" aria-keyshortcuts="u" onClick={undo} data-testid="team-undo">
    <Icon src={uiIcon('refresh')} className="flip" />
  </button>
)

// The team at the thumb while the stage is out of sight
export function TeamDock({ lineup, members, onSeek, children, ref }: Props & { ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref ?? lineup.dock} className="pixel night roost-dock" aria-label="Your team at hand">
      <TeamPreview lineup={lineup} members={members} onSeek={onSeek} />
      <div className="roost-dock-row">
        <ol className="roost-dock-places">
          {Array.from({ length: TEAM_SIZE }, (_, index) => <Place key={index} index={index} member={members[index]} lineup={lineup} />)}
        </ol>
        <div className="roost-dock-acts">
          <UndoButton lineup={lineup} />
          {children}
        </div>
      </div>
    </section>
  )
}
