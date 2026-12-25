import { useState } from 'react'
import type { BattleView, UnitView } from '@hollowtide/contracts'
import { playerActor } from '../commands'

// Whoever is up, else whoever was last
export function useActor(battle: BattleView) {
  const own = playerActor(battle)
  const [lastId, setLastId] = useState(own?.id)
  if (own && own.id !== lastId) setLastId(own.id)
  const find = (test: (unit: UnitView) => boolean) => battle.units.find((unit) => unit.side === 0 && test(unit))
  return { own, actor: own ?? find(({ id, hp }) => id === lastId && hp > 0) ?? find(({ hp }) => hp > 0) ?? battle.units[0]! }
}
