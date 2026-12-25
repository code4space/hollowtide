import type { CSSProperties } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { intentTargets } from './intentTargets'
import type { Placement, Places } from './layout'

const DOTS = 15
const chest = ({ body }: Placement) => ({ x: body.x + body.w / 2, y: body.y + body.h * 0.4 })

export function IntentLine({ battle, unitId, places }: { battle: BattleView; unitId: string | null; places: Places }) {
  const unit = battle.units.find(({ id }) => id === unitId)
  const start = unit && places[unit.id]
  if (!unit?.intent || !start) return null
  const from = chest(start)
  return (
    <div className="intent-line" data-danger={unit.intent.danger} aria-hidden>
      {intentTargets(battle, unit).filter(({ id }) => id !== unit.id && places[id]).flatMap(({ id }) => {
        const to = chest(places[id]!)
        const lift = Math.min(90, Math.abs(to.x - from.x) * 0.22 + 20)
        return Array.from({ length: DOTS }, (_, i) => {
          const share = (i + 1) / DOTS
          const style = {
            left: Math.round(from.x + (to.x - from.x) * share), top: Math.round(from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * lift),
            '--i': i,
          } as CSSProperties
          return <i key={`${id}${i}`} data-last={i === DOTS - 1} style={style} />
        })
      })}
    </div>
  )
}
