import { useCallback, useEffect, useRef, useState } from 'react'
import type { DryRunBody, DryRunView } from '@hollowtide/contracts'
import { useDryRunMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import type { Foes } from '../crew/outlook'

// Long enough to see the dice, and never longer than the answer needs
const SHOW_MS = 1600

export const rehearsalFor = (creatureIds: string[], foes?: Foes): DryRunBody => {
  const kinds = foes?.kinds.filter(({ length }) => length > 0).map((kind) => [...kind])
  return { creatureIds, ...(kinds?.length && { foes: kinds }), ...(foes?.level && { level: foes.level }) }
}

export function useDryRun(body: DryRunBody) {
  const [ask] = useDryRunMutation()
  const [result, setResult] = useState<DryRunView | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)
  const asked = useRef(body)
  const hurry = useRef<() => void>(() => undefined)

  // Whoever left hears nothing more
  const rehearse = useCallback(async (isWanted: () => boolean) => {
    const show = prefersReducedMotion() ? Promise.resolve() : Promise.race([wait(SHOW_MS), new Promise<void>((resolve) => { hurry.current = resolve })])
    const [answer] = await Promise.all([ask(asked.current), show])
    if (!isWanted()) return
    if (answer.error) return setError(answer.error)
    audio.play(answer.data.won * 2 >= answer.data.fights ? 'reward' : 'drop')
    setResult(answer.data)
  }, [ask])

  useEffect(() => {
    let wanted = true
    void rehearse(() => wanted)
    return () => { wanted = false }
  }, [rehearse, attempt])

  function again() {
    setResult(null)
    setError(null)
    setAttempt(attempt + 1)
  }

  return { result, error, again, skip: () => hurry.current() }
}
