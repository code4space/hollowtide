import { useState, type CSSProperties } from 'react'
import type { Places } from '../../stage/layout'
import { foesOf, isRaised } from '../figure'
import type { Point, PropsOnStage } from '../types'
import { boltsOf, LIGHTNING, NONE, spentAfter, type Bolt } from './bolts'
import { browOf } from './scene'

const CLOUD = { w: 64, h: 36, over: 4 }
const RING = { w: 92, h: 30, low: 18 }
const DOT = { every: 8, most: 22 }
const MOST = 2

interface Sight { places: Places; lead: string; brow: Point; scale: number }
// Where a cloud hangs over somebody
function over({ places, lead, brow, scale }: Sight, unit: string): Point {
  const { x, feet, body } = places[unit]!
  return unit === lead ? [x + brow[0] * scale, feet + brow[1] * scale] : [body.x + body.w / 2, body.y - CLOUD.over * scale]
}
const whole = (value: number, scale: number) => Math.round(value / scale) * scale

// Every arch is one Guard, and the last one ends at the eel
function Way({ sight, bolt: { unit, way } }: { sight: Sight; bolt: Bolt }) {
  const { scale } = sight
  let n = 0
  return way.flatMap((next, hop) => {
    const [ax, ay] = over(sight, hop ? way[hop - 1]! : unit)
    const [bx, by] = over(sight, next)
    const lift = CLOUD.h * 0.5 * scale
    const high = (16 + Math.abs(bx - ax) / scale * 0.1) * scale
    const count = Math.min(DOT.most, Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / scale / DOT.every)))
    const isLast = hop === way.length - 1
    return Array.from({ length: count }, (_, i) => {
      const share = (i + 1) / count
      const [x, y] = [ax + (bx - ax) * share, ay - lift + (by - ay) * share - Math.sin(share * Math.PI) * high]
      return <i key={`${hop} ${i}`} className="tempest-dot" data-stop={i === count - 1 ? (isLast ? 'eel' : 'turn') : undefined} style={{ left: whole(x, scale), top: whole(y, scale), '--n': n++ } as CSSProperties} />
    })
  })
}

// Lightning strikes a turn, so its cloud hangs over whoever has it, and wanders when somebody guards
export function Storms({ battle, frame, places, scale }: PropsOnStage) {
  const [spent, setSpent] = useState(NONE)
  const now = spentAfter(spent, battle, frame)
  if (now !== spent) setSpent(now)
  const lead = foesOf(battle)[0]!
  if (battle.winner !== null || frame?.entrance) return null
  const sight = { places, lead: lead.id, brow: browOf(battle.boss?.phase ?? 1, isRaised(lead)), scale }
  const bolts = boltsOf(battle, now)
  const { action, boss } = frame ?? {}
  const charges = action?.skillId === LIGHTNING && action.phase === 'ready'
  return (
    <div className="tempest-storms" data-quiet={boss?.moment || frame?.cutIn ? true : undefined}>
      {bolts.map((bolt, i) => {
        const [x, y] = over(sight, bolt.unit)
        const { feet } = places[bolt.unit]!
        const isDue = charges && action.targets.includes(bolt.unit)
        const near = bolt.unit === lead.id ? 'found' : bolt.way.length === 1 ? 'next' : bolt.way.length ? 'far' : 'lost'
        return (
          <div key={MOST - bolts.length + i} data-near={near} data-due={isDue || undefined} className="tempest-storm">
            {i === bolts.length - 1 && <Way sight={sight} bolt={bolt} />}
            {near !== 'found' && <i className="tempest-ring" style={{ transform: `translate3d(${whole(x - (RING.w / 2) * scale, scale)}px, ${whole(feet - RING.low * scale, scale)}px, 0)` }} />}
            <i className="tempest-cloud" data-testid="storm" data-unit={bolt.unit} style={{ transform: `translate3d(${whole(x - (CLOUD.w / 2) * scale, scale)}px, ${whole(y - CLOUD.h * scale, scale)}px, 0)` }} />
          </div>
        )
      })}
    </div>
  )
}
