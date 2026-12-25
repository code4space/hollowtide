import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../lib/motion'
import { clamp, type Ctx, type Spot } from './canvas'
import { currentView, type View } from './view'

export interface Play {
  look: (view: View) => void
  step: (dt: number) => void
  // Reduced motion: every change shows its end at once
  settle: () => void
  draw: (ctx: Ctx) => void
  // True while something quick happens
  readonly busy: boolean
  // A closer look at one place
  camera?: () => Shot | null
}
export interface Shot { zoom: number; at: Spot }

const CALM = 1000 / 24
const STILL = 160
const LONGEST = 0.1

// Drawn pixels keep a whole size on the glass, whatever the zoom
function transformFor({ zoom, at }: Shot, { scale, width, height }: View) {
  const density = window.devicePixelRatio || 1
  const dots = Math.max(1, Math.round(scale * density))
  const size = Math.round(dots * zoom) / dots
  if (size <= 1) return ''
  const slide = (place: number, dotsAcross: number, room: number) => Math.round(clamp(room / 2 - place * scale * size, room - dotsAcross * scale * size, 0) * density) / density
  return `translate(${slide(at[0], width, window.innerWidth)}px, ${slide(at[1], height, window.innerHeight)}px) scale(${size})`
}

// Paints until the returned function is called
function run(board: HTMLCanvasElement, play: Play, view: View) {
  const ctx = board.getContext('2d')
  if (!ctx) return
  board.width = view.width
  board.height = view.height
  ctx.imageSmoothingEnabled = false
  play.look(view)
  let handle = 0
  let last = performance.now()
  let still = prefersReducedMotion()
  let aimed = ''
  const paint = () => {
    if (still) play.settle()
    const shot = still ? null : play.camera?.()
    const transform = shot ? transformFor(shot, view) : ''
    if (transform !== aimed) board.style.transform = aimed = transform
    play.draw(ctx)
  }
  const tick = (now: number) => {
    handle = requestAnimationFrame(tick)
    const passed = now - last
    if (passed < (still ? STILL : play.busy ? 0 : CALM - 3)) return
    last = now
    still = prefersReducedMotion()
    if (!still) play.step(Math.min(LONGEST, passed / 1000))
    paint()
  }
  paint()
  handle = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(handle)
    board.style.transform = ''
  }
}

// One scene on one canvas. Without a scene the page still works.
export function useStage<P extends Play>(open: () => Promise<P>) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [play, setPlay] = useState<P | null>(null)
  const [view, setView] = useState<View>(currentView)

  useEffect(() => {
    let gone = false
    open().then((ready) => !gone && setPlay(ready)).catch(() => undefined)
    return () => { gone = true }
  }, [open])

  useEffect(() => {
    const measure = () => setView((old) => {
      const next = currentView()
      return Object.entries(next).every(([key, value]) => old[key as keyof View] === value) ? old : next
    })
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  useEffect(() => (play && canvas.current ? run(canvas.current, play, view) : undefined), [play, view])

  return { canvas, play, view }
}
