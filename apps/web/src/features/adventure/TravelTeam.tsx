import type { ExpeditionMemberView } from '@hollowtide/contracts'
import { Bar } from '../../ui/Bar'
import { CreatureImage } from '../../ui/CreatureImage'

interface Props {
  team: ExpeditionMemberView[]
  // What brings the fainted back
  cure?: string
}

export function TravelTeam({ team, cure = 'A camp will wake it.' }: Props) {
  return (
    <ul className="travel-team">
      {team.map(({ creatureId, name, sprite, element, level, health, items }) => (
        <li key={creatureId} data-fainted={health === 0} data-testid="travel-member">
          <span className="travel-art">
            <CreatureImage sprite={sprite} name={name} element={element} alt="" />
          </span>
          <div>
            <p className="row row-between">
              <strong>{name}</strong>
              <span>Lv.{level}</span>
            </p>
            <Bar label={`${name} HP percent`} value={health} max={100} color="var(--c-hp)" />
            <p className="muted">
              {health === 0 ? `Fainted. ${cure}` : `${health}% HP. ${items.length ? items.map((item) => item.name).join(', ') : 'No items left'}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
