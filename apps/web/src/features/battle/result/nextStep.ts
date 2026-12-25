import type { BattleMode } from '@hollowtide/contracts'

export function nextStep(mode: BattleMode, won: boolean) {
  if (mode === 'adventure') return { to: '/adventure', label: 'Back to the map', testId: 'result-map' }
  if (mode === 'tower') return { to: '/tower', label: 'Back to the tower', testId: 'result-tower' }
  if (mode === 'duel') return { to: '/duel', label: 'Back to the duels', testId: 'result-duels' }
  return { to: '/prepare', label: won ? 'Battle again' : 'Change team', testId: 'result-again' }
}
