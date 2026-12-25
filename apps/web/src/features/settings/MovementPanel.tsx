import { useAppDispatch, useAppSelector } from '../../app/store'
import { uiIcon } from '../../lib/art'
import { Panel } from '../../ui/Panel'
import { SectionTitle } from '../../ui/SectionTitle'
import { SegmentedControl, type Segment } from '../../ui/SegmentedControl'
import { Switch } from '../../ui/Switch'
import { settingsChanged, type BattleSpeed } from './settingsSlice'

const SPEEDS: Segment<BattleSpeed>[] = [
  { value: '1x', label: 'Normal', testId: 'setting-speed-1x' },
  { value: '2x', label: 'Double', testId: 'setting-speed-2x' },
  { value: 'skip', label: 'Skip', testId: 'setting-speed-skip' },
]

const NOTES: Record<BattleSpeed, string> = {
  '1x': 'Every blow lands in its own time.',
  '2x': 'The same fight at twice the pace.',
  skip: 'Straight to the outcome of each turn.',
}

export function MovementPanel() {
  const { reducedMotion, battleSpeed } = useAppSelector((state) => state.settings)
  const dispatch = useAppDispatch()

  return (
    <Panel as="section">
      <SectionTitle icon={uiIcon('clock')}>Movement</SectionTitle>
      <Switch
        label="Reduce motion"
        note="Stills the scenery and cuts effects short."
        checked={reducedMotion}
        onChange={(next) => dispatch(settingsChanged({ reducedMotion: next }))}
        testId="setting-reducedMotion"
      />
      <SegmentedControl label="Battle speed" options={SPEEDS} value={battleSpeed} onChange={(next) => dispatch(settingsChanged({ battleSpeed: next }))} />
      <p className="muted" role="status">
        {NOTES[battleSpeed]}
      </p>
    </Panel>
  )
}
