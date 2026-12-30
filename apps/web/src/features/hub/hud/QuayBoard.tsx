import { Link, useNavigate } from 'react-router-dom'
import { useShortcuts } from '../../../input/shortcuts'
import type { Place } from '../../../lib/art'
import { hovered, pressed } from '../../../ui/feel'
import { Porthole } from '../../../ui/Porthole'
import { Tooltip } from '../../../ui/Tooltip'
import type { Call } from '../call'
import type { Destination, Mooring } from '../destinations'
import './board.css'

// Whose turn it is to move, so that no two neighbours follow each other
const TURNS = [0, 2, 4, 6, 8, 1, 3, 5, 7, 9]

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
  const seatOf = ({ place }: Destination) => all.findIndex((other) => other.place === place)
  // The tenth is reached with 0, as on the keyboard
  const keyOf = (destination: Destination) => String((seatOf(destination) + 1) % 10)
  useShortcuts(Object.fromEntries(all.map((destination) => [keyOf(destination), {
    label: destination.label,
    run: () => {
      pressed()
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
                <BoardPlace destination={destination} hint={keyOf(destination)} turn={TURNS[seatOf(destination)]!} call={call} lit={lit === destination.place} onLight={onLight} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </nav>
  )
}

const lidOf = ({ state, told }: Destination) => (state === 'locked' || (state === 'new' && !told) ? 'shut' : state === 'new' ? 'opens' : null)

interface PlaceProps { destination: Destination; hint: string; turn: number; call: Call; lit: boolean; onLight: Props['onLight'] }

function BoardPlace({ destination, hint, turn, call, lit, onLight }: PlaceProps) {
  const { place, to, label, note, testId, badge, state, opensWith } = destination
  const called = call.place === place
  const lid = lidOf(destination)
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
      onClick={pressed}
      onPointerEnter={(event) => { hovered(event); on() }}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
    >
      <span className="quayplace-port">
        <Porthole place={place} lid={lid} locked={state === 'locked'} waits={lid === 'opens' || !!badge?.count} turn={turn} />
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
