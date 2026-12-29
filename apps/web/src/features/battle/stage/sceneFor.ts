import type { BattleView } from '@hollowtide/contracts'

const ISLANDS = ['drybell', 'lanternmire', 'kiln', 'vane', 'stillwater']

export function sceneFor({ mode, islandId }: BattleView) {
  if (mode === 'tower') return 'battle/tower'
  if (mode === 'trial') return 'battle/stillwater'
  return `battle/${islandId && ISLANDS.includes(islandId) ? islandId : 'arena'}`
}
