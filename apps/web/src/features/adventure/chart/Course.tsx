import type { CSSProperties } from 'react'
import type { IslandView } from '@hollowtide/contracts'
import { squares } from '../path'
import { courseDots, legBetween, type ChartPlan } from './layout'

// Inked where the ferry has been, pencilled where nobody has
const styleOf = (from: IslandView, to: IslandView) => (!to.unlocked ? 'pencil' : from.completed && to.completed ? 'done' : 'next')

export function Course({ islands, plan, width, height }: { islands: IslandView[]; plan: ChartPlan; width: number; height: number }) {
  return (
    <svg className="course" viewBox={`0 0 ${width} ${height}`} style={{ '--w': width, '--h': height } as CSSProperties} shapeRendering="crispEdges" aria-hidden>
      {islands.slice(1).map((island, i) => {
        const dots = courseDots(legBetween(plan.moorings[i]!, plan.moorings[i + 1]!), plan.islands)
        const kind = styleOf(islands[i]!, island)
        return <path key={island.id} d={squares(dots, kind === 'pencil' ? 1 : 2)} data-kind={kind} />
      })}
    </svg>
  )
}
