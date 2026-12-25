import type { BossView } from '@hollowtide/contracts'
import { Modal } from '../../../ui/Modal'

export function BossSheet({ boss, onClose }: { boss: BossView; onClose: () => void }) {
  return (
    <Modal title={boss.name} onClose={onClose} testId="boss-sheet">
      <p>{boss.rule}</p>
      <p><strong>{boss.notice}.</strong></p>
      {boss.omen && <p><b>{boss.omen.name}:</b> {boss.omen.text} Break its Guard to stop it.</p>}
    </Modal>
  )
}
