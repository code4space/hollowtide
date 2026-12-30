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
  // Paints every frame, even with reduced motion: a game, not a decoration
  readonly urgent?: boolean
  // A closer look at one place
  camera?: () => Shot | null
}
export interface Shot {
  zoom: number
  at: Spot
  // On its way, so the dots may be uneven for a moment
  loose?: boolean
  // Also with reduced motion, as a plain cut
  steady?: boolean
}

const CALM = 1000 / 24
const STILL = 160
const LONGEST = 0.1

// Drawn pixels keep a whole size on the glass, whatever the zoom
function framed({ zoom, at, loose }: Shot, { scale, width, height }: View) {
  const density = window.devicePixelRatio || 1
  const dots = Math.max(1, Math.round(scale * density))
  const size = Math.max(1, loose ? zoom : Math.round(dots * zoom) / dots)
  const slide = (place: number, dotsAcross: number, room: number) => Math.round(clamp(room / 2 - place * scale * size, room - dotsAcross * scale * size, 0) * density) / density
  return { size, left: slide(at[0], width, window.innerWidth), top: slide(at[1], height, window.innerHeight) }
}
function transformFor(shot: Shot, view: View) {
  const { size, left, top } = framed(shot, view)
  return size <= 1 ? '' : `translate(${left}px, ${top}px) scale(${size})`
}
// Where a dot of the scene is seen on the page, and how large it is there
export function seenThrough(shot: Shot, view: View, [x, y]: Spot) {
  const { size, left, top } = framed(shot, view)
  return { x: left + x * view.scale * size, y: top + y * view.scale * size, dot: view.scale * size }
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
    const wanted = play.camera?.()
    const shot = still && !wanted?.steady ? null : wanted
    const transform = shot ? transformFor(shot, view) : ''
    if (transform !== aimed) board.style.transform = aimed = transform
    play.draw(ctx)
  }
  const tick = (now: number) => {
    handle = requestAnimationFrame(tick)
    const passed = now - last
    if (passed < (still ? STILL : play.busy ? 0 : CALM - 3)) {
      if (still && play.urgent) play.draw(ctx)
      return
    }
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
