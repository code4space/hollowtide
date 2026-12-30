import type { FormEvent, ReactNode } from 'react'
import { errorMessage, fieldErrors } from '../../../api/errors'
import { personOf, sceneOf } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Scene } from '../../../ui/Scene'

interface Props { title: string; line: string; action: string; state: { isLoading: boolean; error?: unknown }; problems?: Record<string, string>; onSend: (form: FormData) => void; children: ReactNode; after?: ReactNode }

// The counter in front of the office, before anybody is let in
export function Desk({ title, line, action, state, problems = {}, onSend, children, after }: Props) {
  const told = Object.keys({ ...fieldErrors(state.error), ...problems }).length > 0
  return (
    <main className="adm-door" data-testid="adm-door">
      <Scene src={sceneOf('harbor')} />
      <form
        className="pixel panel adm-desk"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          if (!state.isLoading) onSend(new FormData(event.currentTarget))
        }}
      >
        <header>
          <img src={personOf('odd')} alt="" width={48} height={48} draggable={false} />
          <div>
            <p className="type-label">Harbour Office</p>
            <h1>{title}</h1>
          </div>
        </header>
        <p>{line}</p>
        {children}
        {Boolean(state.error) && !told && <p className="alert" role="alert">{errorMessage(state.error)}</p>}
        <Button type="submit" weight="primary" size="big" disabled={state.isLoading} data-testid="adm-enter">{state.isLoading ? 'One moment...' : action}</Button>
        {after}
      </form>
    </main>
  )
}
