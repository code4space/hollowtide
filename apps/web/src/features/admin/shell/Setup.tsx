import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fieldErrors } from '../../../api/errors'
import { Field } from '../../../ui/Field'
import { useSetUpMutation } from '../api/officeApi'
import { Desk } from './Desk'
import { OFFICE_PASSWORD_HINT, officePasswordProblems } from './passwords'

export function Setup() {
  const [setUp, state] = useSetUpMutation()
  const [problems, setProblems] = useState<Record<string, string>>({})
  const navigate = useNavigate()
  const errors = { ...fieldErrors(state.error), ...problems }

  async function send(form: FormData) {
    const password = String(form.get('password'))
    const found = officePasswordProblems(password, String(form.get('again')))
    setProblems(found)
    if (Object.keys(found).length) return
    if ((await setUp({ code: String(form.get('code')).trim(), password })).data) void navigate('/admin', { replace: true })
  }
  return (
    <Desk
      title="Your own key" line="Type the setup code you were given, then choose a password only you know. The code works once." action="Set password and enter" state={state} problems={problems}
      onSend={(form) => void send(form)} after={<p className="muted"><Link to="/admin">Back to sign in</Link></p>}
    >
      <Field name="code" label="Setup code" placeholder="ABCD-EFGH-JKLM-NPQR-STUV" autoComplete="one-time-code" required error={errors.code} testId="adm-code" />
      <Field name="password" label="New password" type="password" autoComplete="new-password" required error={errors.password} hint={OFFICE_PASSWORD_HINT} testId="adm-password" />
      <Field name="again" label="New password again" type="password" autoComplete="new-password" required error={errors.again} testId="adm-again" />
    </Desk>
  )
}
