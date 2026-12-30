import type { CSSProperties } from 'react'
import { foesOf, isRaised } from '../figure'
import type { PropsOnStage } from '../types'
import { LIGHTNING } from './bolts'
import SHEETS from './sheets.json'

const TAIL = { move: 'tailSnap', w: SHEETS.tail.width, h: SHEETS.tail.height, tip: [92, 622] } as const
const SKY = 'wholeSky'

// One bolt, down to somebody's feet
export function Bolt({ x, y, look = 0, late = 0 }: { x: number; y: number; look?: number; late?: number }) {
  return <i className="tempest-bolt" style={{ left: x, top: y, '--look': look, '--late': `${late}ms` } as CSSProperties} />
}

// Its other end, from the other side of the sky
function Tail({ frame, places, scale, wide }: PropsOnStage) {
  const { action } = frame ?? {}
  const target = action?.skillId === TAIL.move ? places[action.targets[0] ?? ''] : undefined
  if (!action || !target) return null
  const { x, y, w, h } = target.body
  return (
    <div className="tempest-tail" data-way={action.phase} style={{ left: Math.round(x + w / 2 - TAIL.tip[0] * scale), top: Math.round(y + h * 0.5 - TAIL.tip[1] * scale), width: TAIL.w * scale, height: TAIL.h * scale, '--hang': wide ? 56 : -44 } as CSSProperties}><i /></div>
  )
}

export function Strikes(props: PropsOnStage) {
  const { battle, frame, places } = props
  const { action, boss } = frame ?? {}
  const lead = foesOf(battle)[0]!
  const home = places[lead.id]!
  const flies = action && action.phase !== 'ready'
  const struck = flies && (action.skillId === LIGHTNING || (action.skillId === SKY && !boss?.answered)) ? action.targets.filter((id) => id !== lead.id) : []
  const pulls = isRaised(lead) || (action?.skillId === SKY && !flies)
  const sky = action?.skillId === SKY && flies ? (boss?.answered ? 'fails' : action.phase === 'strike' ? 'falls' : 'lies') : null
  return (
    <>
      <Tail {...props} />
      {action?.phase === 'strike' && struck.map((id, i) => { const { x, y, w, h } = places[id]!.body; return <Bolt key={id} x={Math.round(x + w / 2)} y={Math.round(y + h)} look={i} late={action.skillId === SKY ? 380 + i * 90 : 0} /> })}
      {pulls && battle.winner === null && <i className="tempest-tight" style={{ left: home.x, top: home.feet }} />}
      {sky && <div className="tempest-room tempest-sky" data-way={sky}><i /></div>}
    </>
  )
}
