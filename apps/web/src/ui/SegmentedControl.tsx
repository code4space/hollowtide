import { useId } from 'react'
import { audio } from '../audio/AudioManager'
import { Icon } from './Icon'
import './controls.css'

export interface Segment<Value extends string> {
  value: Value
  label: string
  icon?: string
  testId?: string
  disabled?: boolean
}

interface Props<Value extends string> {
  label: string
  options: readonly Segment<Value>[]
  value: Value
  onChange: (value: Value) => void
  hideLabel?: boolean
}

export function SegmentedControl<Value extends string>({ label, options, value, onChange, hideLabel = false }: Props<Value>) {
  const name = useId()
  return (
    <fieldset className="segments">
      <legend className={hideLabel ? 'sr-only' : ''}>{label}</legend>
      <div className="segments-row">
        {options.map((option) => (
          <label key={option.value} className="segment">
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => {
                audio.play('click')
                onChange(option.value)
              }}
              data-testid={option.testId}
            />
            {option.icon && <Icon src={option.icon} />}
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
