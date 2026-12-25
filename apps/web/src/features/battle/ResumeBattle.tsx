import { Link, useNavigate } from 'react-router-dom'
import type { BattleMode } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { MODE_NAMES } from '../../lib/game'
import { Button } from '../../ui/Button'

export function ResumeBattle({ mode }: { mode: BattleMode }) {
  return (
    <section className="pixel panel state-box">
      <h2>Battle in progress</h2>
      <p>Finish your {MODE_NAMES[mode]} battle before you start another.</p>
      <Link className="btn btn-orange" to="/battle" onClick={() => audio.play('click')} data-testid="resume-battle">Back to the battle</Link>
    </section>
  )
}

// Stands in for a fight button
export function BattleFirst({ className }: { className: string }) {
  const navigate = useNavigate()
  return (
    <Button tone="orange" className={className} onClick={() => navigate('/battle')} data-testid="battle-first">
      Finish your open battle
    </Button>
  )
}
