import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { BattleView, ForecastView, UnitView } from '@hollowtide/contracts'
import type { Frame } from '../frame'
import { usePace } from '../pace'
import { outlookOf } from '../stage/outlook'
import type { Placement, Places } from '../stage/layout'
import { UnitButton, type Mark } from '../stage/UnitButton'
import { BossFigure } from './BossFigure'
import { lookOf, poseOf, watched } from './figure'
import { FelledPlate, PartPlate } from './PartPlate'
import { pictureOf } from './registry'
import type { Giant, Point, SleeperShow } from './types'

interface Props {
  show: SleeperShow
  giant: Giant
  battle: BattleView
  unit: UnitView
  frame?: Frame
  place: Placement
  places: Places
  wide: boolean
  hurtKey?: string
  preview?: ForecastView
  mark: Mark
  lit: boolean
  looked: boolean
  onPress: () => void
  onHold: () => void
  onPoint: (by: 'focus' | 'hover') => void
  onLeave: () => void
}

// Between the ground and the team
const DEPTH = 100
const COIL = 1046

function useJolt(hurtKey: string | undefined) {
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = body.current
    if (!box) return
    box.classList.remove('hit')
    if (!hurtKey) return
    void box.offsetWidth
    box.classList.add('hit')
  }, [hurtKey])
  return body
}

function gazeAt(from: Placement, to: Placement | undefined): Point {
  if (!to) return [0, 0]
  const [dx, dy] = [to.body.x + to.body.w / 2 - (from.body.x + from.body.w / 2), to.body.y + to.body.h / 2 - (from.body.y + from.body.h / 2)]
  const far = Math.max(1, Math.hypot(dx, dy))
  return [dx / far, dy / far]
}

export function BossFighter({ show, giant, battle, unit, frame, place, places, wide, hurtKey, preview, mark, lit, looked, onPress, onHold, onPoint, onLeave }: Props) {
  const jolt = useJolt(hurtKey)
  const pace = usePace()
  const look = lookOf(battle, unit, wide, frame)
  const before = 'around' in giant.at(look)
  const name = giant.sheet(look)
  const facts = show.sheets[name]!
  const key = poseOf(show, giant, look, frame)
  const { scale } = place
  const seen = watched(battle, frame)
  const box: CSSProperties = { width: facts.width * scale, height: facts.height * scale, left: -facts.centerX * scale, top: -facts.baseline * scale }
  // No transform here, so a coil can reach in front of the team
  const at = { left: place.x, top: place.feet, '--z': before ? COIL : DEPTH + battle.units.indexOf(unit), '--front': COIL, '--s': `${scale}px`, '--w': `${facts.width * scale}px`, '--h': `${facts.height * scale}px` } as CSSProperties
  const active = unit.id === battle.activeUnit
  const front = facts.front.length > 0
  const art = {
    url: pictureOf(show.id, name), facts, pose: giant.poses[key] ?? giant.poses.idle!, poseKey: `${name} ${key}`, pace,
    overlay: giant.overlay, overlayState: giant.overlay?.state(look, frame),
    eyes: giant.eyes, slit: giant.eyes?.slit(look), gaze: giant.eyes && gazeAt(place, seen ? places[seen] : undefined), blinks: Boolean(giant.eyes) && key === 'idle',
    lights: giant.lights, burning: giant.lights && ((ms: number) => giant.lights!.lit(look, key, ms)),
  }
  return (
    <li className="unit" data-testid={`unit-${unit.id}`} data-active={active} data-fainted={unit.hp <= 0} data-side={1} aria-current={active ? 'true' : undefined}>
      <div className="giant" data-lead={unit.boss} data-pose={key} data-lit={lit || undefined} data-broken={unit.broken} data-act={frame?.action?.unit === unit.id ? frame.action.phase : undefined} style={at} aria-hidden>
        <div ref={jolt} className="giant-body" style={box}>
          <BossFigure {...art} frontUrl={front ? pictureOf(show.id, `${name}-front`) : undefined} />
        </div>
        {giant.foot && unit.hp > 0 && (
          <i className="giant-foot" style={{ left: giant.foot.at[0] * scale, top: giant.foot.at[1] * scale, width: giant.foot.w * scale, height: giant.foot.h * scale, backgroundImage: `url(${pictureOf(show.id, giant.foot.picture(look.phase))})` }} />
        )}
      </div>
      {!unit.boss && place.plate.w > 0 && unit.hp <= 0 && unit.backIn && <FelledPlate unit={unit} place={place} />}
      {!unit.boss && place.plate.w > 0 && unit.hp > 0 && <PartPlate battle={battle} unit={unit} place={place} preview={preview} aimed={mark === 'main'} looked={looked} onClick={onPress} />}
      {unit.hp > 0 && <UnitButton unit={unit} place={place} mark={mark} looked={looked} friendly={false} outlook={outlookOf(preview)} onPress={onPress} onHold={onHold} onPoint={onPoint} onLeave={onLeave} />}
      {frame?.tag?.unit === unit.id && <p className="trait-tag" style={{ left: place.body.x + place.body.w / 2, top: place.body.y + place.body.h * 0.3 }} aria-hidden>{frame.tag.text}</p>}
    </li>
  )
}
