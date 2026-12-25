import { Link, useNavigate } from 'react-router-dom'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input/shortcuts'
import { emblemOf, uiIcon, type Place } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Tooltip } from '../../../ui/Tooltip'
import type { Call } from '../call'
import type { Destination, Mooring } from '../destinations'
import './board.css'

interface Props {
  moorings: Mooring[]
  call: Call
  // Place the pointer rests on, here or in the scene
  lit: Place | null
  onLight: (place: Place | null) => void
}

export function QuayBoard({ moorings, call, lit, onLight }: Props) {
  const navigate = useNavigate()
  const all = moorings.flatMap(({ places }) => places)
  const keyOf = ({ place }: Destination) => String(all.findIndex((other) => other.place === place) + 1)
  useShortcuts(Object.fromEntries(all.map((destination) => [keyOf(destination), {
    label: destination.label,
    run: () => {
      audio.play('click')
      void navigate(destination.to)
    },
  }])), { title: 'Places' })

  return (
    <nav className="quayboard" aria-label="Places">
      <div className="timber quayboard-planks">
        {moorings.map(({ name, places }) => (
          <ul key={name} aria-label={name} style={{ flexGrow: places.length }}>
            {places.map((destination) => (
              <li key={destination.place}>
                <BoardPlace destination={destination} hint={keyOf(destination)} call={call} lit={lit === destination.place} onLight={onLight} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </nav>
  )
}

interface PlaceProps { destination: Destination; hint: string; call: Call; lit: boolean; onLight: Props['onLight'] }

function BoardPlace({ destination, hint, call, lit, onLight }: PlaceProps) {
  const { place, to, label, note, testId, badge, state, opensWith } = destination
  const called = call.place === place
  const [on, off] = [() => onLight(place), () => onLight(null)]
  const link = (
    <Link
      className="quayplace"
      to={to}
      data-state={state}
      data-lit={lit}
      data-called={called}
      // The call carries the id while it leads here
      data-testid={call.testId === testId ? undefined : testId}
      onClick={() => audio.play('click')}
      onPointerEnter={on}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
    >
      <span className="quayplace-port">
        <img src={emblemOf(place)} alt="" draggable={false} />
        <img src={emblemOf(place, true)} alt="" draggable={false} />
        {state === 'locked' && <Icon src={uiIcon('lock')} />}
      </span>
      <strong>{label}</strong>
      {state === 'locked' && <span className="sr-only">, locked. </span>}
      {state === 'new' && !badge?.count && <span className="quayplace-new">New</span>}
      <span className="quayplace-note">{note}</span>
      {!!badge?.count && (
        <span className="badge-count">
          {badge.count}
          <span className="sr-only"> {badge.label}</span>
        </span>
      )}
      <span className="keycap key-hint" aria-hidden>{hint}</span>
    </Link>
  )
  return opensWith ? <Tooltip tip={<><b>First</b><br />{opensWith}</>}>{link}</Tooltip> : link
}
