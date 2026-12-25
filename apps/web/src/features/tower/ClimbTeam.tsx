import type { ExpeditionMemberView } from '@hollowtide/contracts'
import { iconOf, itemIcon } from '../../lib/art'
import { Bar } from '../../ui/Bar'
import { Button } from '../../ui/Button'
import { counted } from '../../lib/counted'

function Member({ name, sprite, level, health, items }: ExpeditionMemberView) {
  return (
    <li data-fainted={health === 0} data-testid="travel-member">
      <img className="rope-face" src={iconOf(sprite)} alt="" width={48} height={48} />
      <div className="rope-state">
        <p>
          <strong>{name}</strong>
          <span>Lv {level}</span>
          <span className="rope-items">
            {health > 0 && items.map((item) => <img key={item.id} src={itemIcon(item.id)} alt={item.name} title={item.name} width={24} height={24} />)}
            {health > 0 && !items.length && 'No items left'}
          </span>
        </p>
        <div>
          <Bar label={`${name} HP percent`} value={health} max={100} color="var(--c-hp)" />
          <span className="rope-health">{health === 0 ? 'Fainted' : `${health}% HP`}</span>
        </div>
      </div>
    </li>
  )
}

interface Props {
  team: ExpeditionMemberView[]
  rounds: number
  stuck: boolean
  onLeave: () => void
}

export const ClimbTeam = ({ team, rounds, stuck, onLeave }: Props) => (
  <section className="pixel night rope-team" aria-label="Climbing team">
    <ul>{team.map((member) => <Member key={member.creatureId} {...member} />)}</ul>
    {team.some(({ health }) => health === 0) && <p className="rope-cure">A boss floor or Smelling Salts will wake the fainted.</p>}
    <footer>
      <p>{counted(rounds, 'round')}, skipped floors count too. Fewer is better.</p>
      <Button size="small" tone="dark" disabled={stuck} onClick={onLeave} data-testid="leave-climb">Leave</Button>
    </footer>
  </section>
)
