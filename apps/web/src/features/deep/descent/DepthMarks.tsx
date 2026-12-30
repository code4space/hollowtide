import type { DepthView } from '@hollowtide/contracts'
import { counted } from '../../../lib/counted'
import '../floats.css'

const STATES = { locked: 'not yet', open: 'open', beaten: 'done' } as const
const lineOf = ({ level, best, state }: DepthView) => (state === 'beaten' && best ? counted(best, 'round') : `Level ${level}`)

// Three glass floats on one rope
export function DepthMarks({ depths }: { depths: DepthView[] }) {
  return (
    <ol className="floats" aria-label="Depths">
      {depths.map((depth) => (
        <li key={depth.depth} data-state={depth.state}>
          <i className="float" aria-hidden />
          <strong>{depth.name}</strong>
          <span>{lineOf(depth)}</span>
          <span className="sr-only">, {STATES[depth.state]}</span>
        </li>
      ))}
    </ol>
  )
}
