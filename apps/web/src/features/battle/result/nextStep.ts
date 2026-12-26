import type { BattleView } from '@hollowtide/contracts'

export function nextStep({ mode, boss }: Pick<BattleView, 'mode' | 'boss'>, won: boolean) {
  if (mode === 'adventure') return { to: '/adventure', label: 'Back to the map', testId: 'result-map' }
  if (mode === 'tower') return { to: '/tower', label: 'Back to the tower', testId: 'result-tower' }
  if (mode === 'duel') return { to: '/duel', label: 'Back to the duels', testId: 'result-duels' }
  if (mode === 'deep') return { to: won || !boss?.sleeper ? '/deep' : `/deep/${boss.sleeper.id}`, label: won ? 'Back to the Undertow' : 'Change team', testId: 'result-deep' }
  return { to: '/prepare', label: won ? 'Battle again' : 'Change team', testId: 'result-again' }
}
