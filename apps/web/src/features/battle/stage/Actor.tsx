import type { CSSProperties } from 'react'
import type { UnitView } from '@hollowtide/contracts'
import { CreatureImage } from '../../../ui/CreatureImage'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import type { Placement } from './layout'
import type { Staging } from './staging'

interface Props {
  unit: UnitView
  place: Placement
  staging: Staging
  index: number
  active: boolean
  missing: boolean
  cracked: boolean
}

const ALLIES_IN_FRONT = 500
const STEPPED_OUT = 1040

export function Actor({ unit, place, staging, index, active, missing, cracked }: Props) {
  const { x, feet, size, scale, body } = place
  const view = unit.side === 0 ? 'back' : 'front'
  const moving = staging.dx !== 0 || staging.dy !== 0
  const ground = body.y + body.h
  const style = {
    left: Math.round(x - size / 2), top: feet - size, width: size, height: size,
    zIndex: moving ? STEPPED_OUT : Math.min(499, Math.round(ground / 2)) + (unit.side === 0 ? ALLIES_IN_FRONT : 0),
    transform: `translate(${staging.dx}px, ${staging.dy}px)`,
    '--sprite-size': `${size}px`,
    '--s': `${scale}px`,
    '--middle': `${body.x + body.w / 2 - (x - size / 2)}px`,
    '--ground': `${ground - (feet - size)}px`,
    '--half': `${body.w / 2}px`,
    '--tall': `${body.h}px`,
    // unsynced breathing
    '--breath': `${-0.23 * index}s`,
    '--order': index,
  } as CSSProperties
  const width = body.w / scale

  return (
    <div
      className="actor"
      style={style}
      data-side={unit.side}
      // falls after the blow lands
      data-fainted={unit.hp <= 0 && !staging.hurtKey}
      data-broken={unit.broken}
      data-fogged={unit.effects.fogged || unit.effects.hidden}
      data-taunting={unit.effects.taunting}
      data-active={active}
      data-shifting={staging.shifting}
      data-sleeping={unit.status?.kind === 'sleep'}
      aria-hidden
    >
      <span className="ground-shadow" data-size={width > 74 ? 'large' : width > 54 ? 'middle' : 'small'} />
      {(active || unit.effects.taunting) && unit.hp > 0 && <span className="ground-ring" />}
      <div className="actor-body">
        {/* remount restarts the recoil */}
        <div key={staging.hurtKey} className={staging.hurtKey ? 'actor-hit hit' : 'actor-hit'}>
          {missing ? (
            <CreatureImage sprite={unit.sprite} name={unit.name} element={unit.elements[0]!} alt="" />
          ) : (
            <>
              <CreatureSprite sprite={unit.sprite} view={view} pose={staging.pose} />
              {staging.hurtKey && <CreatureSprite sprite={unit.sprite} view={view} pose="hurt" className="flash" />}
            </>
          )}
        </div>
        {unit.barrier > 0 && <span className="shell" style={{ width: body.w + 10 * scale, height: body.h + 6 * scale }} />}
        {cracked && <span className="crack" />}
      </div>
      {active && unit.hp > 0 && <span className="turn-marker" style={{ top: body.y - (feet - size) - 5 * scale }} />}
    </div>
  )
}
