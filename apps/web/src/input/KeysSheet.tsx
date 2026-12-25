import { Modal } from '../ui/Modal'
import { KeyList } from './KeyList'
import type { ShortcutGroup } from './shortcuts'

export const KeysSheet = ({ groups, onClose }: { groups: ShortcutGroup[]; onClose: () => void }) => (
  <Modal title="Keys" onClose={onClose} testId="keys-sheet" width={groups.length > 0 ? 'wide' : 'normal'}>
    <KeyList groups={groups} />
  </Modal>
)
