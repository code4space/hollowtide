import { useEffect, useRef } from 'react'
import type { SpeciesView } from '@hollowtide/contracts'
import { enrol } from '../../../../life/ticker'
import { LOOKS } from '../../../../stage/looks'
import { drawPool, loadShape, paintWater, Shape, type PoolLook } from './poolPaint'
import './pool.css'

const HIGH = 116
// A quiet moment for still eyes
const STILL = 7.3
const FRAME_TIME = 1 / 14

// Null is somebody nobody has met: only the rings show
interface Props { species: SpeciesView | null; clarity: number; label: string; className?: string }

// Still water, and what stands in it
export function Pool({ species, clarity, label, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [sprite, element] = [species?.sprite ?? null, species?.elements.at(-1) ?? 'tide']

  useEffect(() => {
    const [board, frame] = [canvas.current, box.current]
    const ctx = board?.getContext('2d')
    if (!board || !frame || !ctx) return
    const unit = parseFloat(getComputedStyle(frame).getPropertyValue('--u')) || 2
    const look: PoolLook = { width: 0, height: HIGH, clarity, halo: LOOKS[element].halo, shape: null }
    let water: HTMLCanvasElement | null = null
    let [time, owed, open] = [STILL, FRAME_TIME, true]
    const fit = () => {
      look.width = Math.max(1, Math.ceil(frame.clientWidth / unit))
      Object.assign(board, { width: look.width, height: look.height })
      Object.assign(board.style, { width: `${look.width * unit}px`, height: `${look.height * unit}px` })
      ctx.imageSmoothingEnabled = false
      water = paintWater(look.width, look.height)
      drawPool(ctx, water, look, time)
    }
    const measure = new ResizeObserver(fit)
    measure.observe(frame)
    fit()
    if (sprite) {
      void loadShape(sprite).then((pixels) => {
        look.shape = new Shape(pixels, LOOKS[element].glow)
        if (open && water) drawPool(ctx, water, look, time)
      }).catch(() => undefined)
    }
    const leave = enrol({
      element: board,
      tick: (dt, calm) => {
        if (calm || !water) return
        time += dt
        owed += dt
        if (owed < FRAME_TIME) return
        owed = 0
        drawPool(ctx, water, look, time)
      },
    })
    return () => {
      open = false
      leave()
      measure.disconnect()
    }
  }, [sprite, element, clarity])

  return <div ref={box} className={`evo-pool ${className}`} role="img" aria-label={label}><canvas ref={canvas} aria-hidden /></div>
}
