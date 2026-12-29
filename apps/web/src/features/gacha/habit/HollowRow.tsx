import type { OddsResponse, PlaceView } from '@hollowtide/contracts'
import { useShortcuts } from '../../../input'
import { stanceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { useFeature } from '../../bond'
import { Lens } from './Lens'

interface Props { place: PlaceView; odds: OddsResponse | undefined; active: boolean; onOdds: () => void; onMate: () => void }

// What can be set before anybody is called
export function HollowRow({ place, odds, active, onOdds, onMate }: Props) {
  const mate = useFeature('calling')
  useShortcuts({ c: { label: 'Let the first mate call', run: onMate } }, { active: active && mate })
  const turns = place.habit.id === 'lens'
  if (!mate && !turns) return null
  return (
    <div className="hollow-row">
      {turns && <Lens place={place} factor={odds?.factors.lens} disabled={!active} onOdds={onOdds} />}
      {mate && <Button size="small" tone="dark" hint="c" icon={stanceIcon('mate')} className="open-mate" onClick={onMate} data-testid="open-mate">Let the mate call</Button>}
    </div>
  )
}
