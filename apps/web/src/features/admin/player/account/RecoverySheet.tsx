import { useState } from 'react'
import type { PlayerSheet, RecoveryIssued } from '@hollowtide/contracts/admin'
import { useIssueRecoveryMutation } from '../../api/officeApi'
import { CodeSheet } from '../../parts/CodeSheet'
import { DeedSheet } from '../../parts/DeedSheet'

export function RecoverySheet({ sheet, onClose }: { sheet: PlayerSheet; onClose: () => void }) {
  const [issue] = useIssueRecoveryMutation()
  const [issued, setIssued] = useState<RecoveryIssued | null>(null)
  if (issued) return <CodeSheet title={`Reset code for ${sheet.username}`} {...issued} onClose={onClose} text={`${sheet.username} opens the log-in page, chooses "I lost my password", and types this code with a new password.`} />
  return (
    <DeedSheet title={`Reset code for ${sheet.username}`} action="Make a code" onClose={onClose} onDone={setIssued} send={({ requestId, reason }) => issue({ player: sheet.id, requestId, reason })}>
      <p>Be sure that you are talking to the owner of the account. Ask for something only they can know, such as a Familiar they have or when they joined.</p>
      <p className="muted">You never see their password. A code you gave out earlier stops working.</p>
    </DeedSheet>
  )
}
