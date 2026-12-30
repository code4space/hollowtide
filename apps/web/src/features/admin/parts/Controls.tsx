import { useEffect, useId, useState, type ReactNode } from 'react'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

interface SelectProps<T extends string | number> { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void; testId?: string; quiet?: boolean; disabled?: boolean }
export function Select<T extends string | number>({ label, value, options, onChange, testId, quiet = false, disabled }: SelectProps<T>) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id} className={quiet ? 'sr-only' : undefined}>{label}</label>
      <select id={id} value={String(value)} disabled={disabled} onChange={(event) => onChange(options.find((option) => String(option.value) === event.target.value)!.value)} data-testid={testId}>
        {options.map((option) => <option key={option.value} value={String(option.value)}>{option.label}</option>)}
      </select>
    </div>
  )
}

const PAUSE = 300
// Waits for the end of a word before it asks
export function SearchBox({ label, value, onSearch, placeholder, testId }: { label: string; value: string; onSearch: (value: string) => void; placeholder: string; testId?: string }) {
  const id = useId()
  const [text, setText] = useState(value)
  const [last, setLast] = useState(value)
  if (value !== last) {
    setLast(value)
    if (value !== text.trim()) setText(value)
  }
  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onSearch(text.trim()), PAUSE)
    return () => clearTimeout(timer)
  }, [text, value, onSearch])

  return (
    <div className="field adm-search">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Icon src={uiIcon('magnifier')} size={24} />
      <input id={id} type="search" value={text} placeholder={placeholder} autoComplete="off" spellCheck={false} onChange={(event) => setText(event.target.value)} data-testid={testId} />
    </div>
  )
}

interface StepperProps { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; quiet?: boolean; testId?: string; signed?: boolean }
export function Stepper({ label, value, min, max, step = 1, onChange, quiet = false, testId, signed = false }: StepperProps) {
  const id = useId()
  const [typed, setTyped] = useState<string | null>(null)
  const within = (next: number) => Math.min(max, Math.max(min, Math.round(next)))
  const move = (by: number) => { setTyped(null); onChange(within(value + by)) }
  const shown = typed ?? (signed && value > 0 ? `+${value}` : String(value))
  return (
    <div className="field">
      <label htmlFor={id} className={quiet ? 'sr-only' : undefined}>{label}</label>
      <div className="adm-stepper">
        <button type="button" onClick={() => move(-step)} disabled={value <= min} aria-label={`${label}: less`}><Icon src={uiIcon('minus')} size={16} /></button>
        <input
          id={id} inputMode={signed ? 'text' : 'numeric'} value={shown} autoComplete="off" data-testid={testId}
          onFocus={(event) => event.target.select()}
          onChange={({ target }) => {
            setTyped(target.value)
            if (/^[+-]?\d+$/.test(target.value)) onChange(within(Number(target.value)))
          }}
          onBlur={() => setTyped(null)}
        />
        <button type="button" onClick={() => move(step)} disabled={value >= max} aria-label={`${label}: more`}><Icon src={uiIcon('plus')} size={16} /></button>
      </div>
    </div>
  )
}

export const Facts = ({ facts }: { facts: readonly [label: string, value: ReactNode][] }) => (
  <dl className="adm-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
)
