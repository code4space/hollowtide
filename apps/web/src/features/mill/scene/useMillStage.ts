import { useEffect, useRef, useState, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import { wishes } from '../../hub/scene/useStage'
import { loadMill } from './data'
import { MillStage } from './stage'

const FRAME = 1000 / 30
const CALM_FRAME = 1000 / 10
const CHECK = 600

export function useMillStage(canvas: RefObject<HTMLCanvasElement | null>) {
  const [stage, setStage] = useState<MillStage | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let gone = false
    loadMill().then((data) => {
      if (gone || !canvas.current?.getContext('2d')) return
      const next = new MillStage(canvas.current, data)
      next.calm = prefersReducedMotion() || wishes().still
      setStage(next)
    }).catch(() => !gone && setFailed(true))
    return () => { gone = true }
  }, [canvas])
  return { stage, failed }
}

// Moves the mill, then tells whoever hangs on it
export function useMillTime(stage: MillStage | null, watch: (stage: MillStage) => void) {
  const latest = useRef(watch)
  useEffect(() => { latest.current = watch })
  useEffect(() => {
    if (!stage) return
    let [handle, last, asked] = [0, performance.now(), 0]
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      if (now - last < (stage.calm ? CALM_FRAME : FRAME) - 2) return
      const passed = (now - last) / 1000
      last = now
      if (now - asked > CHECK) [asked, stage.calm] = [now, prefersReducedMotion() || wishes().still]
      stage.step(passed)
      stage.draw()
      latest.current(stage)
    }
    handle = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(handle)
      stage.leave()
    }
  }, [stage])
}
