import type { CSSProperties } from 'react'
import './controls.css'

interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  // After a drag or a key press, for a test sound
  onRelease?: () => void
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  testId?: string
}

export const Slider = ({ label, value, onChange, onRelease, min = 0, max = 100, step = 5, unit = '%', disabled, testId }: Props) => (
  <div className="slider" data-off={disabled}>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={label}
      style={{ '--share': (value - min) / (max - min) } as CSSProperties}
      onChange={(event) => onChange(Number(event.target.value))}
      onPointerUp={onRelease}
      onKeyUp={(event) => event.key !== 'Tab' && onRelease?.()}
      data-testid={testId}
    />
    <output className="num">
      {value}
      {unit}
    </output>
  </div>
)
