import type { ExpeditionView } from '@hollowtide/contracts'
import { Drawn } from '../Drawn'
import { squares, stepsAlong } from '../path'
import { WORLD, type Trail } from './geometry'
import { holds, trailState, type TrailState } from './trailState'

const SPACING = { open: 6, shut: 8, walked: 8, plain: 8 }
const CLEAR_OF_PLACES = { from: 13, to: 12 }
// Lights run along an open way in three groups
const RUNNERS = [0, 1, 2]

function Dots({ trail, state }: { trail: Trail; state: TrailState }) {
  const points = stepsAlong(trail.path, SPACING[state], CLEAR_OF_PLACES)
  if (state !== 'open') return <path d={squares(points, 2)} />
  return (
    <>
      <path className="trail-edge" d={squares(points, 4)} />
      {RUNNERS.map((group) => <path key={group} className="trail-light" d={squares(points.filter((_, i) => i % RUNNERS.length === group), 2)} style={{ animationDelay: `${group * 0.24}s` }} />)}
    </>
  )
}

export function Trails({ trails, expedition }: { trails: Trail[]; expedition: ExpeditionView | null }) {
  return (
    <>
      <svg className="trails" viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} shapeRendering="crispEdges" aria-hidden>
        {trails.map((trail) => {
          const state = trailState(trail, expedition)
          return <g key={trail.id} data-trail={state} data-ends={trail.ends.join(' ')}><Dots trail={trail} state={state} /></g>
        })}
      </svg>
      {trails.filter(({ wind }) => wind).map((trail) => {
        const middle = trail.path[Math.round(trail.path.length / 2)]!
        const held = holds(trail, expedition?.wind)
        return <Drawn key={trail.id} name={`wind-${trail.wind!}${held ? '' : '-off'}`} x={middle.x - 10} y={middle.y - 17} className="wind-tag" />
      })}
    </>
  )
}
