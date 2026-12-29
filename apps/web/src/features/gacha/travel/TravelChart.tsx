import { useState, type CSSProperties } from 'react'
import type { GachaState, PlaceId, PlaceView } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { placeIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { Courses } from './Courses'
import { DRAWINGS, SPOTS } from './charted'
import { PlaceCard } from './PlaceCard'
import { placeIn } from './useTravel'

const at = (id: PlaceId) => ({ '--left': `${SPOTS[id][0]}%`, '--top': `${SPOTS[id][1]}%` }) as CSSProperties

function Pin({ place: { id, name, open, look, kinds }, here, chosen, onChoose }: { place: PlaceView; here: boolean; chosen: boolean; onChoose: () => void }) {
  const { drawn, pencil, size: [wide, high] } = DRAWINGS[id]
  return (
    <button type="button" className="chart-pin" style={at(id)} aria-pressed={chosen} data-focus-first={chosen || undefined} data-open={open} data-here={here || undefined} onClick={onChoose} data-testid={`pin-${id}`}
      aria-label={`${name}${here ? ', you are here' : ''}${open ? `, ${kinds.befriended} of ${kinds.all} kinds in your crew${look ? ', something to find today' : ''}` : ', not open yet'}`}
    >
      <img className="pin-land" src={open ? drawn : pencil} alt="" style={{ '--wide': wide, '--high': high } as CSSProperties} draggable={false} />
      <span className="pin-name"><Icon src={open ? placeIcon(id) : uiIcon('lock')} />{name}</span>
      {open && look && <i className="pin-glint" aria-hidden />}
      {here && <img className="pin-ferry" src="/chart/ferry.png" alt="" draggable={false} />}
    </button>
  )
}

interface Props { state: GachaState; start: PlaceId; error: unknown; onGo: (id: PlaceId) => void; onClose: () => void }

// Three places on one sheet, and the card of the one that is looked at
export function TravelChart({ state, start, error, onGo, onClose }: Props) {
  const [chosen, setChosen] = useState(start)
  const place = placeIn(state, chosen) ?? placeIn(state, state.place)!
  return (
    <Modal title="Where to listen" width="wide" onClose={onClose} testId="travel-chart">
      <div className="travel">
        <div className="hollow-chart" role="group" aria-label="The three hollows">
          <Courses />
          {state.places.map((one) => <Pin key={one.id} place={one} here={one.id === state.place} chosen={one.id === place.id} onChoose={() => { audio.play('page'); setChosen(one.id) }} />)}
        </div>
        {error ? <p className="travel-error" role="alert">{errorMessage(error)}</p> : null}
        <PlaceCard key={place.id} place={place} state={state} onGo={() => onGo(place.id)} onClose={onClose} />
      </div>
    </Modal>
  )
}
