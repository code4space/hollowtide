import { useEffect, useEffectEvent, useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { noteUp } from '../../../audio/tuning'
import { prefersReducedMotion } from '../../../lib/motion'
import { expToNext, standAt, totalOf } from '../experience'

const STEPS = 34
const BEAT = 42
const REST = 260
// Each third step is heard, from below the first note up
const COUNTED = 3
const LOWEST = -4

export interface Climb { level: number; share: number; counted: number; rung: number; done: boolean; finish: () => void }

// Counts experience up, and rings at every level on the way
export function useClimb(creature: Pick<CreatureView, 'level' | 'exp' | 'expToNext'>, gained: number, delay = REST): Climb {
  const [step, setStep] = useState(() => (gained && !prefersReducedMotion() ? 0 : STEPS))
  const end = totalOf(creature)
  const counted = Math.round((gained * step) / STEPS)
  const { level, exp } = standAt(end - gained + counted)
  const from = standAt(end - gained).level
  const rung = level - from
  const done = step >= STEPS
  useEffect(() => {
    if (done) return
    const timer = setTimeout(() => setStep(step + 1), step ? BEAT : delay)
    return () => clearTimeout(timer)
  }, [step, done, delay])
  const sounds = useOwnSounds()
  useEffect(() => {
    if (step > 0 && step < STEPS && step % COUNTED === 0) sounds.play('millCount', { pitch: noteUp(LOWEST + step / COUNTED) })
  }, [sounds, step])
  const ring = useEffectEvent(() => sounds.play('levelUp', { pitch: 1 + Math.min(rung, 8) * 0.05 }))
  useEffect(() => { if (rung) ring() }, [rung])
  const full = done && creature.expToNext === null
  return { level, share: full ? 100 : (exp / expToNext(level)) * 100, counted, rung, done, finish: () => setStep(STEPS) }
}
