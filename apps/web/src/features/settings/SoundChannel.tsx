import { Slider } from '../../ui/Slider'
import { Switch } from '../../ui/Switch'

interface Props {
  label: string
  id: string
  on: boolean
  volume: number
  onToggle: (on: boolean) => void
  onVolume: (volume: number) => void
  onRelease?: () => void
}

export const SoundChannel = ({ label, id, on, volume, onToggle, onVolume, onRelease }: Props) => (
  <div className="channel">
    <Switch label={label} checked={on} onChange={onToggle} testId={`setting-${id}On`} />
    <Slider label={`${label} volume`} value={volume} disabled={!on} onChange={onVolume} onRelease={onRelease} testId={`setting-${id}Volume`} />
  </div>
)
