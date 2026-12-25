import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ExpeditionMemberView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../api/endpoints'
import { iconOf } from '../../lib/art'
import { TEAM_SIZE } from '../../lib/game'
import { Bar } from '../../ui/Bar'
import { Button } from '../../ui/Button'

function Seat({ sprite, name, level, children, fainted = false, testId }: { sprite: string; name: string; level: number; children?: ReactNode; fainted?: boolean; testId?: string }) {
  return (
    <li className="seat" data-fainted={fainted} data-testid={testId}>
      <img src={iconOf(sprite)} alt="" width={48} height={48} />
      <div>
        <p className="seat-name"><strong>{name}</strong> <span>Lv.{level}</span></p>
        {children}
      </div>
    </li>
  )
}

const FAINTED = 'Fainted. A camp will wake it.'

// Phones only count the items
function Condition({ health, items }: Pick<ExpeditionMemberView, 'health' | 'items'>) {
  if (health === 0) return <p className="seat-note">{FAINTED}</p>
  return (
    <p className="seat-note">
      {health}% HP
      <span className="seat-items">. {items.length ? items.map(({ name }) => name).join(', ') : 'No items left'}</span>
      <span className="seat-count">{items.length} item{items.length === 1 ? '' : 's'}</span>
    </p>
  )
}

function Walker({ member: { name, sprite, level, health, items } }: { member: ExpeditionMemberView }) {
  return (
    <Seat sprite={sprite} name={name} level={level} fainted={health === 0} testId="travel-member">
      <Bar label={`${name} HP percent`} value={health} max={100} color="var(--c-hp)" size="small" />
      <Condition health={health} items={items} />
    </Seat>
  )
}

export const TravelBar = ({ team, busy, onLeave }: { team: ExpeditionMemberView[]; busy: boolean; onLeave: () => void }) => (
  <section className="pixel night travel-bar" aria-label="Expedition team">
    <ul>{team.map((member) => <Walker key={member.creatureId} member={member} />)}</ul>
    <Button tone="dark" disabled={busy} onClick={onLeave} data-testid="leave">Leave</Button>
  </section>
)

function Waiting({ id }: { id: string }) {
  const { data } = useGetCreatureQuery(id)
  if (!data) return <li className="seat" data-empty="true" aria-busy="true" />
  return <Seat sprite={data.species.sprite} name={data.species.name} level={data.level}><p className="seat-note">{data.species.role}</p></Seat>
}

// The team that would set out
export const WaitingBar = ({ loadout, teamPage }: { loadout: string[]; teamPage: string | null }) => (
  <section className="pixel night travel-bar" aria-label="Current team">
    <ul>
      {loadout.map((id) => <Waiting key={id} id={id} />)}
      {Array.from({ length: TEAM_SIZE - loadout.length }, (_, i) => <li key={i} className="seat" data-empty="true">Free spot</li>)}
    </ul>
    {teamPage && <Link className="btn btn-dark" to={teamPage} data-testid="hub-edit-team">Change team</Link>}
  </section>
)
