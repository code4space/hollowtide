import type { RungView } from '@hollowtide/contracts'
import { shapeOf, spokenRank, type Shape } from './ranks'
import './pips.css'

// o is the outline, f the face, l where the light falls
const COIN = ['.ooooo.', 'olllffo', 'olffffo', 'offfffo', 'offffFo', 'offFFFo', '.ooooo.']
const GEM = ['....o....', '...olo...', '..olffo..', '.olffffo.', 'olfffffFo', '.offffFo.', '..offFo..', '...oFo...', '....o....']
const CROWN = ['.o...o...o.', 'olo.olo.olo', 'olfolffolfo', 'ollffffffFo', 'olfffffffFo', 'offffffffFo', 'oFFFFFFFFFo', '.ooooooooo.']
const SHAPES: Record<Shape, readonly string[]> = { coin: COIN, gem: GEM, crown: CROWN }

function Pip({ shape, on, fresh }: { shape: Shape; on: boolean; fresh: boolean }) {
  const rows = SHAPES[shape]
  const [width, height] = [rows[0]!.length, rows.length]
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: `calc(${width} * var(--u))`, height: `calc(${height} * var(--u))` }} shapeRendering="crispEdges" data-shape={shape} data-on={on} data-fresh={fresh || undefined}>
      {rows.flatMap((row, y) => [...row].map((ink, x) => ink !== '.' && <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} className={`roost-pip-${ink === 'F' ? 'shade' : ink}`} />))}
    </svg>
  )
}

interface Props { rank: number; max: number; rungs: readonly RungView[]; fresh?: boolean }

// Coins for plain ranks, a gem and a crown where something opens
export const Pips = ({ rank, max, rungs, fresh = false }: Props) => (
  <span className="roost-pips" role="img" aria-label={spokenRank(rank, max, rungs)}>
    {Array.from({ length: max }, (_, index) => <Pip key={index} shape={shapeOf(index + 1, rungs)} on={index < rank} fresh={fresh && index === rank - 1} />)}
  </span>
)
