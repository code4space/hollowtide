import type { CSSProperties } from 'react'
import { luck } from '../../fx/show/kit'
import { foesOf } from '../figure'
import type { PropsOnStage } from '../types'
import { STORM } from './body'
import { bubbled, heldFriend } from './breath'

const SPOUTS = [[6, 0, 0], [24, 240, 0], [44, 90, 0], [88, 160, 0], [97, 320, 0], [15, 420, 1], [80, 520, 1]] as const
const EMBERS = 14
const SHARDS = 9
const LAST_BREATH = ['float1', 'float3', 'float2', 'float3', 'float1', 'float2'] as const

const style = (values: Record<string, string | number>) => values as CSSProperties
type Middle = { left: number; top: number }

function HatFlies({ scale, at }: { scale: number; at: Middle }) {
  return (
    <div className="furnace-hat" style={{ left: at.left, top: at.top }}>
      <b><i /></b>
      {Array.from({ length: 8 }, (_, i) => <u key={i} style={style({ '--x': `${(luck(i) - 0.5) * 120 * scale}px`, '--y': `${-(30 + luck(i + 5) * 90) * scale}px`, '--late': `${i * 26}ms` })} />)}
    </div>
  )
}

// What the broken bubble costs its owner
function Splinters({ from, to, scale }: { from: Middle; to: Middle; scale: number }) {
  return (
    <div className="furnace-splinters" style={from}>
      {Array.from({ length: SHARDS }, (_, i) => {
        const [dx, dy] = [to.left - from.left + (luck(i) - 0.5) * 90 * scale, to.top - from.top + (luck(i + 9) - 0.5) * 60 * scale]
        return <i key={i} style={style({ '--x': `${dx}px`, '--y': `${dy}px`, '--turn': `${Math.atan2(dy, dx)}rad`, '--late': `${i * 14}ms` })} />
      })}
    </div>
  )
}

// Hat off, floor open, storm, and the longest breath in the world
export function FurnaceMoments({ battle, frame, places, scale, still }: PropsOnStage) {
  const lead = foesOf(battle)[0]!
  const { action, boss: cue } = frame ?? {}
  const phase = battle.boss?.phase ?? 1
  const middle = (id: string): Middle => { const { body } = places[id]!; return { left: body.x + body.w / 2, top: body.y + body.h * 0.55 } }
  const home = middle(lead.id)
  const turns = cue?.moment === 'turns' && !still
  const blows = action?.skillId === STORM && action.phase !== 'ready'
  const friend = heldFriend(battle) ? undefined : bubbled(battle)
  const leaves = (cue?.moment === 'sinks' || cue?.moment === 'sleeps') && !still
  return (
    <>
      {phase > 1 && !still && <div className="furnace-embers">{Array.from({ length: EMBERS }, (_, i) => <i key={i} style={style({ left: `${luck(i) * 100}%`, '--late': luck(i + 3), '--sway': `${(luck(i + 8) - 0.5) * 60}px` })} />)}</div>}
      {turns && phase === 2 && <HatFlies scale={scale} at={{ left: home.left + 48 * scale, top: home.top - 90 * scale }} />}
      {turns && phase === 3 && <div className="furnace-spouts">{SPOUTS.map(([x, late, near], i) => <b key={i} data-near={near || undefined} style={style({ left: `${x}%`, top: places[lead.id]!.feet + (near ? 40 : -20) * scale, '--late': `${late}ms` })}><i /></b>)}</div>}
      {blows && <div className="furnace-storm" data-still={still || undefined}><i /><i /></div>}
      {friend && frame?.hurt === lead.id && !still && <Splinters from={middle(friend)} to={home} scale={scale} />}
      {leaves && <div className="furnace-leaves" style={{ left: home.left - 24 * scale, top: home.top }}>{LAST_BREATH.map((name, i) => <i key={i} data-float={name} style={style({ '--x': `${(luck(i + 2) - 0.6) * 170 * scale}px`, '--late': `${i * 330}ms` })} />)}</div>}
    </>
  )
}
