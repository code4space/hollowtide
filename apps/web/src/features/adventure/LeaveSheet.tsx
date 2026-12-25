import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'

export function LeaveSheet({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title="Leave the island?" onClose={onClose}>
      <p>You keep everything you found and every place you cleared. Next time you start from the pier or a camp.</p>
      <Button tone="red" onClick={onConfirm} data-testid="leave-confirm">Leave</Button>
    </Modal>
  )
}
