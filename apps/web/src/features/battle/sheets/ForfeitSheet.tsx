import type { BattleMode } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'

interface Props {
  mode: BattleMode
  onConfirm: () => void
  onClose: () => void
}

const PLAIN = { title: 'Forfeit?', text: 'Forfeiting counts as a loss.', stay: 'Fight on', leave: 'Forfeit battle' }
const WORDS: Partial<Record<BattleMode, typeof PLAIN>> = {
  practice: { title: 'Leave the lesson?', text: 'Nothing is lost. Next time it starts from the beginning.', stay: 'Stay', leave: 'Leave' },
  trial: { title: 'Step back from the water?', text: 'Nothing is lost. The reflection waits, and you can try again at once.', stay: 'Fight on', leave: 'Step back' },
}

export function ForfeitSheet({ mode, onConfirm, onClose }: Props) {
  const { title, text, stay, leave } = WORDS[mode] ?? PLAIN
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      {mode === 'highStakes' && <p className="alert">High Stakes: your wagered creature will be exiled permanently.</p>}
      {mode === 'duel' && <p>Your opponent wins, and there is no prize for you.</p>}
      {mode === 'adventure' && <p>Your expedition ends too. You keep every place you cleared.</p>}
      <div className="menu-row">
        <Button weight="primary" onClick={onClose} data-focus-first="">{stay}</Button>
        <Button tone="red" onClick={onConfirm} data-testid="forfeit-confirm">{leave}</Button>
      </div>
    </Modal>
  )
}
