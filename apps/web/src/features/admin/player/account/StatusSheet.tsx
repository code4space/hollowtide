import { useState } from 'react'
import type { AccountStatus } from '@hollowtide/contracts'
import type { PlayerSheet } from '@hollowtide/contracts/admin'
import { Field } from '../../../../ui/Field'
import { useSetStatusMutation } from '../../api/officeApi'
import { Select } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'

const DAY = 86_400_000
const LENGTHS = [{ value: 1, label: 'One day' }, { value: 3, label: 'Three days' }, { value: 7, label: 'One week' }, { value: 30, label: 'Thirty days' }, { value: 0, label: 'Until I lift it' }]
const WORDS: Record<AccountStatus, { title: string; action: string; note: string }> = {
  active: { title: 'Let them play again', action: 'Let them in', note: 'The account opens at once. The player has to log in again.' },
  suspended: { title: 'Suspend the account', action: 'Suspend', note: 'The player is signed out now and cannot log in for that time. Nothing in the game is lost.' },
  banned: { title: 'Ban the account', action: 'Ban', note: 'The player is signed out now and cannot log in again until you lift the ban. Nothing in the game is lost.' },
}

export function StatusSheet({ sheet, status, onClose }: { sheet: PlayerSheet; status: AccountStatus; onClose: () => void }) {
  const [setStatus] = useSetStatusMutation()
  const [days, setDays] = useState(3)
  const [note, setNote] = useState('')
  const { title, action, note: text } = WORDS[status]
  const blocks = status !== 'active'

  return (
    <DeedSheet
      title={`${title}: ${sheet.username}`} action={action} grave={blocks} confirm={blocks ? sheet.username : undefined} onClose={onClose}
      send={(deed) => setStatus({ player: sheet.id, ...deed, status, note: blocks ? note.trim() : '', until: status === 'suspended' && days ? new Date(Date.now() + days * DAY).toISOString() : null })}
    >
      <p>{text}</p>
      {status === 'suspended' && <Select label="For how long" value={days} options={LENGTHS} onChange={setDays} testId="status-days" />}
      {blocks && <Field name="note" label="What the player reads" value={note} maxLength={200} autoComplete="off" hint="Optional. Shown on the log-in page." onChange={(event) => setNote(event.target.value)} testId="status-note" />}
    </DeedSheet>
  )
}
