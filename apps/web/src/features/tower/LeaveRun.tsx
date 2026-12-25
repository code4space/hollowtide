import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'

export function LeaveRun({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title="End this climb?" onClose={onClose}>
      <p><strong>You keep</strong> every reward already paid, your milestones, your checkpoints and your best floor.</p>
      <p><strong>You lose</strong> this climb: its boons and your place on the stairs. The next one starts from a checkpoint with a rested team.</p>
      <Button tone="red" onClick={onConfirm} data-testid="leave-climb-confirm">End the climb</Button>
    </Modal>
  )
}
