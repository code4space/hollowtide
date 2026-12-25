import { useEffect, useState, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import type { Cover } from '../viewport'
import { loadScene } from './data'
import { hourNow } from './light'
import { Stage } from './stage'

const FRAME = 1000 / 30
const CALM_FRAME = 1000 / 10
const CLOCK = 180_000
const CHECK = 600

interface Wishes { hour: number | null; tide: boolean | null; still: boolean }

// Only while developing: ?hour=21&tide=1&still=1
export function readWishes(search: string, allowed: boolean): Wishes {
  const query = new URLSearchParams(allowed ? search : '')
  const hour = Number(query.get('hour') ?? NaN)
  return { hour: Number.isFinite(hour) ? hour : null, tide: query.has('tide') ? query.get('tide') === '1' : null, still: query.get('still') === '1' }
}
export const wishes = () => readWishes(window.location.search, import.meta.env.DEV)

export interface StageBox { width: number; height: number; inset: number; covers: readonly Cover[]; tide: boolean }
type Watcher = (stage: Stage) => void

export function useStage(canvas: RefObject<HTMLCanvasElement | null>, { width, height, inset, covers, tide }: StageBox) {
  const [stage, setStage] = useState<Stage | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let gone = false
    loadScene().then((data) => {
      if (gone || !canvas.current?.getContext('2d')) return
      setStage(new Stage(canvas.current, data))
    }).catch(() => !gone && setFailed(true))
    return () => { gone = true }
  }, [canvas])

  useEffect(() => {
    if (!stage || !width || !height) return
    const look = () => stage.look({ width, height, inset, covers, hour: wishes().hour ?? hourNow(), tide: wishes().tide ?? tide })
    look()
    stage.draw()
    const clock = setInterval(() => !document.hidden && look(), CLOCK)
    return () => clearInterval(clock)
  }, [stage, width, height, inset, covers, tide])

  return { stage, failed }
}

// Moves the world, then tells whoever hangs on it
export function useWorldTime(stage: Stage | null, watch: Watcher) {
  useEffect(() => {
    if (!stage) return
    let [handle, last, asked, still] = [0, performance.now(), 0, false]
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      if (now - last < (still ? CALM_FRAME : FRAME) - 2 || !stage.camera) return
      const passed = (now - last) / 1000
      last = now
      const checking = now - asked > CHECK || !asked
      if (checking) [asked, still] = [now, prefersReducedMotion() || wishes().still]
      if (still) stage.pause(passed)
      else stage.step(passed)
      stage.draw()
      watch(stage)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [stage, watch])
}
