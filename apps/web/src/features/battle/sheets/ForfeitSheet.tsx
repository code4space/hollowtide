import type { BattleMode } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'

interface Props {
  mode: BattleMode
  onConfirm: () => void
  onClose: () => void
}

export function ForfeitSheet({ mode, onConfirm, onClose }: Props) {
  return (
    <Modal title="Forfeit?" onClose={onClose}>
      <p>Forfeiting counts as a loss.</p>
      {mode === 'highStakes' && <p className="alert">High Stakes: your wagered creature will be exiled permanently.</p>}
      {mode === 'duel' && <p>Your opponent wins, and there is no prize for you.</p>}
      {mode === 'adventure' && <p>Your expedition ends too. You keep every place you cleared.</p>}
      <div className="menu-row">
        <Button weight="primary" onClick={onClose} data-focus-first="">Fight on</Button>
        <Button tone="red" onClick={onConfirm} data-testid="forfeit-confirm">Forfeit battle</Button>
      </div>
    </Modal>
  )
}
