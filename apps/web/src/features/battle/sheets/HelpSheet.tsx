import { useState } from 'react'
import type { BattleMode } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { KeyCap } from '../../../ui/KeyCap'
import { Modal } from '../../../ui/Modal'
import { ElementSchool } from '../../practice/elements/ElementSchool'

export function HelpSheet({ mode, onClose }: { mode: BattleMode; onClose: () => void }) {
  const [wheel, setWheel] = useState(false)
  if (wheel) {
    return (
      <Modal title="Ten elements" onClose={() => setWheel(false)} width="wide" testId="help-wheel">
        <ElementSchool />
      </Modal>
    )
  }
  return (
    <Modal title="How to battle" onClose={onClose}>
      <p><b>Choose a card,</b> then a target. The bright part of a health bar is what the hit would take.</p>
      <p><b>Abilities</b> need a few turns before you can use them again. The small clock counts down.</p>
      <p><b>Guard</b> is the row of shields. Every hit on a weak spot takes one off. At zero the creature is Broken: it loses its turn and takes more damage.</p>
      <p><b>Elements:</b> every one beats two others. <Button size="small" onClick={() => setWheel(true)} data-testid="help-elements">Show me the wheel</Button></p>
      <p><b>Above every foe</b> you see its next move and whom it means.</p>
      <p><b>Reactions:</b> hit a burned, chilled, shocked, poisoned or sleeping foe with the right element. The forecast names it.</p>
      <p><b>Ultimate:</b> your wave fills with every blow. At 100 it is ready.</p>
      <p><b>Commands</b> are your own voice, one each round. They cost Resolve, the row of lamps, and do not end the turn.</p>
      <p><b>Resolve</b> starts at 2. You gain 1 each round, and 1 when a teammate falls.</p>
      <p><KeyCap name="C" /> leads to your commands, <KeyCap name="6" /> to <KeyCap name="9" /> call one at once.</p>
      <p><b>Chain:</b> when teammates hit the same foe with abilities in one round, each hits harder than the last.</p>
      {mode === 'trial' && <p><b>The vow:</b> winning is not enough here. The seal at the top says how it has to be won, and how it stands. A broken vow costs nothing but another try.</p>}
      {mode !== 'duel' && mode !== 'practice' && mode !== 'trial' && <p><b>First mate:</b> once somebody can take the wheel for you, <KeyCap name="H" /> gives the orders. Touch any card, and it is yours again.</p>}
      {mode === 'duel' && (
        <>
          <p><b>Clock:</b> when your time runs out, your Familiar defends. Three silent turns in a row lose the duel.</p>
          <p><b>Last round:</b> if both teams still stand, the healthier one wins.</p>
        </>
      )}
      <p><b>Watching:</b> tap, click or press a key to skip ahead.</p>
      <p><b>Rather play than read?</b> Slack Water, at the harbour, has a lesson for each of these.</p>
      <p>Press <KeyCap name="?" /> in battle to see every key.</p>
    </Modal>
  )
}
