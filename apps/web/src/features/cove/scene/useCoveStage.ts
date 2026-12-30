import { useEffect, useRef, useState, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import { wishes } from '../../hub/scene/useStage'
import { loadCove } from './data'
import { CoveStage, type StageEvents } from './stage'

const CHECK = 0.6

export function useCoveStage(canvas: RefObject<HTMLCanvasElement | null>, events: StageEvents) {
  const [stage, setStage] = useState<CoveStage | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const latest = useRef(events)
  useEffect(() => { latest.current = events })

  useEffect(() => {
    let gone = false
    loadCove().then((data) => {
      if (gone || !canvas.current?.getContext('2d')) return
      setStage(new CoveStage(canvas.current, data, {
        sound: (...args) => latest.current.sound(...args), say: (text) => latest.current.say(text),
        onStep: (surface) => latest.current.onStep(surface), onTarget: (target) => latest.current.onTarget(target),
      }))
    }).catch(() => !gone && setFailed(true))
    return () => { gone = true }
  }, [canvas, attempt])

  const retry = () => {
    setFailed(false)
    setAttempt((count) => count + 1)
  }
  return { stage, failed, retry }
}

// Runs with the screen. A hidden tab gets no frames, so everything waits.
export function useCoveTime(stage: CoveStage | null, watch: (stage: CoveStage) => void) {
  const latest = useRef(watch)
  useEffect(() => { latest.current = watch })
  useEffect(() => {
    if (!stage) return
    let [handle, last, checked] = [0, performance.now(), Infinity]
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      const passed = Math.max(0, (now - last) / 1000)
      last = now
      checked += passed
      if (checked > CHECK) [checked, stage.calm] = [0, prefersReducedMotion() || wishes().still]
      stage.step(passed)
      stage.draw()
      latest.current(stage)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [stage])
}
