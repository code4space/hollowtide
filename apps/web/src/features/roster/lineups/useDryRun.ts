import { useCallback, useEffect, useRef, useState } from 'react'
import type { DryRunBody, DryRunView } from '@hollowtide/contracts'
import { useDryRunMutation } from '../../../api/endpoints'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { usePart } from '../../../audio/usePart'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import type { Foes } from '../crew/outlook'

// Long enough to see the dice, and never longer than the answer needs
const SHOW_MS = 1600
// Until the last of the marks stands
const TALLIED_MS = 640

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
  const sounds = useOwnSounds()
  usePart('plans')

  // Whoever left hears nothing more
  const rehearse = useCallback(async (isWanted: () => boolean) => {
    const calm = prefersReducedMotion()
    if (!calm) sounds.loop('diceRoll')
    const show = calm ? Promise.resolve() : Promise.race([wait(SHOW_MS), new Promise<void>((resolve) => { hurry.current = resolve })])
    const [answer] = await Promise.all([ask(asked.current), show])
    if (!isWanted()) return
    sounds.cut()
    if (answer.error) return setError(answer.error)
    if (!calm) sounds.play('chalkTally')
    sounds.play(answer.data.won * 2 >= answer.data.fights ? 'reward' : 'drop', { delay: calm ? 0 : TALLIED_MS })
    setResult(answer.data)
  }, [ask, sounds])

  useEffect(() => {
    let wanted = true
    void rehearse(() => wanted)
    return () => {
      wanted = false
      sounds.cut()
    }
  }, [rehearse, attempt, sounds])

  function again() {
    setResult(null)
    setError(null)
    setAttempt(attempt + 1)
  }

  return { result, error, again, skip: () => hurry.current() }
}
