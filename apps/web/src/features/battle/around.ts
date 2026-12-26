import type { BattleEvent, BattleView } from '@hollowtide/contracts'

type Chain = Extract<BattleEvent, { t: 'chain' }>
type Guard = Extract<BattleEvent, { t: 'guard' }>

// Only these wear a Guard down
const DIRECT = ['hit', 'counter']
const ENDS = ['move', 'turn', 'round', 'end', 'boss']
const isDirect = (event: BattleEvent) => event.t === 'damage' && DIRECT.includes(event.source)

// What follows a blow and belongs to it: Guard it cost, a chain it closed
export function aroundBlow(event: BattleEvent, later: BattleEvent[], battle: BattleView): { chain?: Chain; chipped?: number } {
  if (event.t !== 'damage' || !isDirect(event)) return {}
  const end = later.findIndex((next) => ENDS.includes(next.t) || isDirect(next))
  const own = end < 0 ? later : later.slice(0, end)
  const chain = own.find((next): next is Chain => next.t === 'chain' && next.unit === event.unit)
  const guard = own.find((next): next is Guard => next.t === 'guard' && next.unit === event.unit)
  const before = battle.units.find(({ id }) => id === event.unit)?.guard ?? 0
  return { chain, chipped: guard ? Math.max(0, before - guard.guard) : 0 }
}
