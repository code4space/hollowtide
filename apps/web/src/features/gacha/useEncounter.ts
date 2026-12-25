import { useMemo, useRef, useState } from 'react'
import type { Charm, EncounterView } from '@hollowtide/contracts'
import { useDrawMutation, useThrowCharmMutation } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { BEATS, cueFor, guestOf, isSecret, tempoFor, type Moment } from './moments'
import { useSkippablePause } from './useSkippablePause'

const QUIET: Moment = { phase: 'quiet' }

// Tells the visit moment by moment, the server decides every answer
export function useEncounter(current: EncounterView | null) {
  const [moment, setMoment] = useState<Moment>(QUIET)
  const [draw, drawing] = useDrawMutation()
  const [throwCharm, throwing] = useThrowCharmMutation()
  const { reset, skip, pause, isSkipped } = useSkippablePause()
  const done = useRef({ searches: 0, throws: 0 })

  async function search() {
    const tempo = tempoFor(done.current.searches++)
    reset()
    throwing.reset()
    setMoment({ phase: 'searching' })
    audio.play('wind', { pitch: 1.2 })
    const pending = draw({ currentEncounterId: current?.id ?? null })
    await pause(tempo.search)
    const { data } = await pending
    if (!data?.encounter) return setMoment(QUIET)
    if (!isSkipped()) {
      setMoment({ phase: 'stirring', encounter: data.encounter, lasts: tempo.arrive })
      await pause(tempo.arrive)
    }
    setMoment(QUIET)
  }

  async function offer(encounter: EncounterView, charm: Charm) {
    const tempo = tempoFor(done.current.throws++)
    reset()
    drawing.reset()
    setMoment({ phase: 'throwing', encounter, charm, beat: 0, lasts: tempo.flight })
    audio.play('charmThrow')
    const pending = throwCharm({ encounterId: encounter.id, charm })
    await pause(tempo.flight)
    for (let beat = 1; beat <= BEATS && !isSkipped(); beat++) {
      setMoment({ phase: 'throwing', encounter, charm, beat, lasts: tempo.beat })
      audio.play('charmShake', { pitch: 1 + beat * 0.06 })
      await pause(tempo.beat)
    }
    const { data: result } = await pending
    if (!result) return setMoment(QUIET)
    audio.play(result.caught ? 'caught' : 'escape')
    if (result.caught) audio.jingle('caught')
    setMoment({ phase: 'result', encounter, charm, result })
  }

  // An answer that arrives early must not disturb the scene
  const waiting = moment.phase === 'quiet' ? current : null
  const cue = useMemo(() => cueFor(moment, waiting), [moment, waiting])
  return {
    moment, cue, search, offer, skip,
    guest: guestOf(moment, current),
    secret: isSecret(moment),
    busy: isSecret(moment) || moment.phase === 'throwing',
    error: throwing.error ?? drawing.error,
  }
}

export type Encounter = ReturnType<typeof useEncounter>
