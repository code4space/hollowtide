import type { IslandView } from '@hollowtide/contracts'
import { at, isDrawn, type DrawnName } from '../art'
import { Drawn } from '../Drawn'
import { islandState, landIdOf, landOf } from '../lands'
import type { Point } from '../map/geometry'
import { ISLE_FOOT } from './layout'

const SPOKEN = { locked: 'locked', completed: 'completed', open: 'open' }
const pictureOf = (id: string, locked: boolean): DrawnName => {
  const name = `isle-${landIdOf(id)}${locked ? '-pencil' : ''}`
  return isDrawn(name) ? name : 'isle-drybell'
}

interface Props {
  island: IslandView
  foot: Point
  index: number
  chosen: boolean
  current: boolean
  onChoose: () => void
}

export function ChartIsland({ island, foot, index, chosen, current, onChoose }: Props) {
  const state = islandState(island)
  const [low, high] = island.levels
  return (
    <li className="chart-spot" data-state={state} style={at(foot.x - ISLE_FOOT.x, foot.y - ISLE_FOOT.y)}>
      <button
        type="button"
        className="chart-isle"
        data-state={state}
        aria-pressed={chosen}
        data-focus-first={chosen || undefined}
        aria-label={`${island.name}, levels ${low} to ${high}, ${SPOKEN[state]}`}
        onClick={onChoose}
        data-testid={`island-${island.id}`}
      >
        {chosen && <Drawn name="ring" frames={4} x={4} y={42} className="chart-ring" />}
        <Drawn name={pictureOf(island.id, state === 'locked')} className="isle-art" />
        {state === 'locked' && (
          <>
            <Drawn name="mist-a" x={-2 + (index % 2) * 8} y={34} className="chart-mist" />
            <Drawn name="mist-b" x={48} y={52} className="chart-mist slow" />
          </>
        )}
        {state === 'completed' && <Drawn name={`seal-${landOf(island.id).keepsake}`} x={78} y={52} className="chart-seal" />}
        {current && <Drawn name="flag" frames={4} x={74} y={38} className="chart-flag" />}
        <span className="chart-label">
          <span className="chart-name">{island.name}</span>
          <span className="chart-level">Lv. {low} to {high}</span>
        </span>
      </button>
    </li>
  )
}
