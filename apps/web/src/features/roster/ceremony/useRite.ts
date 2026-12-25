import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { audio } from '../../../audio/AudioManager'
import type { SpeciesView } from '@hollowtide/contracts'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import { cuesOf, type Cue } from './cues'
import { riteFrame, type RiteFrame } from './frame'
import { LOOKS } from '../../../stage/looks'
import { Rite, type Actor } from './rite'
import { calmMomentAt, endOf, momentAt, NAMED, stepAt, type Step } from './timeline'

const FIRST: Step = { named: false, news: 0, done: false }
// Slow pictures never hold up the news
const PATIENCE = 4000
// A tab that slept goes on where it was
const LONGEST_STEP = 0.1

const actorOf = ({ sprite, elements }: SpeciesView): Actor => ({ sprite, element: elements[0]! })
const windowFrame = () => riteFrame(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1)
const play = ({ sound, pitch }: Cue) => (sound === 'jingle' ? audio.jingle('evolved') : audio.play(sound, { pitch }))

function useWindowFrame() {
  const [frame, setFrame] = useState<RiteFrame>(windowFrame)
  useEffect(() => {
    let timer = 0
    const measure = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => setFrame(windowFrame()), 120)
    }
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', measure)
    }
  }, [])
  return frame
}

interface Options { from: SpeciesView; to: SpeciesView | null; news: number }

// Runs the clock, paints the canvas and says what may be read by now
export function useRite(canvas: RefObject<HTMLCanvasElement | null>, { from, to, news }: Options) {
  const frame = useWindowFrame()
  const [calm] = useState(prefersReducedMotion)
  const [step, setStep] = useState(FIRST)
  const [shown, setShown] = useState(false)
  const clock = useRef(0)
  const cues = useMemo(() => (to && !calm ? cuesOf(LOOKS[to.elements[0]!], news) : []), [to, calm, news])

  useEffect(() => {
    if (!to) return
    let [request, last, open] = [0, 0, true]
    let latest = ''
    const ctx = canvas.current?.getContext('2d') ?? null

    function run(rite: Rite | null) {
      if (!open) return
      setShown(rite !== null)
      last = performance.now()
      const tick = (now: number) => {
        const before = clock.current
        clock.current += Math.min(LONGEST_STEP, Math.max(0, now - last) / 1000)
        last = now
        for (const cue of cues) if (cue.at >= before && cue.at < clock.current) play(cue)
        const next = stepAt(clock.current, news, calm)
        if (JSON.stringify(next) !== latest) {
          latest = JSON.stringify(next)
          setStep(next)
        }
        if (rite && ctx) {
          if (calm) rite.drawCalm(ctx, calmMomentAt(clock.current))
          else rite.draw(ctx, momentAt(clock.current))
        }
        request = requestAnimationFrame(tick)
      }
      request = requestAnimationFrame(tick)
    }

    const opening = ctx ? Rite.open(actorOf(from), actorOf(to), frame) : Promise.reject(new Error('No canvas here'))
    Promise.race([opening, wait(PATIENCE).then(() => null)]).catch(() => null).then(run)
    return () => {
      open = false
      cancelAnimationFrame(request)
    }
  }, [canvas, from, to, frame, news, calm, cues])

  function skip() {
    if (clock.current < NAMED && !calm) audio.jingle('evolved')
    clock.current = Math.max(clock.current, endOf(news))
  }

  return { frame, step, shown, skip }
}
