import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { BattleView } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { ErrorAlert } from '../../../ui/states'
import { Story } from '../../../ui/Story'
import { SleeperDefeat } from '../boss/end/SleeperDefeat'
import { SleeperSpoils } from '../boss/end/SleeperSpoils'
import { NewCommand } from '../prepare/NewCommand'
import { Confetti } from './Confetti'
import { lessonOf } from './lesson'
import { nextStep } from './nextStep'
import { Farewell, LessonNote, PractiseWay, Stirring } from './Notices'
import { Spoils } from './Spoils'
import { trialTitle } from './trialTitle'
import { TrialVerdict } from './TrialVerdict'
import { useRematch } from './useRematch'
import { VictorCard } from './VictorCard'
import { outcomeOf, victorsOf } from './victors'

// Who fought, what came of it, and where to go
export function ResultPage({ battle, settled, children }: { battle: BattleView; settled: boolean; children?: ReactNode }) {
  const { rewards, mode, winner } = battle
  const won = winner === 0
  const undecided = winner === null
  const victors = victorsOf(battle)
  const lesson = lessonOf(battle)
  const lost = victors.find(({ exiled }) => exiled)
  const next = nextStep(battle, won)
  const rematch = useRematch(battle)
  const deep = rewards?.deep
  const trial = rewards?.trial
  const actions = useRef<HTMLElement>(null)

  // From here on Enter leads onward
  useEffect(() => {
    if (settled) actions.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [settled])

  return (
    <>
      {(trial?.passed ?? won) ? <Confetti elements={victors.map(({ unit }) => unit.elements[0]!)} /> : <div className="deep-water" aria-hidden />}
      <i className="tide" aria-hidden />
      <header className="result-head">
        <h1 className="sign">{undecided ? 'NO RESULT' : trial ? trialTitle(trial) : won ? 'YOU WIN' : 'YOU LOSE'}</h1>
        {!undecided && <p className="pill">{outcomeOf(battle)}</p>}
      </header>
      {deep && !won && <SleeperDefeat battle={battle} deep={deep} />}
      {trial && <TrialVerdict battle={battle} trial={trial} />}
      {/* Next to an exile nobody else matters */}
      {rewards?.exiled ? (
        <Farewell exiled={rewards.exiled} unit={lost?.unit} />
      ) : !trial?.passed && (
        <ul className="victors" aria-label="Your team">
          {victors.map((victor, index) => (
            <VictorCard key={victor.unit.id} victor={victor} index={index} won={won} settled={settled} />
          ))}
        </ul>
      )}
      <div className="result-notes">
        {deep && won && <SleeperSpoils deep={deep} />}
        {children && <div className="pixel panel">{children}</div>}
        {rewards && <Spoils balances={rewards.balances} trainerExp={rewards.trainerExp} settled={settled} />}
        {rewards?.learned && <NewCommand command={rewards.learned} settled={settled} />}
        {!rewards && !children && <p className="pill">No rewards this time.</p>}
        {mode === 'adventure' && !won && (
          <p className="pill result-line">The expedition ends here. Everyone gets home safely, and the places you cleared stay cleared.</p>
        )}
        {rewards && rewards.story.length > 0 && <div className="pixel panel"><Story lines={rewards.story} /></div>}
        {rewards && <Stirring creatures={rewards.stirring} />}
        {lesson && <LessonNote lesson={lesson} />}
        <ErrorAlert error={rematch?.error} />
      </div>
      <nav ref={actions} className="result-actions" aria-label="Next">
        <Link className="btn btn-dark btn-big" to="/" data-testid="result-home">Home</Link>
        {deep && !won && <PractiseWay />}
        <Link className={`btn btn-big ${rematch ? 'btn-dark' : 'btn-yellow'}`} to={next.to} data-focus-first={!rematch || undefined} data-testid={next.testId}>
          {next.label}
        </Link>
        {rematch && (
          <Button weight="primary" size="big" disabled={rematch.isLoading} onClick={rematch.run} data-focus-first data-testid="result-rematch">
            Try again
          </Button>
        )}
      </nav>
    </>
  )
}
