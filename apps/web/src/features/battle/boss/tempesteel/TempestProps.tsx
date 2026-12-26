import type { CSSProperties } from 'react'
import { foesOf } from '../figure'
import type { PropsOnStage } from '../types'
import { isDown, UP } from './scene'
import { Storms } from './Storms'
import { Strikes } from './Strikes'
import { TempestMoments } from './TempestMoments'
import './tempest.css'

// What hangs, falls or floats in each phase
function Air({ battle, places, scale }: PropsOnStage) {
  const [lead] = foesOf(battle)
  const phase = battle.boss?.phase ?? 1
  const ground = places[lead!.id]!.feet - (lead!.hp <= 0 || isDown(lead!) ? 0 : UP[phase]) * scale
  if (phase === 1) return null
  if (phase === 3) return <div className="tempest-room"><i className="tempest-drops" /><i className="tempest-drops" data-near /></div>
  return (
    <>
      <div className="tempest-lid" style={{ top: ground }}><i /></div>
      <div className="tempest-room"><i className="tempest-rain" /><i className="tempest-rain" data-near /></div>
    </>
  )
}

export function TempestProps(props: PropsOnStage) {
  return (
    <div className="tempest-props" data-still={props.still || undefined} style={{ '--s': `${props.scale}px` } as CSSProperties} aria-hidden>
      <Air {...props} />
      <Storms {...props} />
      <Strikes {...props} />
      <TempestMoments {...props} />
    </div>
  )
}
