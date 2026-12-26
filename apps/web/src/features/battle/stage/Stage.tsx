import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react'
import type { BattleView, ForecastView, UnitView } from '@hollowtide/contracts'
import { FxLayer } from '../fx/FxLayer'
import { prefersReducedMotion } from '../../../lib/motion'
import { cssOf, STILL, viewOf } from '../camera'
import type { Frame } from '../frame'
import type { Sheets } from '../useSheets'
import { CalloutView } from './CalloutView'
import { CutIn } from './CutIn'
import { Fighter } from './Fighter'
import { Helpers } from './Helpers'
import { HabitShouts } from './HabitShouts'
import { IntentLines } from './IntentLine'
import { sceneBox, stageLayout, WIDE_FROM } from './layout'
import { Popups } from './Popups'
import { sceneFor } from './sceneFor'
import { SceneView } from './SceneView'
import { stagingOf } from './staging'
import { Tally } from './Tally'
import { Tension } from './Tension'
import { TitleCard } from './TitleCard'
import type { Mark } from './UnitButton'
import { useFlash } from './useFlash'
import { usePopups } from './usePopups'
import { useShouts } from './useShouts'
import { shake, useShake } from './useShake'
import type { useStageSize } from './useStageSize'
import { Verdict } from './Verdict'
import { Weather } from './Weather'
import './stage.css'
import './actor.css'
import './moves.css'
import './camera.css'
import './plate.css'
import './callout.css'
import './popup.css'
import './habit.css'

export interface Aiming {
  // May be chosen right now
  legal: string[]
  // Everyone the card reaches
  reached: string[]
  main: string | null
  friendly: string[]
  forecast: Map<string, ForecastView>
}

interface Props {
  battle: BattleView
  frame?: Frame
  stage: ReturnType<typeof useStageSize>
  sheets?: Sheets
  aiming: Aiming
  lookedAt: string | null
  onPress: (unit: UnitView) => void
  onHold: (unit: UnitView) => void
  onPoint: (unit: UnitView, by: 'focus' | 'hover') => void
  onLeave: () => void
  onField: () => void
}

const HOME = { dx: 0, dy: 0 }

function panOf(frame: Frame | undefined, battle: BattleView) {
  const actor = battle.units.find((unit) => unit.id === frame?.action?.unit)
  if (!actor || frame?.action?.phase === 'ready') return 0
  return (actor.side === 0 ? 1 : -1) * (frame?.action?.style === 'ultimate' ? 2 : 1)
}

export function Stage({ battle, frame, stage, sheets, aiming, lookedAt, onPress, onHold, onPoint, onLeave, onField }: Props) {
  const { ref, size } = stage
  const world = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const flash = useFlash(light)
  const jolt = useCallback((power: 'small' | 'big') => shake(world.current, power), [])
  const signals = useMemo(() => ({ shake: jolt, flash }), [jolt, flash])
  useShake(world, frame)
  useEffect(() => { if (frame?.flash) flash(frame.flash.color, frame.flash.strength) }, [frame, flash])

  const wide = size.width >= WIDE_FROM
  const still = prefersReducedMotion()
  const places = stageLayout(size.width, size.height, battle.units, window.devicePixelRatio)
  const team = (side: 0 | 1) => battle.units.filter((unit) => unit.side === side)
  const footOf = (side: 0 | 1) => team(side).map(({ id }) => places[id]!.body.y + places[id]!.body.h)
  const [farFeet, nearFeet] = [Math.min(...footOf(1)), Math.max(...footOf(0))]
  const scale = Math.min(...battle.units.map(({ id }) => places[id]!.scale))
  const scene = sceneBox(size.screenWidth, size.top + size.height, size.top + farFeet, scale)
  const heads = (side: 0 | 1) => Math.min(...team(side).map(({ id }) => places[id]!.body.y))
  // Callouts sit where no face is
  const calloutTop = wide ? Math.max(70, Math.min(size.height * 0.3, heads(0) - 50)) : (farFeet + heads(0)) / 2 + 10
  const beat = `${battle.version}-${frame?.message}-${battle.units.map((unit) => unit.hp).join()}`
  const stagings = new Map(battle.units.map((unit) => [unit.id, stagingOf(unit, frame, places, beat, still ? 'stay' : wide ? 'beside' : 'before')]))
  // Whoever has arrived somewhere is hit there
  const shiftOf = (id: string) => ((frame?.action?.phase === 'impact' || frame?.guards?.unit === id) && stagings.get(id)) || HOME
  const popups = usePopups(frame, shiftOf)
  const shouts = useShouts(frame, shiftOf)
  const centre = (id: string) => {
    const place = places[id]
    const { dx, dy } = shiftOf(id)
    return place && { x: place.body.x + dx + place.body.w / 2, y: place.body.y + dy + place.body.h * 0.52 }
  }
  const caster = frame?.cutIn ? battle.units.find((unit) => unit.id === frame.action?.unit) : undefined
  const outcome = battle.winner === null ? undefined : battle.winner === 0 ? 'won' : 'lost'
  const weather = battle.weather?.id ?? null
  const sky = { id: weather, scale: scene.scale, far: size.top + farFeet, near: size.top + nearFeet }
  const callout = frame?.cutIn ? undefined : frame?.callout
  const view = still ? STILL : viewOf(frame, places, size)
  const cinema = frame?.cinema !== undefined
  const lens = { '--shot': `${frame?.camera?.ms ?? 260}ms`, '--dark': frame?.cinema } as CSSProperties
  // The caster, and whoever the last blow is for
  const { action } = frame ?? {}
  const winners = battle.units.filter(({ side, hp }) => side === battle.winner && hp > 0).map(({ id }) => id)
  const lit = frame?.ending ? winners : frame?.finale ? [frame.hurt] : action?.phase === 'ready' ? [action.unit] : action ? [action.unit, ...action.targets] : []

  const markOf = ({ id }: UnitView): Mark => {
    if (id === aiming.main) return 'main'
    if (aiming.legal.includes(id)) return 'option'
    return aiming.reached.includes(id) ? 'area' : null
  }

  return (
    <>
      <SceneView
        name={sceneFor(battle)}
        box={scene}
        pan={still ? 0 : panOf(frame, battle)}
        dim={Boolean(cinema || frame?.crack || (frame?.action?.signature && frame.action.phase !== 'impact') || frame?.entrance === 'boss')}
        view={view}
        top={size.top}
        screen={{ width: size.screenWidth, height: size.screenHeight }}
        lens={lens}
        heat={weather === 'kilnHeat'}
      />
      <Weather layer="back" {...sky} />
      <div
        className="field"
        ref={ref}
        onClick={onField}
        data-own-focus
        data-outcome={outcome}
        data-loading={sheets && !sheets.ready}
        data-entrance={frame?.entrance}
        data-sky={weather ?? undefined}
        data-cinema={cinema || undefined}
        data-cut={frame?.cutIn || undefined}
        style={lens}
        data-testid="battle-field"
      >
        <div className="camera" style={{ transform: cssOf(view) }}><div className="world" ref={world}>
          {([1, 0] as const).map((side) => (
            <ul key={side} className="side" aria-label={side === 1 ? 'Enemies' : 'Your team'}>
              {team(side).map((unit) => (
                <Fighter
                  key={unit.id}
                  battle={battle}
                  unit={unit}
                  frame={frame}
                  place={places[unit.id]!}
                  staging={stagings.get(unit.id)!}
                  fieldHeight={size.height}
                  preview={aiming.forecast.get(unit.id)}
                  mark={markOf(unit)}
                  friendly={aiming.friendly.includes(unit.id)}
                  lit={lit.includes(unit.id)}
                  looked={unit.id === lookedAt}
                  missing={Boolean(sheets?.failed.includes(unit.sprite))}
                  onPress={() => onPress(unit)}
                  onHold={() => onHold(unit)}
                  onPoint={(by) => onPoint(unit, by)}
                  onLeave={onLeave}
                />
              ))}
            </ul>
          ))}
          <Helpers battle={battle} frame={frame} places={places} width={size.width} />
          <IntentLines battle={battle} unitId={lookedAt ?? aiming.main} playing={Boolean(frame)} places={places} />
          <FxLayer frame={frame} width={size.width} height={size.height} scale={scale} wide={wide} places={places} centre={centre} signals={signals} />
          <Popups popups={popups} places={places} width={size.width} />
          <HabitShouts shouts={shouts} places={places} width={size.width} />
          {frame?.tally && <Tally tally={frame.tally} places={places} />}
        </div></div>
        {callout && <CalloutView key={callout.text} callout={callout} top={calloutTop} />}
      </div>
      <Weather layer="front" {...sky} />
      {frame?.sweep && <div className="sweep" data-weather={frame.sweep} aria-hidden />}
      <Tension battle={battle} />
      <div className="flash" ref={light} aria-hidden />
      {!still && (frame?.cutIn || frame?.finale) && <div className="bars" aria-hidden><i /><i /></div>}
      {caster && frame?.action && <CutIn key={caster.id} unit={caster} name={frame.action.name} />}
      {frame?.entrance === 'boss' && <TitleCard battle={battle} />}
      {frame?.ending && <Verdict ending={frame.ending} />}
    </>
  )
}
