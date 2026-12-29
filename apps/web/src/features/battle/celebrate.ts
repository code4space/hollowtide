import type { BattleView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'

const done = new WeakSet<BattleView>()
// Once for each fight, on the stage or right after it
export function celebrate(battle: BattleView) {
  if (done.has(battle)) return
  done.add(battle)
  audio.setTrack(null)
  // Winning alone does not pass a trial
  const isGood = battle.rewards?.trial?.passed ?? battle.winner === 0
  if (battle.winner !== null) audio.jingle(isGood ? 'victory' : 'defeat')
}
