import { KeyCap } from '../KeyCap'

const ROLES = [
  ['type-display', 'Hollowtide 2310'],
  ['type-title', 'The harbour at dusk'],
  ['type-label', 'Next landing'],
  ['hud-number', '1284'],
  ['type-body', 'The tide stopped eleven days ago, and the boats have not moved since.'],
  ['type-small', 'Ahead: Slag Jetty, level 19'],
] as const

export const Words = () => (
  <div className="stack">
    {ROLES.map(([role, text]) => (
      <p key={role} className={role}>
        {text} <code>{role}</code>
      </p>
    ))}
    <p className="row">
      {['Enter', 'Escape', 'ArrowLeft', 'q', '1'].map((name) => (
        <KeyCap key={name} name={name} />
      ))}
      <code>{'<KeyCap name="Enter" />'}</code>
    </p>
  </div>
)
