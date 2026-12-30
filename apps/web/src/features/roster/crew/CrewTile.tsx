import { useRef, type MouseEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { toast } from '../../../ui/toast'
import { TileFace } from '../CreatureTile'
import { dragOut } from '../team/drag'
import { placeOf } from '../team/lineupState'
import { useFinePointer } from '../team/useFinePointer'
import { twinIn } from '../team/useTeam'
import { tileLabel } from '../tileLabel'
import { figuresOf, useCrew } from './crewContext'
import { useIsPinned, useIsSeen } from './gaze'
import { obstacleOf } from './outlook'
import './crewTile.css'

// A few words for those who listen, the dossier has the rest
function whisperOf(creature: CreatureView, fits: boolean, why: string | undefined, obstacle: string | undefined) {
  return [obstacle && `Cannot come. ${obstacle}`, creature.gist, fits && 'Fits this team.', why].filter(Boolean).join(' ')
}

export function CrewTile({ creature, first }: { creature: CreatureView; first: boolean }) {
  const { lineup: { team, incoming, send }, members, scouting, gaze, unavailable, fit } = useCrew()
  const { id, species } = creature
  const seen = useIsSeen(gaze, id)
  const pinned = useIsPinned(gaze, id)
  const draggable = useFinePointer()
  // The last thing that touched it
  const hand = useRef('')
  const place = placeOf(team, id)
  const obstacle = place === null ? obstacleOf(unavailable, creature) : undefined
  const twin = twinIn(members, creature)
  const look = scouting.lookFor(id)
  const { level, power } = figuresOf(scouting, creature)
  const best = look && look.best !== null ? look.swaps[look.best] : undefined

  function press({ detail }: MouseEvent) {
    // Keys have no way to touch by accident
    const reads = detail > 0 && (fit === 'narrow' || (hand.current !== '' && hand.current !== 'mouse'))
    if (reads) return gaze.open(creature)
    gaze.look(creature)
    if (obstacle) return toast(`${species.name} cannot come. ${obstacle.why}`, { icon: uiIcon('lock') })
    send({ type: 'tile', id, twin })
  }

  return (
    <button
      type="button"
      className="tile roost-crew-tile"
      data-tier={species.tier}
      data-focus-first={first || undefined}
      data-seen={seen}
      data-barred={obstacle !== undefined}
      data-asking={incoming === id}
      aria-pressed={place !== null || incoming === id}
      aria-disabled={obstacle !== undefined || undefined}
      aria-label={tileLabel({ ...creature, level, power }, place)}
      aria-description={whisperOf(creature, look?.fits ?? false, best?.why, obstacle?.why)}
      draggable={draggable && !obstacle}
      onDragStart={(event) => dragOut(event, { id, twin })}
      onPointerDown={({ pointerType }) => { hand.current = pointerType }}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse' && fit !== 'narrow') gaze.arrive(creature, event) }}
      onPointerMove={gaze.pass}
      onPointerLeave={gaze.rest}
      onFocus={({ target }) => { if (target.matches(':focus-visible')) gaze.look(creature) }}
      onClick={press}
      data-testid="pick-tile"
    >
      <TileFace creature={creature} place={place} level={level} power={power} />
      <span className="roost-crew-marks" aria-hidden>
        {place === null && look?.fits && <i data-mark="fits" title="Fits this team"><Icon src={uiIcon('plus')} size={16} /></i>}
        {(look?.strong.length ?? 0) > 0 && <i data-mark="strong" title={`Strong here against ${look!.strong.join(', ')}`}><Icon src={uiIcon('target')} size={16} /></i>}
        {(look?.wary.length ?? 0) > 0 && <i data-mark="wary" title={`Wary of ${look!.wary.join(', ')} here`}><Icon src={elementIcon(look!.wary[0]!)} size={16} /></i>}
      </span>
      {pinned && <span className="roost-crew-pin" aria-hidden><Icon src={uiIcon('bookmark')} size={16} /></span>}
      {twin && place === null && !obstacle && <span className="roost-crew-tag" aria-hidden>Twin is in</span>}
      {obstacle && <span className="roost-crew-tag" data-barred="true" aria-hidden><Icon src={uiIcon('lock')} size={16} />{obstacle.why}</span>}
      {seen && <span className="roost-crew-seen" aria-hidden />}
    </button>
  )
}
