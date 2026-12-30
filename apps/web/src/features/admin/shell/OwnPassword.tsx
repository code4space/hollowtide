import { useState, type FormEvent } from 'react'
import { fieldErrors } from '../../../api/errors'
import { Button } from '../../../ui/Button'
import { Field } from '../../../ui/Field'
import { Modal } from '../../../ui/Modal'
import { ErrorAlert } from '../../../ui/states'
import { toast } from '../../../ui/toast'
import { useChangeOwnPasswordMutation } from '../api/officeApi'
import { OFFICE_PASSWORD_HINT, officePasswordProblems } from './passwords'

export function OwnPassword({ onClose }: { onClose: () => void }) {
  const [change, state] = useChangeOwnPasswordMutation()
  const [problems, setProblems] = useState<Record<string, string>>({})
  const errors = { ...fieldErrors(state.error), ...problems }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    const found = officePasswordProblems(password, String(form.get('again')))
    setProblems(found)
    if (Object.keys(found).length || !(await change({ current: String(form.get('current')), password })).data) return
    toast('Your new password is set. Other sessions were ended.', { tone: 'good' })
    onClose()
  }
  return (
    <Modal title="Your password" onClose={onClose} testId="adm-own-password">
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <Field name="current" label="Password you use now" type="password" autoComplete="current-password" required error={errors.current} testId="adm-current" />
        <Field name="password" label="New password" type="password" autoComplete="new-password" required error={errors.password} hint={OFFICE_PASSWORD_HINT} testId="adm-new" />
        <Field name="again" label="New password again" type="password" autoComplete="new-password" required error={errors.again} testId="adm-again" />
        {Boolean(state.error) && !Object.keys(errors).length && <ErrorAlert error={state.error} />}
        <Button type="submit" weight="primary" disabled={state.isLoading} data-testid="adm-save-password">Set new password</Button>
      </form>
    </Modal>
  )
}
