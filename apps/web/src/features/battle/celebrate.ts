import type { BattleView } from '@hollowtide/contracts'
import { audio, type JingleName } from '../../audio/AudioManager'

// Winning alone does not pass a trial
function themeOf({ rewards, winner }: BattleView): JingleName {
  const trial = rewards?.trial
  if (trial) return trial.passed ? 'trialPassed' : 'defeat'
  return winner === 0 ? 'victory' : 'defeat'
}

const done = new WeakSet<BattleView>()
// Once for each fight, on the stage or right after it
export function celebrate(battle: BattleView) {
  if (done.has(battle)) return
  done.add(battle)
  audio.setTrack(null)
  if (battle.winner !== null) audio.jingle(themeOf(battle))
}
