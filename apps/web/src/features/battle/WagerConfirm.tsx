import { useState } from 'react'
import { useGetCreatureQuery } from '../../api/endpoints'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'

interface Props {
  creatureId: string
  onConfirm: () => void
  onClose: () => void
}

export function WagerConfirm({ creatureId, onConfirm, onClose }: Props) {
  const creature = useGetCreatureQuery(creatureId).data
  const [accepted, setAccepted] = useState(false)
  const name = creature?.species.name ?? 'this creature'

  return (
    <Modal title="High Stakes" onClose={onClose} testId="wager-dialog">
      <p>
        If you lose, <strong>{name}</strong> (Lv.{creature?.level}) is exiled from your collection permanently. It cannot
        be recovered.
      </p>
      <label className="row">
        <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} data-testid="wager-accept" />
        I understand I may lose {name} forever.
      </label>
      <Button tone="red" disabled={!accepted || !creature} onClick={onConfirm} data-testid="wager-confirm">
        Wager and battle
      </Button>
    </Modal>
  )
}
