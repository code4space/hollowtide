import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useOwnSounds, type OwnSounds } from '../../../audio/OwnSounds'
import { usePart } from '../../../audio/usePart'
import type { SpeciesView } from '@hollowtide/contracts'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import { cuesOf, themeOf, type Cue } from './cues'
import { riteFrame, type RiteFrame } from './frame'
import { LOOKS } from '../../../stage/looks'
import { isGreat, prologueOf } from './prologue'
import { Rite, type Actor } from './rite'
import { CALM, calmMomentAt, endOf, momentAt, NAMED, stepAt, type Step } from './timeline'

const FIRST: Step = { named: false, news: 0, done: false }
// Slow pictures never hold up the news
const PATIENCE = 4000
// A tab that slept goes on where it was
const LONGEST_STEP = 0.1

const actorOf = (species: SpeciesView): Actor => ({ sprite: species.sprite, element: species.elements[0]!, great: isGreat(species) })
const windowFrame = () => riteFrame(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1)
const ring = (sounds: OwnSounds, cue: Cue) => ('jingle' in cue ? sounds.jingle(cue.jingle) : sounds.play(cue.sound, { pitch: cue.pitch }))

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
  // The rite itself begins when the two are one
  const begins = to ? prologueOf(to, calm) : 0
  const great = to !== null && isGreat(to)
  const sounds = useOwnSounds()
  usePart(great ? 'rites' : null)
  const cues = useMemo(() => (to ? cuesOf({ sprite: to.sprite, look: LOOKS[to.elements[0]!], news, great, calm, begins }) : []), [to, news, great, calm, begins])

  useEffect(() => {
    if (!to) return
    let [request, last, open] = [0, 0, true]
    let latest = ''
    const ctx = canvas.current?.getContext('2d') ?? null

    function run(rite: Rite | null) {
      if (!open) return
      setShown(rite !== null)
      last = performance.now()
      const tick = (time: number) => {
        const before = clock.current
        clock.current += Math.min(LONGEST_STEP, Math.max(0, time - last) / 1000)
        last = time
        for (const cue of cues) if (cue.at >= before && cue.at < clock.current) ring(sounds, cue)
        const now = clock.current - begins
        const next = stepAt(now, news, calm)
        if (JSON.stringify(next) !== latest) {
          latest = JSON.stringify(next)
          setStep(next)
        }
        if (rite && ctx) {
          if (now < 0) {
            if (calm) rite.drawCalmPrologue(ctx)
            else rite.drawPrologue(ctx, clock.current)
          } else if (calm) rite.drawCalm(ctx, calmMomentAt(now))
          else rite.draw(ctx, momentAt(now))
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
  }, [canvas, from, to, frame, news, calm, cues, begins, sounds])

  function skip() {
    sounds.cut()
    if (clock.current < begins + (calm ? CALM.fade : NAMED)) sounds.jingle(themeOf(great))
    clock.current = Math.max(clock.current, begins + endOf(news))
  }

  return { frame, step, shown, skip }
}
