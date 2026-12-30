import { useState, type FormEvent } from 'react'
import type { RecoveryView } from '@hollowtide/contracts'
import { useChangePasswordMutation, useCodesSavedMutation, useGetAccountQuery, useLeaveElsewhereMutation, useRenewCodesMutation } from '../../api/endpoints'
import { errorMessage, fieldErrors } from '../../api/errors'
import { uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { CodeList } from '../../ui/CodeList'
import { Field } from '../../ui/Field'
import { Modal } from '../../ui/Modal'
import { Panel } from '../../ui/Panel'
import { SectionTitle } from '../../ui/SectionTitle'
import { ErrorAlert } from '../../ui/states'
import { toast } from '../../ui/toast'
import { PASSWORD_HINT, passwordProblems } from '../auth/problems'
import { needsCare } from './needsCare'

type Sheet = 'password' | 'codes' | 'elsewhere' | null

function codeWords({ left, of, saved }: RecoveryView): string {
  if (!left) return 'You have none. If you forget your password, there is no way back into this account.'
  if (!saved) return `${left} of ${of} left, but you have not said that you kept them.`
  return needsCare({ left, of, saved }) ? `Only ${left} left. Get a new set before you need it.` : `${left} of ${of} left. Each one lets you choose a new password, once.`
}

export function SafetyPanel() {
  const { data: account } = useGetAccountQuery()
  const [sheet, setSheet] = useState<Sheet>(null)
  const close = () => setSheet(null)
  const recovery = account?.recovery

  return (
    <Panel as="section" className="safety">
      <SectionTitle icon={uiIcon('lock')}>Account safety</SectionTitle>
      <div className="safety-row" data-warn={recovery && needsCare(recovery)}>
        <div>
          <h3>Recovery codes</h3>
          <p className="muted" data-testid="codes-left">{recovery ? codeWords(recovery) : 'Looking...'}</p>
        </div>
        <Button size="small" onClick={() => setSheet('codes')} data-testid="safety-codes">New codes</Button>
      </div>
      <div className="safety-row">
        <div>
          <h3>Password</h3>
          <p className="muted">A new one signs you out on every other device.</p>
        </div>
        <Button size="small" onClick={() => setSheet('password')} data-testid="safety-password">Change it</Button>
      </div>
      <div className="safety-row">
        <div>
          <h3>Other devices</h3>
          <p className="muted">Played somewhere that is not yours? End it from here.</p>
        </div>
        <Button size="small" onClick={() => setSheet('elsewhere')} data-testid="safety-elsewhere">Sign them out</Button>
      </div>
      {sheet === 'password' && <PasswordSheet onClose={close} />}
      {sheet === 'codes' && account && <CodesSheet username={account.username} onClose={close} />}
      {sheet === 'elsewhere' && <ElsewhereSheet onClose={close} />}
    </Panel>
  )
}

function PasswordSheet({ onClose }: { onClose: () => void }) {
  const [change, state] = useChangePasswordMutation()
  const [problems, setProblems] = useState<Record<string, string>>({})
  const errors = { ...fieldErrors(state.error), ...problems }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    const found = passwordProblems(password, String(form.get('again')))
    setProblems(found)
    if (Object.keys(found).length || !(await change({ current: String(form.get('current')), password })).data) return
    toast('Your new password is set', { tone: 'good' })
    onClose()
  }
  return (
    <Modal title="Change password" onClose={onClose} testId="password-sheet">
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <Field name="current" label="Password you use now" type="password" autoComplete="current-password" required error={errors.current} testId="safety-current" />
        <Field name="password" label="New password" type="password" autoComplete="new-password" required error={errors.password} hint={PASSWORD_HINT} testId="safety-new" />
        <Field name="again" label="New password again" type="password" autoComplete="new-password" required error={errors.again} testId="safety-again" />
        {state.error && !Object.keys(errors).length ? <ErrorAlert error={state.error} /> : null}
        <Button type="submit" weight="primary" disabled={state.isLoading} data-testid="safety-save">Set new password</Button>
      </form>
    </Modal>
  )
}

function CodesSheet({ username, onClose }: { username: string; onClose: () => void }) {
  const [renew, state] = useRenewCodesMutation()
  const [markSaved] = useCodesSavedMutation()
  const codes = state.data?.codes

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void renew({ password: String(new FormData(event.currentTarget).get('password')) })
  }
  if (!codes) {
    return (
      <Modal title="New recovery codes" onClose={onClose} testId="codes-sheet">
        <form className="stack" onSubmit={submit}>
          <p>You get six new codes. The ones you have now stop working at once.</p>
          <Field name="password" label="Your password" type="password" autoComplete="current-password" required error={state.error ? errorMessage(state.error) : undefined} testId="safety-current" />
          <Button type="submit" weight="primary" disabled={state.isLoading} data-testid="codes-renew">Get new codes</Button>
        </form>
      </Modal>
    )
  }
  return (
    <Modal title="Keep these codes safe" onClose={onClose} testId="codes-sheet">
      <p>They are shown this once. Without your password and without these codes, nobody can open this account again.</p>
      <CodeList username={username} codes={codes} />
      <Button
        weight="primary"
        onClick={() => {
          void markSaved()
          onClose()
        }}
        data-testid="codes-done"
      >
        I kept them
      </Button>
    </Modal>
  )
}

function ElsewhereSheet({ onClose }: { onClose: () => void }) {
  const [leave, state] = useLeaveElsewhereMutation()
  async function go() {
    if (!(await leave()).data) return
    toast('Every other device was signed out', { tone: 'good' })
    onClose()
  }
  return (
    <Modal title="Sign out other devices" onClose={onClose} testId="elsewhere-sheet">
      <p>Everywhere but here, the password will be asked for again.</p>
      <ErrorAlert error={state.error} />
      <Button tone="red" disabled={state.isLoading} onClick={() => void go()} data-focus-first data-testid="elsewhere-go">Sign them out</Button>
    </Modal>
  )
}
