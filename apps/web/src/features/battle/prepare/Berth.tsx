import type { DragEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import { aimHandlers } from '../../roster/team/peek'

interface Props {
  index: number
  id: string
  creature?: CreatureView
  error?: unknown
  open: boolean
  // Somebody asks for this place
  asked: boolean
  wagerable: boolean
  wagered: boolean
  onPress: () => void
  onWager: () => void
  onRemove: () => void
  onDrag?: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
}

export function Berth({ index, id, creature, error, open, asked, wagerable, wagered, onPress, onWager, onRemove, onDrag, onDrop }: Props) {
  const name = creature?.species.name ?? 'Driftkin'
  const promised = creature?.species.source === 'mission'
  return (
    <li className="berth" data-open={open} data-asked={asked} data-wagered={wagerable && wagered && !promised} onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
      <button
        type="button"
        className="berth-spot"
        data-berth
        aria-pressed={open}
        aria-label={`${name}, place ${index + 1}. Swap`}
        aria-keyshortcuts={String(index + 1)}
        draggable={onDrag ? true : undefined}
        onDragStart={onDrag}
        onClick={onPress}
        {...(asked ? aimHandlers(index) : {})}
        data-testid={`berth-${index}`}
      >
        {creature && <Familiar key={creature.id} form={creature.species.sprite} {...whoIs(creature)} className="creature-sprite" scene={{ place: 'player' }} react={asked ? { kind: 'wish', key: id } : null} />}
        <span className="berth-plate">
          <i className="berth-number" aria-hidden>{index + 1}</i>
          {creature ? (
            <>
              <strong>{name}</strong>
              <span className="berth-meta">Lv {creature.level}<span className="berth-power"> Power {creature.power}</span></span>
              <span className="berth-kinds">
                <Icon src={roleIcon(creature.species.role)} label={creature.species.role} />
                {creature.species.elements.map((element) => <Icon key={element} src={elementIcon(element)} label={element} />)}
              </span>
            </>
          ) : (
            <span>{error ? errorMessage(error) : 'Loading...'}</span>
          )}
          <KeyHint name={String(index + 1)} />
        </span>
      </button>
      <button type="button" className="berth-remove" aria-label={`Remove ${name}`} onClick={onRemove} data-testid={`remove-${id}`}>
        <Icon src={uiIcon('close')} />
      </button>
      {wagerable && promised && <span className="wager wager-never" data-testid={`promised-${id}`}>Came by a promise, never a wager</span>}
      {wagerable && creature && !promised && (
        <label className="wager">
          <input type="radio" name="wager" checked={wagered} onChange={onWager} data-testid={`wager-${id}`} />
          Wager
        </label>
      )}
    </li>
  )
}
