import type { BattleMode } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'

interface Props {
  mode: BattleMode
  onConfirm: () => void
  onClose: () => void
}

export function ForfeitSheet({ mode, onConfirm, onClose }: Props) {
  const isLesson = mode === 'practice'
  return (
    <Modal title={isLesson ? 'Leave the lesson?' : 'Forfeit?'} onClose={onClose}>
      <p>{isLesson ? 'Nothing is lost. Next time it starts from the beginning.' : 'Forfeiting counts as a loss.'}</p>
      {mode === 'highStakes' && <p className="alert">High Stakes: your wagered creature will be exiled permanently.</p>}
      {mode === 'duel' && <p>Your opponent wins, and there is no prize for you.</p>}
      {mode === 'adventure' && <p>Your expedition ends too. You keep every place you cleared.</p>}
      <div className="menu-row">
        <Button weight="primary" onClick={onClose} data-focus-first="">{isLesson ? 'Stay' : 'Fight on'}</Button>
        <Button tone="red" onClick={onConfirm} data-testid="forfeit-confirm">{isLesson ? 'Leave' : 'Forfeit battle'}</Button>
      </div>
    </Modal>
  )
}
