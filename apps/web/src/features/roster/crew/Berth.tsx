import type { DragEvent, ReactNode } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import type { Gaze } from './gaze'

interface Props {
  index: number
  id: string
  creature?: CreatureView
  figures?: { level: number; power: number }
  error?: unknown
  open: boolean
  // Somebody asks for this place
  asked: boolean
  // Just hopped in
  fresh: boolean
  gaze: Gaze
  // Stands below the plate, and lights the berth when marked
  extra?: ReactNode
  marked?: boolean
  onPress: () => void
  onRemove: () => void
  onDrag?: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
}

export function Berth({ index, id, creature, figures = creature, error, open, asked, fresh, gaze, extra, marked = false, onPress, onRemove, onDrag, onDrop }: Props) {
  const name = creature?.species.name ?? 'Driftkin'
  const react = asked ? { kind: 'wish', key: `asked-${id}` } as const : fresh ? { kind: 'greet', key: id } as const : null
  return (
    <li className="berth" data-open={open} data-asked={asked} data-fresh={fresh} data-wagered={marked} onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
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
        onPointerEnter={(event) => { if (creature && !asked && event.pointerType === 'mouse') gaze.arrive(creature, event) }}
        onPointerMove={gaze.pass}
        onPointerLeave={gaze.rest}
        onFocus={({ target }) => { if (creature && !asked && target.matches(':focus-visible')) gaze.look(creature) }}
        data-testid={`berth-${index}`}
      >
        {creature && <Familiar key={creature.id} form={creature.species.sprite} {...whoIs(creature)} className="creature-sprite" scene={{ place: 'player' }} react={react} />}
        <span className="berth-plate">
          <i className="berth-number" aria-hidden>{index + 1}</i>
          {creature ? (
            <>
              <strong>{name}</strong>
              <span className="berth-meta">Lv {figures?.level}<span className="berth-power"> Power {figures?.power}</span></span>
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
      {extra}
    </li>
  )
}
