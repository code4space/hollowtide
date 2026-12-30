import type { BattleView, SleeperStage } from '@hollowtide/contracts'
import { backTo, diveTo } from '../../deep/sleepers'

function below(sleeper: SleeperStage | null | undefined, won: boolean) {
  if (!sleeper) return { to: '/deep', label: 'Back to the Undertow' }
  return won ? { to: backTo(sleeper.id), label: 'Back to the Undertow' } : { to: diveTo(sleeper.id, sleeper.restless ? 'restless' : sleeper.depth), label: 'Change team' }
}

export function nextStep({ mode, boss, rewards }: Pick<BattleView, 'mode' | 'boss'> & Partial<Pick<BattleView, 'rewards'>>, won: boolean) {
  if (mode === 'adventure') return { to: '/adventure', label: 'Back to the map', testId: 'result-map' }
  if (mode === 'tower') return { to: '/tower', label: 'Back to the tower', testId: 'result-tower' }
  if (mode === 'duel') return { to: '/duel', label: 'Back to the duels', testId: 'result-duels' }
  if (mode === 'trial') {
    const trial = rewards?.trial
    return { to: trial ? `/collection/${trial.creatureId}` : '/collection', label: trial?.passed ? `To ${trial.name}` : 'Back', testId: 'result-trial' }
  }
  if (mode === 'deep') return { ...below(boss?.sleeper, won), testId: 'result-deep' }
  return { to: '/prepare', label: won ? 'Battle again' : 'Change team', testId: 'result-again' }
}
