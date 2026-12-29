import type { UpgradeView } from '@hollowtide/contracts'
import { Link } from 'react-router-dom'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { CreatureImage } from '../../../ui/CreatureImage'
import { Icon } from '../../../ui/Icon'
import { useCrew } from '../crew/crewContext'
import { obstacleOf } from '../crew/outlook'

function Upgrade({ upgrade: { leaves, joins, when, why, needs }, onSwap }: { upgrade: UpgradeView; onSwap: () => void }) {
  const { unavailable } = useCrew()
  const { currentData } = useGetCreatureQuery(joins.id)
  const obstacle = currentData && obstacleOf(unavailable, currentData)
  const { species } = joins
  return (
    <li data-when={when}>
      <span className="ideas-face" data-element={species.elements[0]}><CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" /></span>
      <span className="plan-upgrade-text">
        <b>{species.name}</b> for {leaves.name}. {why}
        {needs && <small><Icon src={uiIcon('clock')} size={16} />{needs}</small>}
        {when === 'now' && obstacle && <small><Icon src={uiIcon('lock')} size={16} />{obstacle.why}</small>}
      </span>
      {when === 'now'
        ? <Button size="small" disabled={obstacle !== undefined} onClick={onSwap} data-testid={`upgrade-${joins.id}`}>Swap in</Button>
        : <Link className="btn btn-white btn-small" to={`/collection/${joins.id}`} data-testid={`grow-${joins.id}`}>Visit</Link>}
    </li>
  )
}

const TIMES = [['now', 'Ready now'], ['grow', 'With some care']] as const

export function Upgrades({ upgrades, onSwap }: { upgrades: UpgradeView[]; onSwap: (upgrade: UpgradeView) => void }) {
  return TIMES.map(([when, title]) => {
    const some = upgrades.filter((upgrade) => upgrade.when === when)
    return some.length > 0 && (
      <div key={when} className="plan-upgrades">
        <h4>{title}</h4>
        <ul>{some.map((upgrade) => <Upgrade key={`${upgrade.place}-${upgrade.joins.id}`} upgrade={upgrade} onSwap={() => onSwap(upgrade)} />)}</ul>
      </div>
    )
  })
}
