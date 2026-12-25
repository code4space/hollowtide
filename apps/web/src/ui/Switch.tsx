import { audio } from '../audio/AudioManager'
import './controls.css'

interface Props {
  label: string
  note?: string
  checked: boolean
  onChange: (checked: boolean) => void
  testId?: string
}

export const Switch = ({ label, note, checked, onChange, testId }: Props) => (
  <label className="lever">
    <span className="lever-text">
      <b>{label}</b>
      {note && <small>{note}</small>}
    </span>
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(event) => {
        audio.play('click')
        onChange(event.target.checked)
      }}
      data-testid={testId}
    />
    <span className="lever-state" aria-hidden>
      {checked ? 'On' : 'Off'}
    </span>
  </label>
)
