import type { CSSProperties } from 'react'
import type { PlaceId, PlaceView } from '@hollowtide/contracts'
import { placeIcon } from '../../../lib/art'
import { SPOTS } from './charted'
import { CROSSING } from './useTravel'

// The ferry goes over the dark water, and the page behind it changes
export function Crossing({ from, to }: { from: PlaceId; to: PlaceView }) {
  const heads = SPOTS[to.id][0] < SPOTS[from][0] ? 'west' : 'east'
  return (
    <div className="crossing" data-heading={heads} style={{ '--lasts': `${CROSSING / 1000}s` } as CSSProperties} role="status" data-testid="crossing">
      <div className="crossing-sea" aria-hidden>
        <img className="crossing-from" src={placeIcon(from, true)} alt="" />
        <img className="crossing-to" src={placeIcon(to.id, true)} alt="" />
        <span className="crossing-ferry"><img src="/chart/ferry.png" alt="" /></span>
      </div>
      <p><span className="crossing-word">On the way to</span> <strong>{to.name}</strong></p>
    </div>
  )
}
