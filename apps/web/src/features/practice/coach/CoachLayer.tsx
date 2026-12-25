import { useEffect, useRef } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { useAppDispatch, useAppSelector } from '../../../app/store'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input'
import { personOf, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useHushed } from '../../guide/hush'
import { Pointer } from '../../guide/Pointer'
import { coachCalled, coachSilenced, wentOn } from '../practiceSlice'
import { isLook, taskOf } from './coach'
import { keep, recall } from './notes'
import { backToCards, deckPlace, placeOf, shelfOf } from './places'
import { scriptOf } from './scripts'
import type { Reply, Task } from './types'
import { UltimateCompare } from './UltimateCompare'
import './drill.css'

// Perrin at your shoulder, in practice fights only
export function CoachLayer({ battle, busy }: { battle: BattleView; busy: boolean }) {
  const dispatch = useAppDispatch()
  const coach = useAppSelector((state) => state.practice.coach)
  const hushed = useHushed()
  const script = scriptOf(battle.lesson)
  const isMine = coach?.battleId === battle.id

  useEffect(() => {
    if (script && !isMine && battle.winner === null) dispatch(coachCalled({ battle, kept: recall(battle.id) }))
  }, [script, isMine, battle, dispatch])
  useEffect(() => {
    if (coach && isMine) keep(coach)
  }, [coach, isMine])

  if (!script || !coach || !isMine || coach.quiet || busy || battle.winner !== null) return null
  const speech: Reply | Task | null = coach.reply ?? taskOf(script, coach, battle)
  if (!speech || hushed) return null
  const waits = coach.reply !== null || isLook(script, coach)
  return (
    <Speech
      key={`${coach.done.length} ${speech.title} ${speech.text}`}
      speech={speech}
      battle={battle}
      step={{ done: coach.done.length, of: script.steps.length }}
      isPraise={Boolean(coach.reply?.done)}
      onNext={waits ? () => dispatch(wentOn()) : null}
      onEnough={() => dispatch(coachSilenced())}
    />
  )
}

interface SpeechProps {
  speech: Reply | Task
  battle: BattleView
  step: { done: number; of: number }
  isPraise: boolean
  // Null while the player has to do something
  onNext: (() => void) | null
  onEnough: () => void
}

function Speech({ speech, battle, step, isPraise, onNext, onEnough }: SpeechProps) {
  const { title, text, at } = speech
  const compares = 'compare' in speech && speech.compare
  const next = useRef<HTMLDivElement>(null)
  useBack(onNext)

  useEffect(() => {
    audio.play(isPraise ? 'claim' : 'page', { level: 0.6 })
  }, [isPraise])
  // Enter leads on, and then back to the cards
  useEffect(() => {
    if (onNext) next.current?.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true })
    else backToCards()
    // Once for every speech
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <p className="sr-only" role="status">{`${title}. ${text}`}</p>
      <Pointer find={() => (at ? placeOf(at) : null)} rest={deckPlace} shelf={shelfOf} label="Perrin" testId="coach" hint={title} wide={compares}>
        <div className="drill-head">
          <img src={personOf('perrin')} alt="" width={32} height={32} draggable={false} />
          <strong data-praise={isPraise}>{title}</strong>
          <button type="button" className="drill-enough" aria-label="Let me play on my own" title="Let me play on my own" onClick={onEnough} data-testid="coach-enough">
            <Icon src={uiIcon('close')} />
          </button>
        </div>
        <p>{text}</p>
        {compares && <UltimateCompare battle={battle} />}
        <div ref={next} className="drill-foot">
          <span className="drill-steps" role="img" aria-label={`${step.done} of ${step.of} things learned`}>
            {Array.from({ length: step.of }, (_, index) => <i key={index} data-done={index < step.done} data-fresh={isPraise && index === step.done - 1} />)}
          </span>
          {onNext && <Button size="small" weight="primary" onClick={onNext} data-testid="coach-next">Go on</Button>}
        </div>
      </Pointer>
    </>
  )
}
