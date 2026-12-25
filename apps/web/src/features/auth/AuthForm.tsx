import type { FormEvent } from 'react'
import { useLoginMutation, useRegisterMutation } from '../../api/endpoints'
import { errorMessage, fieldErrors } from '../../api/errors'
import { Button } from '../../ui/Button'
import { rememberSailor } from './sailor'

export type Mode = 'login' | 'register'

interface FieldProps {
  name: string
  label: string
  type: string
  autoComplete: string
  tabIndex: number | undefined
  defaultValue?: string
  onInput?: (event: FormEvent<HTMLInputElement>) => void
  error?: string
}

function Field({ name, label, error, ...input }: FieldProps) {
  return (
    <label className="field">
      {label}
      <input
        {...input}
        name={name}
        required
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        data-testid={`auth-${name}`}
      />
      {error && (
        <span className="field-error" id={`${name}-error`}>
          {error}
        </span>
      )}
    </label>
  )
}

interface Props {
  mode: Mode
  // Survives the step from one tab to the other
  username: string
  onUsername: (username: string) => void
  // Out of sight: fillable, but no stop for the keyboard
  tucked: boolean
}

export function AuthForm({ mode, username, onUsername, tucked }: Props) {
  const [login, loginState] = useLoginMutation()
  const [register, registerState] = useRegisterMutation()
  const state = mode === 'login' ? loginState : registerState
  const tabIndex = tucked ? -1 : undefined
  const errors = state.error ? fieldErrors(state.error) : {}
  const hasFieldErrors = Object.keys(errors).length > 0

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const credentials = { username: String(data.get('username')).trim(), password: String(data.get('password')) }
    const { data: session } = await (mode === 'login' ? login : register)(credentials)
    if (session) rememberSailor()
  }

  return (
    <form className="gate-form" onSubmit={submit} aria-label={mode === 'login' ? 'Log in' : 'Register'}>
      <Field
        name="username"
        label="Username"
        type="text"
        tabIndex={tabIndex}
        autoComplete="username"
        defaultValue={username}
        onInput={(event) => onUsername(event.currentTarget.value)}
        error={errors.username}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        tabIndex={tabIndex}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        error={errors.password}
      />
      {state.error && !hasFieldErrors && (
        <p className="alert" role="alert">
          {errorMessage(state.error)}
        </p>
      )}
      <Button type="submit" weight="primary" size="big" disabled={state.isLoading} tabIndex={tabIndex} data-testid="auth-submit">
        {state.isLoading ? 'Casting off...' : mode === 'login' ? 'Step ashore' : 'Create account'}
      </Button>
    </form>
  )
}
