import { useEffect, type CSSProperties } from 'react'
import { luck } from '../../fx/show/kit'
import { foesOf } from '../figure'
import { pictureFrom } from '../pictures'
import type { PropsOnStage } from '../types'
import { BODY, STORM } from './body'
import { breathOf } from './breath'
import { Cork } from './Cork'
import { FurnaceMoments } from './FurnaceMoments'
import { spotOn } from './spots'
import './furnace.css'

const AHEAD = [...Object.values(BODY).flatMap((name) => [name, `${name}-far`, `${name}-close`]), 'end', 'bubble', 'hat', 'puff-hot', 'spout', 'hail', 'hail-near', ...[2, 3].flatMap((phase) => ['sky', 'moon', 'far', 'ground', 'basin', 'near-left', 'near-right'].map((name) => `${name}${phase}`))]
const SPARKS = 20
const CHIMNEY = 3

// The light goes where the air goes
function Inhale(props: PropsOnStage) {
  const { battle, frame, scale, wide, still } = props
  const lead = foesOf(battle)[0]!
  const breath = breathOf(battle, lead)
  const holds = frame?.action?.skillId === STORM && frame.action.phase === 'ready'
  const size = holds ? 3 : breath?.size ?? 0
  const cue = frame?.boss
  if (!size && cue?.burst !== 0) return <i className="furnace-veil" />
  const mouth = spotOn(props, `in${size || 3}r0`, 'mouth')
  return (
    <>
      <i className="furnace-veil" data-size={size || 3} />
      {!still && !holds && cue?.burst === undefined && (
        <div className="furnace-draught" data-size={size} style={mouth}>
          {Array.from({ length: SPARKS }, (_, i) => {
            const [far, off] = [luck(i) * 150 + 90, (luck(i + 40) - 0.5) * 150]
            const [x, y] = wide ? [i % 5 ? -far : far, off] : [off * 0.8, i % 5 ? far * 0.8 : -far * 0.6]
            return <i key={i} data-streak={i % 4 === 0 || undefined} style={{ '--x': `${x * scale}px`, '--y': `${y * scale}px`, '--late': luck(i + 7), '--turn': `${Math.atan2(-y, -x)}rad` } as CSSProperties} />
          })}
        </div>
      )}
    </>
  )
}

// Still somebody's kiln, up there
function Smoke(props: PropsOnStage) {
  const { battle, frame, still } = props
  const lead = foesOf(battle)[0]!
  if (still || battle.boss?.phase !== 1 || lead.hp <= 0 || frame?.entrance || frame?.boss?.poses?.[lead.id]) return null
  const breath = breathOf(battle, lead)
  return (
    <div className="furnace-smoke" data-pants={breath?.size} style={spotOn(props, breath ? `in${breath.size}r0` : lead.broken ? 'daze0' : 'idle0', 'stack')}>
      {Array.from({ length: CHIMNEY }, (_, i) => <i key={i} style={{ '--late': i / CHIMNEY } as CSSProperties} />)}
    </div>
  )
}

export function FurnaceProps(props: PropsOnStage) {
  const { frame, scale } = props
  // The next phase waits behind the curtain
  useEffect(() => { for (const name of AHEAD) void pictureFrom(`/sleepers/fugurnace/${name}.png`).catch(() => undefined) }, [])
  const burst = frame?.boss?.burst
  return (
    <div className="furnace-props" style={{ '--s': `${scale}px` } as CSSProperties} aria-hidden>
      <Inhale {...props} />
      <Smoke {...props} />
      <FurnaceMoments {...props} />
      {burst !== undefined && burst > 0 && <Cork {...props} lands={burst > 1} />}
    </div>
  )
}
