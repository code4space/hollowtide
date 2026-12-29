import { useEffect, useState, type ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { sceneOf } from '../../../lib/art'
import { Scene } from '../../../ui/Scene'
import { CompanionStage } from '../boss/end/CompanionStage'
import { SleeperBackdrop } from '../boss/end/SleeperBackdrop'
import { showOf } from '../boss/registry'
import { celebrate } from '../celebrate'
import { sceneFor } from '../stage/sceneFor'
import '../stage/verdict.css'
import { ResultPage } from './ResultPage'
import { useSettled } from './useSettled'
import './result.css'
import './victor.css'

const SHOW = 3200

// Whoever came up from the deep is met before any number
export function ResultView({ battle, children }: { battle: BattleView; children?: ReactNode }) {
  const won = battle.rewards?.trial?.passed ?? battle.winner === 0
  const companion = battle.rewards?.deep?.familiar ?? null
  const [met, setMet] = useState(!companion)
  const { settled, settle } = useSettled(SHOW, met)
  const sleeper = showOf(battle)

  useEffect(() => celebrate(battle), [battle])

  return (
    <main className="result" data-won={won} data-settled={settled} data-sleeper={sleeper?.id} data-scene={met ? undefined : 'companion'} onPointerDown={met && !settled ? settle : undefined} data-testid="screen-result">
      {sleeper ? <SleeperBackdrop show={sleeper} battle={battle} /> : <Scene src={sceneOf(sceneFor(battle))} clear={won} />}
      {companion && !met ? <CompanionStage creature={companion} onNext={() => setMet(true)} /> : <ResultPage battle={battle} settled={settled}>{children}</ResultPage>}
    </main>
  )
}
