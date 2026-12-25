import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { UnitView } from '@hollowtide/contracts'
import type { Scene } from '../../../life/temper'
import { STAGED } from '../../../life/staged'
import { whoFights } from '../../../life/who'
import { Familiar } from '../../../life/Familiar'
import { CreatureImage } from '../../../ui/CreatureImage'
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
  // Somebody on its side is close to falling
  friendLow: boolean
  outcome?: Scene['outcome']
}

const ALLIES_IN_FRONT = 500
const STEPPED_OUT = 1040
const TIRED = 0.3

// Thrown back again by every blow
function useRecoil(hurtKey: string | undefined) {
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = body.current
    if (!box) return
    box.classList.remove('hit')
    if (!hurtKey) return
    // Restarts the animation
    void box.offsetWidth
    box.classList.add('hit')
  }, [hurtKey])
  return body
}

function actOf(unit: UnitView, staging: Staging) {
  if (staging.pose === 'idle' && unit.status?.kind === 'sleep') return 'slumber'
  return STAGED[staging.pose]
}

export function Actor({ unit, place, staging, index, active, missing, cracked, friendLow, outcome }: Props) {
  const recoil = useRecoil(staging.hurtKey)
  const decided = outcome && unit.hp > 0 ? outcome : undefined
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
      aria-hidden
    >
      <span className="ground-shadow" data-size={width > 74 ? 'large' : width > 54 ? 'middle' : 'small'} />
      {(active || unit.effects.taunting) && unit.hp > 0 && <span className="ground-ring" />}
      <div className="actor-body">
        <div ref={recoil} className="actor-hit">
          {missing ? (
            <CreatureImage sprite={unit.sprite} name={unit.name} element={unit.elements[0]!} alt="" />
          ) : (
            <Familiar
              form={unit.sprite}
              {...whoFights(unit)}
              className="creature-sprite"
              view={view}
              hold={actOf(unit, staging)}
              scene={{ place: decided ? 'result' : 'battle', outcome: decided, tired: unit.hp > 0 && unit.hp < unit.maxHp * TIRED, friendLow }}
              react={decided ? { kind: decided === 'won' ? 'win' : 'lose', key: unit.id } : null}
            />
          )}
        </div>
        {unit.barrier > 0 && <span className="shell" style={{ width: body.w + 10 * scale, height: body.h + 6 * scale }} />}
        {cracked && <span className="crack" />}
      </div>
      {active && unit.hp > 0 && <span className="turn-marker" style={{ top: body.y - (feet - size) - 5 * scale }} />}
    </div>
  )
}
