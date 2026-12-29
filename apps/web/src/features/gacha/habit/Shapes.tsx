import type { ShadowView } from '@hollowtide/contracts'
import type { Spot } from '../../../stage/canvas'

interface Props { spots: readonly Spot[]; looked: ShadowView['index'] | null; onLook: (index: ShadowView['index'] | null) => void; onCall: (index: ShadowView['index']) => void }

// The shapes in the water answer a finger as well. Keys and readers use the cards below
export const Shapes = ({ spots, looked, onLook, onCall }: Props) => (
  <div className="shapes" aria-hidden>
    {spots.map(([x, y], i) => {
      const index = i as ShadowView['index']
      return <button key={i} type="button" tabIndex={-1} className="risen-shape" style={{ left: x, top: y }} data-looked={looked === index || undefined} onPointerEnter={() => onLook(index)} onPointerLeave={() => onLook(null)} onClick={() => onCall(index)} data-testid={`shape-${index}`} />
    })}
  </div>
)
