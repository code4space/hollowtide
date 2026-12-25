import { useCallback, useRef, useState } from 'react'
import type { CareAct, CareResult, CornerView, FindView, Treat } from '@hollowtide/contracts'
import { useCareMutation, useChooseStarterMutation, useLookAtLandmarkMutation, useSearchSpotMutation } from '../../api/endpoints'
import { errorMessage } from '../../api/errors'
import { audio } from '../../audio/AudioManager'
import type { CoveStage } from './scene/stage'
import type { Target } from './targets'
import type { Tale } from './hud/StoryBox'
import { signText } from './words'

export type Panel = { kind: 'care' | 'stranger'; id: string } | { kind: 'find'; find: FindView } | { kind: 'shelf' } | { kind: 'stall' }
export interface Answer { id: string; key: number; text: string; gained: number; rankUp: string | null }

const KNEEL = 650
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const nameOf = (id: string) => id.slice(id.indexOf(':') + 1)

interface World { stage: CoveStage | null; corners: readonly CornerView[]; refetch: () => unknown }

// What happens when you do something, one thing at a time
export function useCoveActs({ stage, corners, refetch }: World) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const [tales, setTales] = useState<readonly Tale[]>([])
  const setTale = useCallback((next: Tale | null) => setTales(next ? [next] : []), [])
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [seen, setSeen] = useState<readonly string[]>([])
  const [searching, setSearching] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  const [searchSpot] = useSearchSpotMutation()
  const [look] = useLookAtLandmarkMutation()
  const [care] = useCareMutation()
  const [choose, choice] = useChooseStarterMutation()

  // Waits until the last one has been read
  const tellNext = useCallback((next: Tale) => setTales((waiting) => [...waiting.filter(({ stays }) => stays), next]), [])
  const readOn = useCallback(() => setTales(([, ...rest]) => rest), [])
  const hush = useCallback(() => setAnswer(null), [])
  const close = useCallback(() => {
    stage?.attend(null)
    setPanel(null)
  }, [stage])

  // Two quick taps are one tap
  async function once(work: () => Promise<void>) {
    if (working.current) return
    working.current = true
    setBusy(true)
    try {
      await work()
    } finally {
      working.current = false
      setBusy(false)
    }
  }
  const perform = (act: 'search' | 'care') => new Promise<void>((resolve) => { if (stage) stage.walker.perform(act, resolve); else resolve() })

  const search = (spot: Target) => once(async () => {
    const id = nameOf(spot.id)
    setSearching(id)
    setTale(null)
    audio.play('step', { pitch: 0.7 })
    const [result] = await Promise.all([searchSpot(id), perform('search')])
    setSearching(null)
    if (!result.data) return setTale({ text: errorMessage(result.error), stays: true })
    const { find, text, balances } = result.data
    if (!find) {
      audio.play('reward')
      return setTale({ title: spot.name, text, gains: balances, stays: true })
    }
    stage?.hold(find.id)
    audio.jingle('caught')
    await later(1500)
    setPanel({ kind: 'find', find })
  })

  const inspect = (landmark: Target) => once(async () => {
    const id = nameOf(landmark.id)
    audio.play('page')
    const result = await look(id)
    if (!result.data) return setTale({ text: errorMessage(result.error), stays: true })
    setSeen((ids) => [...new Set([...ids, id])])
    setTale({ text: result.data.text, stays: true })
    if (id === 'bell') audio.play('bell', { pitch: 1.1, delay: 700 })
  })

  function use(target: Target) {
    const id = nameOf(target.id)
    if (working.current) return
    if (target.kind === 'spot') void search(target)
    else if (target.kind === 'landmark') void inspect(target)
    else if (target.kind === 'sign') setTale({ text: signText(id as CornerView['id'], corners.find((corner) => corner.id === id)?.opensWith ?? null), stays: true })
    else if (target.kind === 'shelf' || target.kind === 'stall') setPanel({ kind: target.kind })
    else if (target.kind === 'toy' || target.kind === 'tide') stage?.toy(target.id)
    else {
      stage?.attend(id)
      audio.play('select')
      setTale(null)
      setPanel({ kind: target.kind === 'stranger' ? 'stranger' : 'care', id })
    }
  }

  function play({ act, outcome, text, gained, companion, rankUp }: CareResult, id: string) {
    stage?.react(id, outcome)
    if (outcome === 'loved') stage?.cheer(id)
    audio.play(outcome === 'loved' ? 'heal' : outcome === 'liked' ? 'select' : 'weak', { pitch: outcome === 'liked' ? 1.4 : 1 })
    setAnswer({ id, key: Date.now(), text: act === 'talk' ? companion.says : text, gained, rankUp: rankUp?.name ?? null })
    if (rankUp) audio.play('levelUp', { delay: 500 })
  }

  const tend = (id: string, act: CareAct, item?: Treat) => once(async () => {
    setAnswer(null)
    const kneeling = perform('care')
    const [result] = await Promise.all([care({ id, act, item }), later(KNEEL)])
    if (result.data) play(result.data, id)
    else setTale({ text: errorMessage(result.error), stays: true })
    await kneeling
  })

  const befriend = (speciesId: number, name: string) => once(async () => {
    const result = await choose(speciesId)
    if (!result.data) return
    audio.play('notify')
    stage?.cheer(`stranger:${speciesId}`, 6)
    stage?.part(`stranger:${speciesId}`)
    close()
    setTale({ title: name, text: 'It looks at the other two, and then at you, and that is that. Perrin whistles, and the others trot off to the harbour, where there is soup.', stays: true })
    refetch()
  })

  return { panel, close, tale: tales[0] ?? null, tell: setTale, tellNext, readOn, answer, hush, seen, searching, busy, use, tend, befriend, choice }
}
