import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { BattleView } from '@hollowtide/contracts'
import { useAppSelector } from '../../../app/store'
import { sceneOf } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Scene } from '../../../ui/Scene'
import { ErrorAlert } from '../../../ui/states'
import { Story } from '../../../ui/Story'
import { SleeperBackdrop } from '../boss/end/SleeperBackdrop'
import { SleeperSpoils } from '../boss/end/SleeperSpoils'
import { showOf } from '../boss/registry'
import { celebrate } from '../celebrate'
import { NewCommand } from '../prepare/NewCommand'
import { sceneFor } from '../stage/sceneFor'
import '../stage/verdict.css'
import { Confetti } from './Confetti'
import { lessonOf } from './lesson'
import { nextStep } from './nextStep'
import { Farewell, LessonNote, Stirring } from './Notices'
import { Spoils } from './Spoils'
import { useRematch } from './useRematch'
import { useSettled } from './useSettled'
import { VictorCard } from './VictorCard'
import { outcomeOf, victorsOf } from './victors'
import './result.css'
import './victor.css'

const SHOW = 3200

export function ResultView({ battle, children }: { battle: BattleView; children?: ReactNode }) {
  const { rewards, mode, winner } = battle
  const won = winner === 0
  const undecided = winner === null
  const victors = victorsOf(battle)
  const lesson = lessonOf(battle)
  const lost = victors.find(({ exiled }) => exiled)
  const lastDive = useAppSelector((state) => state.battle.lastDive)
  const next = nextStep(battle, won, lastDive?.restless)
  const sleeper = showOf(battle)
  const rematch = useRematch(battle)
  const { settled, settle } = useSettled(SHOW)
  const actions = useRef<HTMLElement>(null)

  useEffect(() => celebrate(battle), [battle])
  // From here on Enter leads onward
  useEffect(() => {
    if (settled) actions.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [settled])

  return (
    <main className="result" data-won={won} data-settled={settled} data-sleeper={sleeper?.id} onPointerDown={settled ? undefined : settle} data-testid="screen-result">
      {sleeper ? <SleeperBackdrop show={sleeper} battle={battle} /> : <Scene src={sceneOf(sceneFor(battle))} clear={won} />}
      {won ? <Confetti elements={victors.map(({ unit }) => unit.elements[0]!)} /> : <div className="deep-water" aria-hidden />}
      <i className="tide" aria-hidden />
      <header className="result-head">
        <h1 className="sign">{undecided ? 'NO RESULT' : won ? 'YOU WIN' : 'YOU LOSE'}</h1>
        {!undecided && <p className="pill">{outcomeOf(battle)}</p>}
      </header>
      {/* Next to an exile nobody else matters */}
      {rewards?.exiled ? (
        <Farewell exiled={rewards.exiled} unit={lost?.unit} />
      ) : (
        <ul className="victors" aria-label="Your team">
          {victors.map((victor, index) => (
            <VictorCard key={victor.unit.id} victor={victor} index={index} won={won} settled={settled} />
          ))}
        </ul>
      )}
      <div className="result-notes">
        {rewards?.deep && <SleeperSpoils deep={rewards.deep} settled={settled} />}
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
        <Link className={`btn btn-big ${rematch ? 'btn-dark' : 'btn-yellow'}`} to={next.to} data-focus-first={!rematch || undefined} data-testid={next.testId}>
          {next.label}
        </Link>
        {rematch && (
          <Button weight="primary" size="big" disabled={rematch.isLoading} onClick={rematch.run} data-focus-first data-testid="result-rematch">
            Try again
          </Button>
        )}
      </nav>
    </main>
  )
}
