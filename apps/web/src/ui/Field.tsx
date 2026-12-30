import { useId, useState, type InputHTMLAttributes } from 'react'
import './field.css'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  name: string
  label: string
  hint?: string
  error?: string
  testId?: string
}

export function Field({ name, label, hint, error, testId, type = 'text', ...input }: Props) {
  const id = useId()
  const [shown, setShown] = useState(false)
  const secret = type === 'password'
  const verb = shown ? 'Hide' : 'Show'
  const described = error ? `${id}-error` : hint && `${id}-hint`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box" data-secret={secret || undefined}>
        <input
          {...input}
          id={id}
          name={name}
          type={secret && shown ? 'text' : type}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={described}
          data-testid={testId}
        />
        {secret && (
          <button type="button" className="field-eye" aria-label={`${verb} ${label.toLowerCase()}`} tabIndex={input.tabIndex} onClick={() => setShown(!shown)}>
            {verb}
          </button>
        )}
      </div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
      {hint && !error && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}
