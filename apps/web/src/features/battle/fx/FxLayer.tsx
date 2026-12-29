import { useEffect, useRef } from 'react'
import { borrow, type Sheets } from '../../../life/sheets'
import { prefersReducedMotion } from '../../../lib/motion'
import type { Frame, ShowCue } from '../frame'
import { isGiant } from '../boss/sprites'
import { usePace } from '../pace'
import type { Places } from '../stage/layout'
import { LOOKS, type Point } from './elements'
import { drawParticle } from './glyphs'
import { createPool, step } from './particles'
import { emit } from './recipes'
import { bodyOn, castOf, type Body } from './show/cast'
import { Kit, type Signals } from './show/kit'
import { loadProps } from './show/props'
import { sceneOf } from './show/scenes'
import { sketchOf } from './show/sketches'

interface Props {
  frame?: Frame
  width: number
  height: number
  // CSS pixels per effect pixel
  scale: number
  wide: boolean
  places: Places
  // Body centre in CSS pixels
  centre: (id: string) => Point | undefined
  signals: Signals
}

// Time nearly stands still at the last blow
const SLOW = 0.32
const LONGEST_STEP = 0.05

type Dressed = Pick<Body, 'sprite' | 'look'>
const keyOf = ({ sprite, look }: Dressed) => `${sprite} ${look?.skin ?? false} ${look?.accessory ?? false}`

function useSheetsOf(frame: Frame | undefined) {
  const shelf = useRef(new Map<string, { sheets: Sheets; giveBack: () => void }>())
  const battle = frame?.battle
  useEffect(() => {
    const own = shelf.current
    for (const unit of battle?.units ?? []) if (!own.has(keyOf(unit)) && !isGiant(battle!, unit)) own.set(keyOf(unit), borrow(unit.sprite, { skin: unit.look?.skin, accessory: unit.look?.accessory }))
  }, [battle])
  useEffect(() => {
    const own = shelf.current
    void loadProps()
    return () => {
      own.forEach(({ giveBack }) => giveBack())
      own.clear()
    }
  }, [])
  return (body: Dressed) => shelf.current.get(keyOf(body))?.sheets
}

// Two small canvases, before and behind the creatures, idle when empty
export function FxLayer({ frame, width, height, scale, wide, places, centre, signals }: Props) {
  const front = useRef<HTMLCanvasElement>(null)
  const back = useRef<HTMLCanvasElement>(null)
  const engine = useRef({ pool: createPool(), show: null as Kit | null, shown: '' as string | null | undefined, request: 0, last: 0, hold: 0, slow: 0 })
  const pace = usePace()
  const sheetOf = useSheetsOf(frame)
  // A new speed or size never starts a scene again
  const world = useRef({ centre, signals, places, wide, sheetOf, scale, width, height, pace })
  useEffect(() => {
    world.current = { centre, signals, places, wide, sheetOf, scale, width, height, pace }
  })

  useEffect(() => {
    const state = engine.current
    const [ahead, behind] = [front.current, back.current].map((canvas) => (typeof CanvasRenderingContext2D === 'undefined' ? null : canvas?.getContext('2d')))
    if (!ahead || !behind || prefersReducedMotion()) return

    const at = (id: string) => {
      const { centre: centreOf, scale: size } = world.current
      const point = centreOf(id)
      return point && { x: point.x / size, y: point.y / size }
    }
    const play = ({ id, element, caster, target, phase, at: struck, count = 1, blows }: ShowCue, battle: Frame['battle']) => {
      const staged = sceneOf(id)
      if (phase === 'rise' || phase === 'sketch' || !state.show) {
        const cast = castOf(battle, caster, target, { ...world.current, landings: blows })
        if (!cast) return
        state.show = new Kit(cast, LOOKS[element ?? 'lumen'].colors, state.pool, { shake: (power) => world.current.signals.shake(power), flash: (color, strength) => world.current.signals.flash(color, strength) }, phase === 'sketch')
      }
      const { show } = state
      const unit = battle.units.find((one) => one.id === struck)
      const body = unit && world.current.places[unit.id] ? bodyOn(unit, world.current.places, world.current.scale) : show.target
      show.begin((kit) => {
        if (phase === 'sketch') sketchOf(id)?.(kit)
        if (phase === 'rise') staged.onRise?.(kit)
        if (phase === 'strike') staged.onStrike?.(kit)
        if (phase === 'shot') staged.onShot?.(kit, body, count)
        if (phase === 'hit') staged.onHit?.(kit, body, count)
      })
    }

    if (frame?.action?.skillId !== state.shown) state.show?.end()
    if (frame?.show) {
      state.shown = frame.show.id
      play(frame.show, frame.battle)
    }
    for (const effect of frame?.effects ?? []) emit(state.pool, effect, at)
    state.hold = performance.now() + (frame?.stop ?? 0) / world.current.pace
    state.slow = frame?.finale ? performance.now() + frame.duration / world.current.pace : 0
    if (state.request || (!state.show && !frame?.effects?.length)) return

    const draw = (now: number) => {
      // everything hangs at the moment of contact
      const flow = now < state.hold ? 0 : now < state.slow ? SLOW : 1
      const seconds = Math.min(LONGEST_STEP, Math.max(0, now - state.last) / 1000) * world.current.pace * flow
      state.last = now
      state.show?.step(seconds)
      const live = step(state.pool, seconds)
      if (state.show?.over) state.show = null
      for (const context of [ahead, behind]) {
        context.globalAlpha = 1
        context.clearRect(0, 0, context.canvas.width, context.canvas.height)
      }
      state.show?.draw(behind, 'floor')
      state.show?.draw(behind, 'back')
      state.show?.draw(ahead, 'front')
      for (let i = 0; i < state.pool.length; i++) {
        const particle = state.pool[i]!
        if (particle.alive && particle.age >= 0) drawParticle(ahead, particle)
      }
      state.request = live || state.show ? requestAnimationFrame(draw) : 0
    }
    state.last = performance.now()
    state.request = requestAnimationFrame(draw)
  }, [frame])

  useEffect(() => {
    const state = engine.current
    return () => cancelAnimationFrame(state.request)
  }, [])

  const size = { width: Math.ceil(width / scale), height: Math.ceil(height / scale) }
  return (
    <>
      <canvas ref={back} className="fx" data-layer="back" {...size} aria-hidden />
      <canvas ref={front} className="fx" data-layer="front" {...size} aria-hidden />
    </>
  )
}
