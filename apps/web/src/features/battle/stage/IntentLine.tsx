import type { CSSProperties } from 'react'
import type { BattleView, UnitView } from '@hollowtide/contracts'
import { intentTargets } from './intentTargets'
import type { Placement, Places } from './layout'

const DOTS = 15
const chest = ({ body }: Placement) => ({ x: body.x + body.w / 2, y: body.y + body.h * 0.4 })

function Line({ from, to }: { from: Placement; to: Placement }) {
  const [start, end] = [chest(from), chest(to)]
  const lift = Math.min(90, Math.abs(end.x - start.x) * 0.22 + 20)
  return Array.from({ length: DOTS }, (_, i) => {
    const share = (i + 1) / DOTS
    const style = {
      left: Math.round(start.x + (end.x - start.x) * share), top: Math.round(start.y + (end.y - start.y) * share - Math.sin(share * Math.PI) * lift),
      '--i': i,
    } as CSSProperties
    return <i key={i} data-last={i === DOTS - 1} style={style} />
  })
}

interface Props {
  battle: BattleView
  // The one looked at speaks up, the others stay faint
  unitId: string | null
  // Between the moves nobody announces anything
  playing: boolean
  places: Places
}

export function IntentLines({ battle, unitId, playing, places }: Props) {
  const speaks = (unit: UnitView) => unit.id === unitId
  const faint = (unit: UnitView) => !playing && unit.side === 1 && !speaks(unit)
  return battle.units.filter((unit) => unit.intent && places[unit.id] && (speaks(unit) || faint(unit))).map((unit) => {
    const targets = intentTargets(battle, unit).filter(({ id }) => id !== unit.id && places[id])
    // Meant for everybody: the plates say so
    if (faint(unit) && targets.length !== 1) return null
    return (
      <div key={unit.id} className="intent-line" data-danger={unit.intent!.danger} data-faint={faint(unit) || undefined} aria-hidden>
        {targets.map(({ id }) => <Line key={id} from={places[unit.id]!} to={places[id]!} />)}
      </div>
    )
  })
}
