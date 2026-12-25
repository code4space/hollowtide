import type { Storey } from './floors'
import { StoreyRow } from './StoreyRow'
import './spire.css'

const FLOORS = 12
const EMPTY: Omit<Storey, 'floor'> = { kind: 'normal', here: false, below: false, checkpoint: false, note: null, milestone: null }

// Stands in until the server answers
export function DarkSpire({ searching }: { searching: boolean }) {
  return (
    <div className="spire-dark" aria-hidden>
      <div className="spire-world">
        <ol>
          {Array.from({ length: FLOORS }, (_, i) => <StoreyRow key={i} storey={{ ...EMPTY, floor: FLOORS - i }} party={null} />)}
        </ol>
        {searching && <span className="spire-watch" />}
        <div className="spire-water" />
        <span className="spire-mist" />
        <span className="spire-gull" />
      </div>
    </div>
  )
}
