import type { BattleEvent, BattleView, VowId } from '@hollowtide/contracts'

const BY_OUR_FALL: readonly VowId[] = ['nobodyFalls', 'letItRise']
const BY_THEIR_FALL: readonly VowId[] = ['eyesOnIt']

function decidesIt(event: BattleEvent, id: VowId, { units }: BattleView): boolean {
  if (event.t === 'round') return id === 'letItRise'
  if (event.t !== 'faint') return false
  const ours = units.find((unit) => unit.id === event.unit)?.side === 0
  return (ours ? BY_OUR_FALL : BY_THEIR_FALL).includes(id)
}

// The server tells it with the whole move, the player sees it where it happened
export function vowAt(event: BattleEvent, battle: BattleView, final: BattleView | undefined): BattleView['vow'] {
  const next = final?.vow
  if (!next || !battle.vow || !decidesIt(event, next.id, battle)) return battle.vow
  // A new round breaks nothing by itself
  return event.t === 'round' && next.state === 'broken' ? battle.vow : next
}
