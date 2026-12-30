import { useState, type FormEvent, type ReactNode } from 'react'
import { useLoginMutation, useRecoverMutation, useRegisterMutation } from '../../api/endpoints'
import { errorMessage, fieldErrors } from '../../api/errors'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { toast } from '../../ui/toast'
import { PASSWORD_HINT, passwordProblems } from './problems'
import { rememberSailor } from './sailor'

export type Mode = 'login' | 'register' | 'recover'

interface Props {
  // Survives the step from one tab to the other
  username: string
  onUsername: (username: string) => void
  // Out of sight: fillable, but no stop for the keyboard
  tucked: boolean
  onMode: (mode: Mode) => void
}
interface Asked { isLoading: boolean; error?: unknown }

const textIn = (form: FormData, name: string) => String(form.get(name) ?? '')
// Passwords are taken as they are, names and codes without the spaces around them
const wordIn = (form: FormData, name: string) => textIn(form, name).trim()

interface SlipProps { label: string; state: Asked; tucked: boolean; errors: Record<string, string>; action: string; onSend: (form: FormData) => void; children: ReactNode; after?: ReactNode }

function Slip({ label, state, tucked, errors, action, onSend, children, after }: SlipProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state.isLoading) onSend(new FormData(event.currentTarget))
  }
  return (
    <form className="gate-form" onSubmit={submit} aria-label={label}>
      {children}
      {Boolean(state.error) && !Object.keys(errors).length && <p className="alert" role="alert">{errorMessage(state.error)}</p>}
      <Button type="submit" weight="primary" size="big" disabled={state.isLoading} tabIndex={tucked ? -1 : undefined} data-testid="auth-submit">
        {state.isLoading ? 'Casting off...' : action}
      </Button>
      {after}
    </form>
  )
}

const nameField = ({ username, onUsername, tucked }: Props, errors: Record<string, string>, hint?: string) => (
  <Field
    name="username" label="Username" autoComplete="username" required defaultValue={username} tabIndex={tucked ? -1 : undefined} testId="auth-username"
    onInput={(event) => onUsername(event.currentTarget.value)} error={errors.username} hint={hint}
  />
)

function LoginForm(props: Props) {
  const [login, state] = useLoginMutation()
  const errors = fieldErrors(state.error)
  const tabIndex = props.tucked ? -1 : undefined

  async function send(form: FormData) {
    if ((await login({ username: wordIn(form, 'username'), password: textIn(form, 'password') })).data) rememberSailor()
  }
  return (
    <Slip
      label="Log in" state={state} tucked={props.tucked} errors={errors} action="Step ashore" onSend={(form) => void send(form)}
      after={!props.tucked && <Button weight="quiet" size="small" onClick={() => props.onMode('recover')} data-testid="auth-lost">I lost my password</Button>}
    >
      {nameField(props, errors)}
      <Field name="password" label="Password" type="password" autoComplete="current-password" required tabIndex={tabIndex} testId="auth-password" error={errors.password} />
    </Slip>
  )
}

function NewPassword({ errors, tabIndex }: { errors: Record<string, string>; tabIndex?: number }) {
  return (
    <>
      <Field name="password" label="Password" type="password" autoComplete="new-password" required tabIndex={tabIndex} testId="auth-password" error={errors.password} hint={PASSWORD_HINT} />
      <Field name="again" label="Password again" type="password" autoComplete="new-password" required tabIndex={tabIndex} testId="auth-again" error={errors.again} />
    </>
  )
}

function RegisterForm(props: Props) {
  const [register, state] = useRegisterMutation()
  const [problems, setProblems] = useState<Record<string, string>>({})
  const errors = { ...fieldErrors(state.error), ...problems }

  async function send(form: FormData) {
    const password = textIn(form, 'password')
    const found = passwordProblems(password, textIn(form, 'again'))
    setProblems(found)
    if (Object.keys(found).length) return
    if ((await register({ username: wordIn(form, 'username'), password })).data) rememberSailor()
  }
  return (
    <Slip label="Register" state={state} tucked={props.tucked} errors={errors} action="Create account" onSend={(form) => void send(form)}>
      {nameField(props, errors, 'Other players see this name. Letters, numbers and _')}
      <NewPassword errors={errors} tabIndex={props.tucked ? -1 : undefined} />
    </Slip>
  )
}

function RecoverForm(props: Props) {
  const [recover, state] = useRecoverMutation()
  const [problems, setProblems] = useState<Record<string, string>>({})
  const errors = { ...fieldErrors(state.error), ...problems }

  async function send(form: FormData) {
    const password = textIn(form, 'password')
    const found = passwordProblems(password, textIn(form, 'again'))
    setProblems(found)
    if (Object.keys(found).length) return
    const { data } = await recover({ username: wordIn(form, 'username'), code: wordIn(form, 'code'), password })
    if (!data) return
    rememberSailor()
    toast(`Your new password is set. ${data.recoveryCodes ? 'Codes you had before no longer work.' : 'That code is used up now.'}`, { tone: 'good' })
  }
  return (
    <Slip
      label="Choose a new password" state={state} tucked={false} errors={errors} action="Set new password" onSend={(form) => void send(form)}
      after={<Button weight="quiet" size="small" onClick={() => props.onMode('login')} data-testid="auth-back">Back to log in</Button>}
    >
      <p className="gate-help">Use one of the recovery codes you kept when you registered. None left? Whoever runs this game can give you a new one.</p>
      {nameField(props, errors)}
      <Field name="code" label="Recovery code" placeholder="ABCD-EFGH-JKLM" autoComplete="off" required testId="auth-code" error={errors.code} />
      <NewPassword errors={errors} />
    </Slip>
  )
}

const FORMS = { login: LoginForm, register: RegisterForm, recover: RecoverForm }
export function AuthForm({ mode, ...props }: Props & { mode: Mode }) {
  const Form = FORMS[mode]
  return <Form {...props} />
}
