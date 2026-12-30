import { useState, type FormEvent, type ReactNode } from 'react'
import type { AuditChange, ConfirmedDeed } from '@hollowtide/contracts/admin'
import { codeOf, errorMessage, fieldErrors } from '../../../api/errors'
import { Button } from '../../../ui/Button'
import { Field } from '../../../ui/Field'
import { Modal } from '../../../ui/Modal'
import { toast } from '../../../ui/toast'
import { Changes } from './Changes'
import { newRequestId } from './requestId'

export interface DeedProps<Result> {
  title: string
  action: string
  onClose: () => void
  // Sends the change, with its own number and the reason
  send: (deed: ConfirmedDeed) => Promise<{ data?: Result; error?: unknown }>
  // Without it a line says that it is done, and the sheet closes
  onDone?: (result: Result) => void
  children?: ReactNode
  changes?: readonly AuditChange[]
  // What cannot be taken back, or hurts
  grave?: boolean
  // Has to be typed by hand
  confirm?: string
  ready?: boolean
  width?: 'normal' | 'wide'
}

const LEAST_REASON = 3

// Every change goes through here: what will happen, why, and then the button
export function DeedSheet<Result>({ title, action, onClose, send, onDone, children, changes = [], grave = false, confirm, ready = true, width }: DeedProps<Result>) {
  const [requestId] = useState(newRequestId)
  const [reason, setReason] = useState('')
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const errors = fieldErrors(error)
  const allowed = ready && reason.trim().length >= LEAST_REASON && (confirm === undefined || typed === confirm)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!allowed || busy) return
    setBusy(true)
    const { data, error: refused } = await send({ requestId, reason: reason.trim(), confirm: typed })
    setBusy(false)
    // The answer to the first try was lost
    const twice = codeOf(refused) === 'already_done'
    if (refused && !twice) return setError(refused)
    if (onDone && !twice) return onDone(data as Result)
    toast(twice ? 'That was already done' : (data as { summary?: string } | undefined)?.summary ?? 'Done', { tone: 'good' })
    onClose()
  }

  return (
    <Modal title={title} onClose={onClose} width={width} testId="deed-sheet">
      <form className="stack" onSubmit={(event) => void submit(event)}>
        {children}
        <Changes changes={changes} />
        <Field name="reason" label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} autoComplete="off" error={errors.reason} hint="Kept in the records, the player does not see it." testId="deed-reason" />
        {confirm !== undefined && <Field name="confirm" label={`Type ${confirm} to confirm`} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" testId="deed-confirm" />}
        {Boolean(error) && !errors.reason && <p className="alert" role="alert">{Object.values(errors)[0] ?? errorMessage(error)}</p>}
        <div className="adm-sheet-acts">
          <Button tone="white" onClick={onClose}>Cancel</Button>
          <Button type="submit" tone={grave ? 'red' : 'white'} weight={grave ? 'normal' : 'primary'} disabled={!allowed || busy} data-testid="deed-go">{busy ? 'One moment...' : action}</Button>
        </div>
      </form>
    </Modal>
  )
}
