import { useEffect, useRef } from 'react'
import { useAppSelector } from '../../../app/store'
import { prefersReducedMotion } from '../../../lib/motion'
import type { Frame } from '../frame'
import type { Point } from './elements'
import { drawParticle } from './glyphs'
import { createPool, step } from './particles'
import { emit } from './recipes'

interface Props {
  frame?: Frame
  width: number
  height: number
  // CSS pixels per effect pixel
  scale: number
  // Body centre in CSS pixels
  centre: (id: string) => Point | undefined
}

// One small canvas, idle when empty
export function FxLayer({ frame, width, height, scale, centre }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef({ pool: createPool(), request: 0, last: 0, hold: 0 })
  const pace = useAppSelector((state) => (state.settings.battleSpeed === '2x' ? 2 : 1))
  const locate = useRef(centre)
  useEffect(() => {
    locate.current = centre
  })

  useEffect(() => {
    const state = engine.current
    if (!frame?.effects?.length || typeof CanvasRenderingContext2D === 'undefined' || prefersReducedMotion()) return
    const context = canvas.current?.getContext('2d')
    if (!context) return

    const at = (id: string) => {
      const point = locate.current(id)
      return point && { x: point.x / scale, y: point.y / scale }
    }
    for (const effect of frame.effects) emit(state.pool, effect, at)
    state.hold = performance.now() + (frame.stop ?? 0) / pace
    if (state.request) return

    const draw = (now: number) => {
      // everything hangs at the moment of contact
      const seconds = now < state.hold ? 0 : Math.min(0.05, Math.max(0, now - state.last) / 1000) * pace
      state.last = now
      const live = step(state.pool, seconds)
      context.clearRect(0, 0, context.canvas.width, context.canvas.height)
      for (let i = 0; i < state.pool.length; i++) {
        const particle = state.pool[i]!
        if (particle.alive && particle.age >= 0) drawParticle(context, particle)
      }
      state.request = live ? requestAnimationFrame(draw) : 0
    }
    state.last = performance.now()
    state.request = requestAnimationFrame(draw)
  }, [frame, scale, pace])

  useEffect(() => {
    const state = engine.current
    return () => cancelAnimationFrame(state.request)
  }, [])

  return <canvas ref={canvas} className="fx" width={Math.ceil(width / scale)} height={Math.ceil(height / scale)} aria-hidden />
}
