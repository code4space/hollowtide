import { Link } from 'react-router-dom'
import { fieldErrors } from '../../../api/errors'
import { Field } from '../../../ui/Field'
import { useSignInMutation } from '../api/officeApi'
import { Desk } from './Desk'

export function SignIn() {
  const [signIn, state] = useSignInMutation()
  const errors = fieldErrors(state.error)
  return (
    <Desk
      title="Who is there?" line="This door is for the people who look after the game. Player accounts do not open it." action="Sign in" state={state}
      onSend={(form) => void signIn({ name: String(form.get('name')).trim(), password: String(form.get('password')) })}
      after={<p className="muted">You have a setup code? <Link to="/admin/setup">Choose your password</Link></p>}
    >
      <Field name="name" label="Name" autoComplete="username" required error={errors.name} testId="adm-name" />
      <Field name="password" label="Password" type="password" autoComplete="current-password" required error={errors.password} testId="adm-password" />
    </Desk>
  )
}
