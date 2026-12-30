import type { ReactNode } from 'react'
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

function Walker({ member: { name, sprite, level, health } }: { member: ExpeditionMemberView }) {
  return (
    <Seat sprite={sprite} name={name} level={level} fainted={health === 0} testId="travel-member">
      <Bar label={`${name} HP percent`} value={health} max={100} color="var(--c-hp)" size="small" />
      <p className="seat-note">{health === 0 ? FAINTED : `${health}% HP`}</p>
    </Seat>
  )
}

const Free = () => <li className="seat" data-empty="true">Free spot</li>

// Met since the team set out, and waiting to come along
function Ashore({ id, busy, onJoin }: { id: string; busy: boolean; onJoin: (id: string) => void }) {
  const { data } = useGetCreatureQuery(id)
  if (!data) return <Free />
  const { sprite, name } = data.species
  return (
    <Seat sprite={sprite} name={name} level={data.level} testId="ashore">
      <Button size="small" disabled={busy} aria-label={`Bring ${name} along`} onClick={() => onJoin(id)} data-testid="join-trip">Bring along</Button>
    </Seat>
  )
}

interface TravelProps {
  team: ExpeditionMemberView[]
  loadout: string[]
  busy: boolean
  onJoin: (id: string) => void
  onLeave: () => void
}

export function TravelBar({ team, loadout, busy, onJoin, onLeave }: TravelProps) {
  const free = Math.max(0, TEAM_SIZE - team.length)
  const ashore = loadout.filter((id) => team.every(({ creatureId }) => creatureId !== id)).slice(0, free)
  return (
    <section className="pixel night travel-bar" aria-label="Expedition team">
      <ul>
        {team.map((member) => <Walker key={member.creatureId} member={member} />)}
        {ashore.map((id) => <Ashore key={id} id={id} busy={busy} onJoin={onJoin} />)}
        {Array.from({ length: free - ashore.length }, (_, i) => <Free key={i} />)}
      </ul>
      <Button tone="dark" disabled={busy} onClick={onLeave} data-testid="leave">Leave</Button>
    </section>
  )
}

function Waiting({ id }: { id: string }) {
  const { data } = useGetCreatureQuery(id)
  if (!data) return <li className="seat" data-empty="true" aria-busy="true" />
  return <Seat sprite={data.species.sprite} name={data.species.name} level={data.level}><p className="seat-note">{data.species.role}</p></Seat>
}

// The team that would set out
export const WaitingBar = ({ loadout, onChange }: { loadout: string[]; onChange?: () => void }) => (
  <section className="pixel night travel-bar" aria-label="Current team">
    <ul>
      {loadout.map((id) => <Waiting key={id} id={id} />)}
      {Array.from({ length: TEAM_SIZE - loadout.length }, (_, i) => <Free key={i} />)}
    </ul>
    {onChange && <Button tone="dark" hint="t" aria-haspopup="dialog" onClick={onChange} data-testid="change-team">Change team</Button>}
  </section>
)
